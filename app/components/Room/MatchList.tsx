import React, {useState} from "react";
import {COVER_GRID, ROW_GRID, ShowCard, ShowRow} from "@/app/components/Shows/ShowCard";
import ViewToggle from "@/app/components/Shows/ViewToggle";
import {RoomMatch} from "@/app/models/Room";
import {joinNames} from "@/app/utils/animeUtils";
import {RoomMember} from "@/room-server/src/protocol";

interface MatchListProps {
    matches: RoomMatch[];
    total: number;
    members: RoomMember[];
    picked: number[];
    onPick: (ids: number[], picked: boolean) => void;
}

export default function MatchList({matches, total, members, picked, onPick}: MatchListProps) {
    const [isCompact, setIsCompact] = useState(false);
    const pickedIds = new Set(picked);
    // The same AniList user can be here twice, but counts once
    const people = [...new Map(members.filter(member => member.list === 'ready')
        .map(member => [member.username.toLowerCase(), member.username])).values()];
    const loading = members.some(member => member.list === 'loading');

    if (matches.length === 0) {
        return <p className="py-16 text-center text-lg">
            {loading ? 'Loading lists...'
                : people.length > 1 ? 'You have no shows in common. The host can try another list.'
                    : people.length === 1 ? 'This list is empty. The host can try another one.'
                        : 'No list could be loaded yet.'}
        </p>;
    }

    const groups = new Map<number, RoomMatch[]>();
    for (const match of matches) {
        groups.set(match.owners.length, [...groups.get(match.owners.length) ?? [], match]);
    }
    const missing = (owners: string[]) => people.filter(name => !owners.some(owner => owner.toLowerCase() === name.toLowerCase()));
    const Show = isCompact ? ShowRow : ShowCard;

    return (
        <div className="flex flex-col gap-10">
            {(people.length === 1 || total > matches.length) && (
                <p className="-mb-4 max-w-xl text-muted">
                    {people.length === 1 && <>This is only {people[0]}&apos;s list so far. Share the link, and only the shows you have in common stay. </>}
                    {total > matches.length && `Showing the ${matches.length} best rated of ${total} shows.`}
                </p>
            )}
            {[...groups].map(([owners, shows], index) => {
                const ids = shows.map(show => show.anime.id);
                const allPicked = ids.every(id => pickedIds.has(id));
                return (
                    <section key={owners}>
                        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                            <h2 className="mr-auto font-display text-xl sm:text-2xl">
                                {people.length === 1 ? 'On the list'
                                    : owners === people.length ? "On everyone's list"
                                        : `On ${owners} of ${people.length} lists`}
                                {' '}({shows.length})
                            </h2>
                            <button onClick={() => onPick(ids, !allPicked)} className="text-link shrink-0 py-2 text-sm font-bold">
                                {allPicked ? 'Unpick all' : 'Pick all'}
                            </button>
                            {index === 0 && <ViewToggle isCompact={isCompact} onChange={setIsCompact}/>}
                        </div>
                        <div className={isCompact ? ROW_GRID : COVER_GRID}>
                            {shows.map(({anime, owners: names}) => (
                                <Show
                                    key={anime.id}
                                    anime={anime}
                                    selected={pickedIds.has(anime.id)}
                                    onSelect={() => onPick([anime.id], !pickedIds.has(anime.id))}
                                    note={names.length < people.length ? `Not on ${joinNames(missing(names))}'s list` : undefined}
                                />
                            ))}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
