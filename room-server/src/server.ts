import { randomInt } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocketServer, type WebSocket } from 'ws';
import type { GetList } from './anilist.ts';
import { parseMessage } from './messages.ts';
import { CLOSE_REPLACED, type ClientMessage, type ErrorCode, type ServerMessage } from './protocol.ts';
import { Room, type Connection, type RoomOptions } from './room.ts';

// Without letters and digits that are easy to mix up when read aloud.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

export interface ServerOptions extends Partial<Omit<RoomOptions, 'getList'>> {
    port: number;
    getList: GetList;
    maxRooms?: number;
    maxMembers?: number;
    maxConnections?: number;
    /** How long a room without anybody in it is kept. */
    emptyRoomMs?: number;
    /** How long a room is kept when nothing happens in it. */
    idleRoomMs?: number;
    sweepMs?: number;
    log?: (event: Record<string, unknown>) => void;
}

/** Allows `burst` actions at once and one more every `everyMs`. */
function limiter(burst: number, everyMs: number): () => boolean {
    let tokens = burst;
    let last = Date.now();
    return () => {
        const now = Date.now();
        tokens = Math.min(burst, tokens + (now - last) / everyMs);
        last = now;
        if (tokens < 1) return false;
        tokens--;
        return true;
    };
}

export async function startServer(options: ServerOptions): Promise<{ port: number; close: () => Promise<void> }> {
    const maxRooms = options.maxRooms ?? 1000;
    const maxMembers = options.maxMembers ?? 10;
    const maxConnections = options.maxConnections ?? 3000;
    const emptyRoomMs = options.emptyRoomMs ?? 10 * 60_000;
    const idleRoomMs = options.idleRoomMs ?? 3 * 60 * 60_000;
    const log = options.log ?? (() => undefined);
    const roomOptions: RoomOptions = {
        getList: options.getList,
        wheelLimit: options.wheelLimit ?? 25,
        maxShows: options.maxShows ?? 500,
        memberGraceMs: options.memberGraceMs ?? 2 * 60_000,
        hostGraceMs: options.hostGraceMs ?? 20_000,
        spinDelayMs: options.spinDelayMs ?? 600,
    };

    const rooms = new Map<string, Room>();
    const alive = new WeakSet<WebSocket>();

    const http = createServer((request, response) => {
        const ok = request.url === '/healthz';
        response.writeHead(ok ? 200 : 404, { 'Content-Type': 'text/plain' }).end(ok ? 'ok' : 'not found');
    });
    const sockets = new WebSocketServer({ server: http, maxPayload: 16 * 1024 });

    function newCode(): string {
        for (;;) {
            const code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
            if (!rooms.has(code)) return code;
        }
    }

    function endRoom(room: Room, reason: string): void {
        room.close({ type: 'error', code: 'room-not-found', message: 'This room has ended.' });
        rooms.delete(room.code);
        // Counts only: no names, codes or addresses.
        log({
            event: 'room_ended',
            reason,
            peakMembers: room.peakMembers,
            spins: room.spins,
            minutes: Math.round((room.lastActive - room.createdAt) / 60_000),
        });
    }

    sockets.on('connection', socket => {
        if (sockets.clients.size > maxConnections) {
            socket.close(1013);
            return;
        }
        alive.add(socket);

        let room: Room | null = null;
        let memberId = '';
        const allowMessage = limiter(40, 100);
        // Joining and renaming load a list from AniList, whose rate limit all rooms share.
        const allowLookup = limiter(5, 6000);

        const connection: Connection = {
            send: message => {
                if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
            },
            replace: () => {
                room = null;
                socket.close(CLOSE_REPLACED);
            },
        };
        const fail = (code: ErrorCode, message: string) => connection.send({ type: 'error', code, message });

        function enter(target: Room, username: string): void {
            room = target;
            memberId = target.join(username, connection);
        }

        function handle(message: ClientMessage): void {
            const loadsList = message.type === 'create' || message.type === 'join'
                || message.type === 'rename' || message.type === 'watchState';
            if (loadsList && !allowLookup()) {
                fail('rate-limited', 'That was a bit fast. Please wait a few seconds.');
                return;
            }

            // The room may have ended since the last message.
            if (room && rooms.get(room.code) !== room) room = null;
            if (room) {
                switch (message.type) {
                    case 'rename': return room.rename(memberId, message.username);
                    case 'watchState': return room.setWatchState(memberId, message.watchState);
                    case 'pick': return room.pick(message.ids, message.picked);
                    case 'spin': return room.spin(memberId);
                    case 'leave': {
                        const left = room;
                        room = null;
                        return left.leave(memberId);
                    }
                    default: return;
                }
            }

            if (message.type === 'create') {
                if (rooms.size >= maxRooms) return fail('server-full', 'There are too many open rooms right now.');
                const created = new Room(newCode(), message.watchState, roomOptions);
                rooms.set(created.code, created);
                return enter(created, message.username);
            }
            if (message.type !== 'preview' && message.type !== 'join' && message.type !== 'resume') return;

            const target = rooms.get(message.code);
            if (!target) return fail('room-not-found', 'This room does not exist or has ended.');
            if (message.type === 'preview') {
                return connection.send({ type: 'preview', code: target.code, usernames: target.usernames });
            }
            if (message.type === 'join') {
                if (target.size >= maxMembers) return fail('room-full', `This room is full (${maxMembers} people).`);
                return enter(target, message.username);
            }
            const resumed = target.resume(message.token, connection);
            if (!resumed) return fail('session-expired', 'You were away for too long. Please join again.');
            room = target;
            memberId = resumed;
        }

        socket.on('message', (data, isBinary) => {
            if (!allowMessage()) return fail('rate-limited', 'That was a bit fast. Please wait a few seconds.');
            const message = isBinary ? null : parseMessage(data.toString());
            if (!message) return fail('bad-request', 'The server did not understand that.');
            handle(message);
        });
        socket.on('pong', () => alive.add(socket));
        socket.on('error', () => socket.terminate());
        socket.on('close', () => room?.disconnect(memberId, connection));
    });

    const heartbeat = setInterval(() => {
        for (const socket of sockets.clients) {
            if (!alive.delete(socket)) socket.terminate();
            else socket.ping();
        }
    }, 25_000);

    const sweep = setInterval(() => {
        const now = Date.now();
        for (const room of rooms.values()) {
            if (room.size === 0 && now - room.lastActive > emptyRoomMs) endRoom(room, 'empty');
            else if (now - room.lastActive > idleRoomMs) endRoom(room, 'idle');
        }
    }, options.sweepMs ?? 60_000);

    await new Promise<void>((resolve, reject) => {
        http.once('error', reject);
        http.listen(options.port, resolve);
    });

    return {
        port: (http.address() as AddressInfo).port,
        close: async () => {
            clearInterval(heartbeat);
            clearInterval(sweep);
            for (const room of [...rooms.values()]) endRoom(room, 'shutdown');
            for (const socket of sockets.clients) socket.close(1001);
            sockets.close();
            await new Promise(resolve => {
                http.close(resolve);
                setTimeout(() => sockets.clients.forEach(socket => socket.terminate()), 1000).unref();
            });
        },
    };
}
