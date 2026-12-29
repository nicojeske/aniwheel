import { randomBytes, randomUUID } from 'node:crypto';
import { ListError, type GetList } from './anilist.ts';
import { matchLists } from './matching.ts';
import {
    SPIN_DURATION_MS,
    type RoomAnime,
    type RoomShow,
    type RoomSpin,
    type ServerMessage,
    type WatchState,
} from './protocol.ts';
import { drawSpin } from './spin.ts';

/** One person's connection. The room only needs to send to it and to replace it. */
export interface Connection {
    send(message: ServerMessage): void;
    replace(): void;
}

interface Member {
    id: string;
    token: string;
    username: string;
    connection: Connection | null;
    list: RoomAnime[] | null;
    error: string | null;
    /** Counts loads, so an answer that arrives after a newer request is dropped. */
    load: number;
    removeTimer?: NodeJS.Timeout;
    hostTimer?: NodeJS.Timeout;
}

export interface RoomOptions {
    getList: GetList;
    wheelLimit: number;
    /** Matches sent at most. Only a person alone in a room with a huge list gets near it. */
    maxShows: number;
    /** How long a disconnected person keeps their place, so a reload or a locked phone changes nothing. */
    memberGraceMs: number;
    /** How long a disconnected host stays host. Shorter, because the others can't spin meanwhile. */
    hostGraceMs: number;
    /** Time between the spin message and the start of the animation. */
    spinDelayMs: number;
}

export class Room {
    readonly code: string;
    readonly createdAt = Date.now();
    lastActive = Date.now();
    peakMembers = 0;
    spins = 0;

    readonly #options: RoomOptions;
    readonly #members = new Map<string, Member>();
    #hostId = '';
    #watchState: WatchState;
    #shows: RoomShow[] = [];
    #total = 0;
    #fullMatches = new Set<number>();
    /** What people ticked or unticked by hand. Everything else follows the default. */
    #choices = new Map<number, boolean>();
    #spin: RoomSpin | null = null;

    constructor(code: string, watchState: WatchState, options: RoomOptions) {
        this.code = code;
        this.#watchState = watchState;
        this.#options = options;
    }

    get size(): number {
        return this.#members.size;
    }

