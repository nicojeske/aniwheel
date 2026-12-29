import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';
import type { ClientMessage, RoomAnime, ServerMessage } from '../src/protocol.ts';

export const anime = (id: number): RoomAnime => ({
    id, title: `Show ${id}`, coverImageUrlLarge: '', coverImageUrlMedium: '', averageScore: 0,
    episodeCount: 12, genres: [], status: 'FINISHED', season: 'FALL', seasonYear: 2020,
});

type Of<T extends ServerMessage['type']> = Extract<ServerMessage, { type: T }>;

/** A person in a room: sends messages and remembers the latest of each kind it got. */
export class Client {
    readonly received: ServerMessage[] = [];
    readonly socket: WebSocket;

    private constructor(port: number) {
        this.socket = new WebSocket(`ws://localhost:${port}/ws`);
        this.socket.on('message', data => this.received.push(JSON.parse(data.toString())));
    }

    static async open(port: number): Promise<Client> {
        const client = new Client(port);
        await once(client.socket, 'open');
        return client;
    }

    send(message: ClientMessage): void {
        this.socket.send(JSON.stringify(message));
    }

    last<T extends ServerMessage['type']>(type: T): Of<T> | undefined {
        return this.received.findLast((message): message is Of<T> => message.type === type);
    }

    /** Waits until the latest message of this kind passes the check. */
    async until<T extends ServerMessage['type']>(type: T, check: (message: Of<T>) => boolean = () => true): Promise<Of<T>> {
        for (let waited = 0; waited < 2000; waited += 5) {
            const message = this.last(type);
            if (message && check(message)) return message;
            await sleep(5);
        }
        throw new Error(`No matching "${type}" message. Last: ${JSON.stringify(this.last(type))}`);
    }
}
