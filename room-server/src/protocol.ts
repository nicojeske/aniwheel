// Messages and maths shared by the room server and the website.
// The website imports this file too, so it must not import anything itself.

export const SPIN_DURATION_MS = 10_000;
export const MAX_USERNAME_LENGTH = 30;

export type WatchState = 'COMPLETED' | 'CURRENT' | 'DROPPED' | 'PAUSED' | 'PLANNING' | 'REPEATING';
export const WATCH_STATES: readonly WatchState[] = ['COMPLETED', 'CURRENT', 'DROPPED', 'PAUSED', 'PLANNING', 'REPEATING'];

/** Same shape as the website's AnimeEntryModel, with plain strings instead of the generated enums. */
export interface RoomAnime {
    id: number;
    title: string;
    coverImageUrlLarge: string;
    coverImageUrlMedium: string;
    averageScore: number;
    episodeCount: number;
    genres: string[];
    status: string;
    season: string;
    seasonYear: number;
}

export interface RoomShow {
    anime: RoomAnime;
    /** Names of the people who have this show on their list. */
    owners: string[];
}

export interface RoomMember {
    id: string;
    username: string;
    connected: boolean;
    list: 'loading' | 'ready' | 'error';
    error?: string;
}

export interface RoomSpin {
    id: number;
    /** The shows in wheel order. */
    animes: RoomAnime[];
    /** Total degrees the wheel turns. Together with the order this decides the winner. */
    rotation: number;
    /** Server time in ms. */
    startsAt: number;
}

export type ClientMessage =
    | { type: 'preview'; code: string }
    | { type: 'create'; username: string; watchState: WatchState }
    | { type: 'join'; code: string; username: string }
    | { type: 'resume'; code: string; token: string }
    | { type: 'rename'; username: string }
    | { type: 'watchState'; watchState: WatchState }
    | { type: 'pick'; ids: number[]; picked: boolean }
    | { type: 'spin' }
    | { type: 'leave' };

export type ErrorCode =
    | 'room-not-found'
    | 'room-full'
    | 'server-full'
    | 'session-expired'
    | 'rate-limited'
    | 'bad-request';

export type ServerMessage =
    | { type: 'preview'; code: string; usernames: string[] }
    | { type: 'joined'; code: string; memberId: string; token: string }
    | {
        type: 'state';
        now: number;
        hostId: string;
        watchState: WatchState;
        members: RoomMember[];
        picked: number[];
        wheelLimit: number;
    }
    /** Sent only when the matches change, because it is by far the largest message. */
    | { type: 'shows'; shows: RoomShow[]; total: number }
    | { type: 'spin'; now: number; spin: RoomSpin }
    | { type: 'error'; code: ErrorCode; message: string };

/** Close code for a socket whose session was opened again in another tab. */
export const CLOSE_REPLACED = 4001;

/** Index of the segment under the arrow (at the top) after turning a wheel by `rotation` degrees. */
export function winningIndex(rotation: number, count: number): number {
    const underArrow = (((270 - rotation) % 360) + 360) % 360;
    return Math.floor(underArrow / (360 / count)) % count;
}
