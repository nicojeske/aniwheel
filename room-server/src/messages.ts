import { MAX_USERNAME_LENGTH, WATCH_STATES, type ClientMessage, type WatchState } from './protocol.ts';

const MAX_IDS = 1000;

/** Turns raw socket data into a message, or null when it isn't one we know. */
export function parseMessage(raw: string): ClientMessage | null {
    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return null;
    }
    if (typeof data !== 'object' || data === null) return null;
    const { type, code, username, watchState, token, ids, picked } = data as Record<string, unknown>;

    const name = typeof username === 'string' ? username.trim() : '';
    const validName = name.length > 0 && name.length <= MAX_USERNAME_LENGTH;
    const validState = WATCH_STATES.includes(watchState as WatchState);
    const room = typeof code === 'string' ? code.trim().toUpperCase() : '';

    switch (type) {
        case 'preview':
            return room ? { type, code: room } : null;
        case 'create':
            return validName && validState ? { type, username: name, watchState: watchState as WatchState } : null;
        case 'join':
            return room && validName ? { type, code: room, username: name } : null;
        case 'resume':
            return room && typeof token === 'string' ? { type, code: room, token } : null;
        case 'rename':
            return validName ? { type, username: name } : null;
        case 'watchState':
            return validState ? { type, watchState: watchState as WatchState } : null;
        case 'pick':
            return Array.isArray(ids) && ids.length <= MAX_IDS && ids.every(Number.isInteger) && typeof picked === 'boolean'
                ? { type, ids, picked }
                : null;
        case 'spin':
        case 'leave':
            return { type };
        default:
            return null;
    }
}
