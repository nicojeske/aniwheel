import type { RoomAnime, RoomShow } from './protocol.ts';

export interface OwnedList {
    username: string;
    animes: RoomAnime[];
}

/**
 * The shows a group has in common, best matches first. With up to two people a show has to be on every
 * list. Bigger groups rarely share anything completely, so half of them is enough there.
 */
export function matchLists(lists: OwnedList[]): RoomShow[] {
    // The same AniList user can be in a room twice (phone and laptop) but counts once.
    const byUser = new Map(lists.map(list => [list.username.toLowerCase(), list]));
    const shows = new Map<number, RoomShow>();

    for (const { username, animes } of byUser.values()) {
        for (const anime of animes) {
            const show = shows.get(anime.id);
            if (show) show.owners.push(username);
            else shows.set(anime.id, { anime, owners: [username] });
        }
    }

    const people = byUser.size;
    const needed = people <= 2 ? people : Math.max(2, Math.ceil(people / 2));
    return [...shows.values()]
        .filter(show => show.owners.length >= needed)
        .sort((a, b) =>
            b.owners.length - a.owners.length
            || b.anime.averageScore - a.anime.averageScore
            || a.anime.id - b.anime.id);
}