    get usernames(): string[] {
        return [...this.#members.values()].map(member => member.username);
    }

    join(username: string, connection: Connection): string {
        const member: Member = {
            id: randomUUID(),
            token: randomBytes(18).toString('base64url'),
            username,
            connection,
            list: null,
            error: null,
            load: 0,
        };
        this.#members.set(member.id, member);
        this.#hostId ||= member.id;
        this.peakMembers = Math.max(this.peakMembers, this.size);
        this.#welcome(member);
        this.#load(member);
        return member.id;
    }

    /** Takes a person's place again after a reload or a lost connection. */
    resume(token: string, connection: Connection): string | null {
        const member = [...this.#members.values()].find(candidate => candidate.token === token);
        if (!member) return null;
        clearTimeout(member.removeTimer);
        clearTimeout(member.hostTimer);
        const previous = member.connection;
        member.connection = connection;
        previous?.replace();
        if (!this.#members.get(this.#hostId)?.connection) this.#hostId = member.id;
        this.#welcome(member);
        this.#broadcastState();
        return member.id;
    }

    disconnect(memberId: string, connection: Connection): void {
        const member = this.#members.get(memberId);
        if (!member || member.connection !== connection) return;
        member.connection = null;
        this.#touch();
        member.removeTimer = setTimeout(() => this.leave(memberId), this.#options.memberGraceMs);
        if (memberId === this.#hostId) {
            member.hostTimer = setTimeout(() => {
                this.#passHostOn();
                this.#broadcastState();
            }, this.#options.hostGraceMs);
        }
        this.#broadcastState();
    }

    leave(memberId: string): void {
        const member = this.#members.get(memberId);
        if (!member) return;
        clearTimeout(member.removeTimer);
        clearTimeout(member.hostTimer);
        this.#members.delete(memberId);
        this.#touch();
        if (memberId === this.#hostId) this.#passHostOn();
        this.#updateMatches();
        this.#broadcastState();
    }

    rename(memberId: string, username: string): void {
        const member = this.#members.get(memberId);
        if (!member) return;
        member.username = username;
        this.#load(member);
    }

    setWatchState(memberId: string, watchState: WatchState): void {
        if (memberId !== this.#hostId || watchState === this.#watchState) return;
        this.#watchState = watchState;
        this.#choices.clear();
        for (const member of this.#members.values()) this.#load(member);
    }

    pick(ids: number[], picked: boolean): void {
        const known = new Set(this.#shows.map(show => show.anime.id));
        for (const id of ids) {
            if (known.has(id)) this.#choices.set(id, picked);
        }
        this.#touch();
        this.#broadcastState();
    }

    spin(memberId: string): void {
        if (memberId !== this.#hostId) return;
        const now = Date.now();
        // A little tolerance, because the host's clock estimate can be slightly ahead.
        if (this.#spin && now < this.#spin.startsAt + SPIN_DURATION_MS - 250) return;
        const picked = this.#shows.filter(show => this.#isPicked(show)).map(show => show.anime);
        if (picked.length < 2) return;

        this.spins++;
        this.#spin = {
            id: this.spins,
            ...drawSpin(picked, this.#options.wheelLimit),
            startsAt: now + this.#options.spinDelayMs,
        };
        this.#touch();
        this.#broadcast({ type: 'spin', now, spin: this.#spin });
    }

    /** Stops all timers. The room must not be used afterwards. */
    close(message?: ServerMessage): void {
        for (const member of this.#members.values()) {
            clearTimeout(member.removeTimer);
            clearTimeout(member.hostTimer);
            if (message) member.connection?.send(message);
        }
        this.#members.clear();
    }

    #touch(): void {
        this.lastActive = Date.now();
    }

    #passHostOn(): void {
        const next = [...this.#members.values()].find(member => member.connection)
            ?? this.#members.values().next().value;
        this.#hostId = next?.id ?? '';
    }

    #load(member: Member): void {
        this.#touch();
        const load = ++member.load;
        member.list = null;
        member.error = null;
        this.#updateMatches();
        this.#broadcastState();

        const finish = (list: RoomAnime[] | null, error: string | null) => {
            if (member.load !== load || !this.#members.has(member.id)) return;
            member.list = list;
            member.error = error;
            this.#updateMatches();
            this.#broadcastState();
        };
        this.#options.getList(member.username, this.#watchState).then(
            list => finish(list, null),
            error => finish(null, error instanceof ListError ? error.message : 'This list could not be loaded.'),
        );
    }

    #updateMatches(): void {
        const lists = [...this.#members.values()].flatMap(member =>
            member.list ? [{ username: member.username, animes: member.list }] : []);
        const people = new Set(lists.map(list => list.username.toLowerCase())).size;
        const matches = matchLists(lists);
        this.#total = matches.length;
        this.#shows = matches.slice(0, this.#options.maxShows);
        this.#fullMatches = new Set(
            this.#shows.filter(show => show.owners.length === people).map(show => show.anime.id));
        this.#broadcast(this.#showsMessage());
    }

    /** Shows on everyone's list are on the wheel unless somebody unticks them. */
    #isPicked(show: RoomShow): boolean {
        return this.#choices.get(show.anime.id) ?? this.#fullMatches.has(show.anime.id);
    }

    #welcome(member: Member): void {
        const { connection } = member;
        connection?.send({ type: 'joined', code: this.code, memberId: member.id, token: member.token });
        connection?.send(this.#showsMessage());
        if (this.#spin) connection?.send({ type: 'spin', now: Date.now(), spin: this.#spin });
    }

    #showsMessage(): ServerMessage {
        return { type: 'shows', shows: this.#shows, total: this.#total };
    }

    #broadcastState(): void {
        this.#broadcast({
            type: 'state',
            now: Date.now(),
            hostId: this.#hostId,
            watchState: this.#watchState,
            members: [...this.#members.values()].map(member => ({
                id: member.id,
                username: member.username,
                connected: member.connection !== null,
                list: member.error ? 'error' : member.list ? 'ready' : 'loading',
                ...(member.error ? { error: member.error } : {}),
            })),
            picked: this.#shows.filter(show => this.#isPicked(show)).map(show => show.anime.id),
            wheelLimit: this.#options.wheelLimit,
        });
    }

    #broadcast(message: ServerMessage): void {
        for (const member of this.#members.values()) member.connection?.send(message);
    }
}
