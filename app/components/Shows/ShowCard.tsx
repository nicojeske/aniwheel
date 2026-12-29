import React from "react";
import Image from "next/image";
import {ArrowTopRightOnSquareIcon, CheckIcon} from "@heroicons/react/24/solid";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {anilistUrl, describeAnime} from "@/app/utils/animeUtils";

interface ShowProps {
    anime: AnimeEntryModel;
    selected: boolean;
    onSelect: (id: number) => void;
    note?: string;
}

export const COVER_GRID = "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 md:grid-cols-5 xl:grid-cols-7";
export const ROW_GRID = "grid gap-1 md:grid-cols-2 md:gap-x-6 xl:grid-cols-3";

/** A cover that is ticked by clicking anywhere on it. */
export const ShowCard = ({anime, selected, onSelect, note}: ShowProps) => (
    <div className="group relative min-w-0">
        <label className="block cursor-pointer">
            <input type="checkbox" checked={selected} onChange={() => onSelect(anime.id)} className="peer sr-only"/>
            <span
                className={`relative block aspect-[2/3] overflow-hidden rounded-xl bg-surface outline-offset-2 transition-[transform,box-shadow] duration-150 peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-ink ${
                    selected ? 'scale-[0.96] shadow-[0_0_0_4px_var(--page),0_0_0_9px_var(--accent)]' : 'group-hover:scale-[1.02]'
                }`}
            >
                <Image
                    src={anime.coverImageUrlLarge}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 33vw, (max-width: 768px) 25vw, (max-width: 1280px) 20vw, 190px"
                    className="object-cover"
                />
                {selected && (
                    <span className="absolute bottom-0 left-0 flex h-9 w-9 items-center justify-center rounded-tr-xl bg-accent text-on-accent sm:h-11 sm:w-11">
                        <CheckIcon className="h-5 w-5 sm:h-6 sm:w-6"/>
                    </span>
                )}
            </span>
            <span className="mt-3 line-clamp-2 text-sm font-bold leading-snug">{anime.title}</span>
            <span className="mt-0.5 block text-[13px] text-muted">{describeAnime(anime, true)}</span>
            {note && <span className="mt-0.5 block text-[13px] text-danger">{note}</span>}
        </label>
        <AnilistLink
            anime={anime}
            className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-night text-white opacity-0 focus-visible:opacity-100 group-hover:opacity-100 max-sm:hidden"
        />
    </div>
);

/** The same as one line, to see many shows at once. */
export const ShowRow = ({anime, selected, onSelect, note}: ShowProps) => (
    <div className={`flex min-w-0 items-center rounded-xl ${selected ? 'bg-surface' : ''}`}>
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl p-2">
            <input type="checkbox" checked={selected} onChange={() => onSelect(anime.id)} className="peer sr-only"/>
            <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-ink ${
                    selected ? 'border-accent bg-accent text-on-accent' : 'border-muted'
                }`}
            >
                {selected && <CheckIcon className="h-4 w-4"/>}
            </span>
            <span className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-surface">
                <Image src={anime.coverImageUrlMedium} alt="" fill sizes="40px" className="object-cover"/>
            </span>
            <span className="min-w-0">
                <span className="block truncate text-[15px] font-bold">{anime.title}</span>
                <span className="block truncate text-[13px] text-muted">{describeAnime(anime)}</span>
                {note && <span className="block truncate text-[13px] text-danger">{note}</span>}
            </span>
        </label>
        <AnilistLink anime={anime} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted hover:text-ink"/>
    </div>
);

const AnilistLink = ({anime, className}: { anime: AnimeEntryModel, className: string }) => (
    <a
        href={anilistUrl(anime.id)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${anime.title} on AniList`}
        title="Open on AniList"
        className={className}
    >
        <ArrowTopRightOnSquareIcon className="h-4 w-4"/>
    </a>
);
