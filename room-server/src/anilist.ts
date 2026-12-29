import type { RoomAnime, WatchState } from './protocol.ts';

const ENDPOINT = 'https://graphql.anilist.co';
const QUERY = `
query ($userName: String, $status: MediaListStatus) {
  MediaListCollection(userName: $userName, type: ANIME, status: $status) {
    lists { entries { media {
      id title { english romaji } coverImage { extraLarge medium }
      averageScore episodes genres status season seasonYear
    } } }
  }
}`;

/** An error whose message can be shown to the person whose list failed. */
export class ListError extends Error {}

export type GetList = (username: string, watchState: WatchState) => Promise<RoomAnime[]>;

interface Media {
    id: number;
    title?: { english?: string | null; romaji?: string | null } | null;
    coverImage?: { extraLarge?: string | null; medium?: string | null } | null;
    averageScore?: number | null;
    episodes?: number | null;
    genres?: (string | null)[] | null;
    status?: string | null;
    season?: string | null;
    seasonYear?: number | null;
}

interface Response {
    data?: { MediaListCollection?: { lists?: ({ entries?: ({ media?: Media | null } | null)[] | null } | null)[] | null } | null } | null;
    errors?: { message?: string; status?: number }[];
}

export interface AniListOptions {
    fetch?: typeof fetch;
    cacheMs?: number;
    cacheSize?: number;
    maxWaiting?: number;
    sleep?: (ms: number) => Promise<void>;
}

/**
 * Loads lists from AniList. All rooms share one IP address and so one rate limit, which is why requests
 * run one after another, answers are cached briefly, and a 429 pauses the whole queue.
 */
export function createAniList(options: AniListOptions = {}): GetList {
    const doFetch = options.fetch ?? fetch;
    const cacheMs = options.cacheMs ?? 2 * 60_000;
    const cacheSize = options.cacheSize ?? 300;
    const maxWaiting = options.maxWaiting ?? 40;
    const sleep = options.sleep ?? (ms => new Promise(resolve => setTimeout(resolve, ms)));

    const cache = new Map<string, Promise<RoomAnime[]>>();
    let queue: Promise<unknown> = Promise.resolve();
    let waiting = 0;

    async function request(username: string, watchState: WatchState): Promise<RoomAnime[]> {
        for (let attempt = 0; ; attempt++) {
            let response: globalThis.Response;
            try {
                response = await doFetch(ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ query: QUERY, variables: { userName: username, status: watchState } }),
                    signal: AbortSignal.timeout(15_000),
                });
            } catch {
                throw new ListError('AniList did not answer. Please try again.');
            }
            if (response.status === 429 && attempt < 2) {
                const seconds = Number(response.headers.get('retry-after')) || 60;
                await response.body?.cancel();
                await sleep(Math.min(seconds, 90) * 1000);
                continue;
            }
            return parse(username, response.status, await response.json().catch(() => null) as Response | null);
        }
    }

    function enqueue(username: string, watchState: WatchState): Promise<RoomAnime[]> {
        if (waiting >= maxWaiting) {
            return Promise.reject(new ListError('Too many people are loading lists right now. Please try again in a minute.'));
        }
        waiting++;
        const result = queue.then(() => request(username, watchState)).finally(() => waiting--);
        queue = result.catch(() => undefined);
        return result;
    }

    return (username, watchState) => {
        const key = `${watchState}:${username.toLowerCase()}`;
        const cached = cache.get(key);
        if (cached) return cached;

        const list = enqueue(username, watchState);
        cache.set(key, list);
        if (cache.size > cacheSize) cache.delete(cache.keys().next().value!);
        const forget = () => { if (cache.get(key) === list) cache.delete(key); };
        list.then(() => setTimeout(forget, cacheMs).unref(), forget);
        return list;
    };
}

function parse(username: string, status: number, body: Response | null): RoomAnime[] {
    const lists = body?.data?.MediaListCollection?.lists;
    if (!lists) {
        const message = body?.errors?.[0]?.message ?? '';
        if (/private/i.test(message)) throw new ListError(`${username}'s AniList profile is private.`);
        if (status === 404 || body?.errors?.[0]?.status === 404) throw new ListError(`AniList user "${username}" not found.`);
        throw new ListError('AniList could not load this list. Please try again.');
    }

    // Custom lists repeat entries of the normal ones, so collect by id.
    const animes = new Map<number, RoomAnime>();
    for (const list of lists) {
        for (const entry of list?.entries ?? []) {
            const media = entry?.media;
            if (media && media.status !== 'NOT_YET_RELEASED') animes.set(media.id, toAnime(media));
        }
    }
    return [...animes.values()];
}

function toAnime(media: Media): RoomAnime {
    return {
        id: media.id,
        title: media.title?.english ?? media.title?.romaji ?? '',
        coverImageUrlLarge: media.coverImage?.extraLarge ?? '',
        coverImageUrlMedium: media.coverImage?.medium ?? '',
        averageScore: media.averageScore ?? 0,
        episodeCount: media.episodes ?? 0,
        genres: (media.genres ?? []).filter(genre => genre !== null),
        status: media.status ?? 'FINISHED',
        season: media.season ?? 'FALL',
        seasonYear: media.seasonYear ?? 0,
    };
}
