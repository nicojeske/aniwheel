import React from "react";
import {CompactAnimeItem} from "@/app/components/AnimeContent/AnimeGrid/Card/CompactAnimeItem";
import {RoomMatch} from "@/app/models/Room";
import {RoomMember} from "@/room-server/src/protocol";

interface MatchListProps {
    matches: RoomMatch[];
    total: number;
    members: RoomMember[];
    picked: number[];
    onPick: (ids: number[], picked: boolean) => void;
}

export default function MatchList({matches, total, members, picked, onPick}: MatchListProps) {
    const pickedIds = new Set(picked);
    // The same AniList user can be here twice, but counts once
    const people = [...new Map(members.filter(member => member.list === 'ready')
        .map(member => [member.username.toLowerCase(), member.username])).values()];
    const loading = members.some(member => member.list === 'loading');

    if (matches.length === 0) {
        return <p className="text-gray-400">
            {loading ? 'Loading lists...'
                : people.length > 1 ? 'You have no shows in common. The host can try another watch status.'
                    : people.length === 1 ? 'This list is empty. Try another watch status.'
                        : 'No list could be loaded yet.'}
        </p>;
    }

    const groups = new Map<number, RoomMatch[]>();
    for (const match of matches) {
        groups.set(match.owners.length, [...groups.get(match.owners.length) ?? [], match]);
    }

    return (
        <div className="flex flex-col gap-8">
            {people.length === 1 && (
                <p className="text-gray-400">
                    This is only {people[0]}&apos;s list so far. Share the link, and only the shows you have in common stay.
                </p>
            )}
            {total > matches.length && (
                <p className="text-sm text-yellow-500">Showing the {matches.length} best rated of {total} shows.</p>
            )}
            {[...groups].map(([owners, shows]) => {
                const ids = shows.map(show => show.anime.id);
                const allPicked = ids.every(id => pickedIds.has(id));
                return (
                    <section key={owners}>
                        <div className="flex items-baseline justify-between gap-4 mb-3">
                            <h2 className="text-lg font-medium">
                                {people.length === 1 ? 'On the list'
                                    : owners === people.length ? "On everyone's list"
                                        : `On ${owners} of ${people.length} lists`}
                                {' '}<span className="text-gray-400">({shows.length})</span>
                            </h2>
                            <button onClick={() => onPick(ids, !allPicked)} className="text-sm text-blue-400 hover:underline">
                                {allPicked ? 'Untick all' : 'Tick all'}
                            </button>
                        </div>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                            {shows.map(({anime, owners: names}) => (
                                <CompactAnimeItem
                                    key={anime.id}
                                    anime={anime}
                                    selected={pickedIds.has(anime.id)}
                                    onSelect={() => onPick([anime.id], !pickedIds.has(anime.id))}
                                    note={names.length < people.length
                                        ? `Not on the list of ${people.filter(name => !names.some(owner => owner.toLowerCase() === name.toLowerCase())).join(', ')}`
                                        : undefined}
                                />
                            ))}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
