import React, {useEffect, useRef, useState} from "react";
import {XMarkIcon} from "@heroicons/react/24/solid";
import {MediaStatus} from "@/app/gql/graphql";
import {FilterStates, UniqueOptions} from "@/app/hooks/useAnimeFilter";
import {seasonLabel, statusLabel} from "@/app/utils/animeUtils";

const span = (values: number[]): [number, number] => [Math.min(...values), Math.max(...values)];
const isSame = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1];

/** Unreleased shows are hidden at first, which does not count as a filter that somebody set. */
function defaultStatuses(options: UniqueOptions): string[] {
    return options.statuses.includes(MediaStatus.NotYetReleased)
        ? options.statuses.filter(status => status !== MediaStatus.NotYetReleased)
        : [];
}

export function hidesUnreleased(filters: FilterStates, options: UniqueOptions): boolean {
    return options.statuses.includes(MediaStatus.NotYetReleased)
        && !filters.selectedStatus.includes(MediaStatus.NotYetReleased);
}

export function countActiveFilters(filters: FilterStates, options: UniqueOptions): number {
    const statuses = defaultStatuses(options);
    const isDefaultStatus = filters.selectedStatus.length === statuses.length
        && statuses.every(status => filters.selectedStatus.includes(status));
    return [
        filters.selectedGenres.length > 0,
        filters.selectedSeasons.length > 0,
        filters.selectedYears.length > 0,
        !isDefaultStatus,
        !isSame(filters.episodeRange, span(options.episodeCounts)),
        !isSame(filters.scoreRange, span(options.scores)),
    ].filter(Boolean).length;
}

export function resetFilters(filters: FilterStates, options: UniqueOptions): void {
    filters.setSelectedGenres([]);
    filters.setSelectedSeasons([]);
    filters.setSelectedYears([]);
    filters.setSelectedStatus(defaultStatuses(options));
    filters.setEpisodeRange(span(options.episodeCounts));
    filters.setScoreRange(span(options.scores));
}

interface FiltersProps {
    filters: FilterStates;
    options: UniqueOptions;
    resultCount: number;
    onClose: () => void;
}

/** A panel at the side, or a sheet from the bottom on phones. */
export default function Filters({filters, options, resultCount, onClose}: FiltersProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-label="Filters"
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
            // The dialog itself is only hit when the click is on the backdrop
            onClick={event => event.target === event.currentTarget && onClose()}
            className="m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-3xl bg-page text-ink sm:ml-auto sm:mt-0 sm:h-dvh sm:max-h-none sm:w-[440px] sm:rounded-none"
        >
            <div className="flex max-h-[88dvh] flex-col sm:h-full sm:max-h-none">
                <div className="flex items-center justify-between px-5 pt-4">
                    <h2 className="font-display text-2xl">Filters</h2>
                    <button onClick={onClose} aria-label="Close filters" className="-mr-2 flex h-11 w-11 items-center justify-center">
                        <XMarkIcon className="h-6 w-6"/>
                    </button>
                </div>
                <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 py-4">
                    <Range label="Score" unit="%" bounds={span(options.scores)} value={filters.scoreRange} onChange={filters.setScoreRange}/>
                    <Range label="Episodes" bounds={span(options.episodeCounts)} value={filters.episodeRange} onChange={filters.setEpisodeRange}/>
                    <Chips
                        label="Genres"
                        hint={filters.selectedGenres.length > 1 ? "Shows need all of them" : undefined}
                        options={[...options.genres].sort()}
                        selected={filters.selectedGenres}
                        onChange={filters.setSelectedGenres}
                    />
                    <Chips label="Season" options={options.seasons} selected={filters.selectedSeasons} onChange={filters.setSelectedSeasons} getLabel={seasonLabel}/>
                    <Chips label="Status" options={options.statuses} selected={filters.selectedStatus} onChange={filters.setSelectedStatus} getLabel={statusLabel}/>
                    <Chips
                        label="Year"
                        options={[...options.years].sort((a, b) => b - a)}
                        selected={filters.selectedYears}
                        onChange={filters.setSelectedYears}
                        getLabel={year => year > 0 ? String(year) : "Unknown"}
                    />
                </div>
                <div className="flex gap-3 border-t border-line p-4">
                    <button onClick={() => resetFilters(filters, options)} className="btn-surface">Reset</button>
                    <button onClick={onClose} className="btn-accent flex-1">
                        Show {resultCount} {resultCount === 1 ? "show" : "shows"}
                    </button>
                </div>
            </div>
        </dialog>
    );
}

interface ChipsProps<T> {
    label: string;
    hint?: string;
    options: T[];
    selected: T[];
    onChange: (values: T[]) => void;
    getLabel?: (option: T) => string;
}

function Chips<T extends string | number>({label, hint, options, selected, onChange, getLabel = String}: ChipsProps<T>) {
    return (
        <fieldset>
            <legend className="mb-2 font-bold">
                {label}{hint && <span className="ml-2 text-sm font-medium text-muted">{hint}</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
                {options.map(option => {
                    const isSelected = selected.includes(option);
                    return (
                        <button
                            key={option}
                            aria-pressed={isSelected}
                            onClick={() => onChange(isSelected ? selected.filter(value => value !== option) : [...selected, option])}
                            className="chip"
                        >
                            {getLabel(option)}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}

interface RangeProps {
    label: string;
    unit?: string;
    bounds: [number, number];
    value: [number, number];
    onChange: (value: [number, number]) => void;
}

function Range({label, unit = '', bounds: [min, max], value: [low, high], onChange}: RangeProps) {
    const [lastMoved, setLastMoved] = useState<'low' | 'high'>('high');
    if (min === max) return null;
    const percent = (value: number) => ((value - min) / (max - min)) * 100;

    return (
        <fieldset>
            <legend className="flex w-full justify-between font-bold">
                {label}
                <span className="font-medium tabular-nums">{low}{unit} to {high}{unit}</span>
            </legend>
            <div className="range-pair relative h-11">
                <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line">
                    <div className="absolute h-full rounded-full bg-ink" style={{left: `${percent(low)}%`, right: `${100 - percent(high)}%`}}/>
                </div>
                <input
                    type="range"
                    aria-label={`${label}, lowest`}
                    min={min}
                    max={max}
                    value={low}
                    // Whichever was moved last is on top, so that both can be pulled apart again
                    style={{zIndex: lastMoved === 'low' ? 2 : 1}}
                    onChange={event => {
                        setLastMoved('low');
                        onChange([Math.min(Number(event.target.value), high), high]);
                    }}
                />
                <input
                    type="range"
                    aria-label={`${label}, highest`}
                    min={min}
                    max={max}
                    value={high}
                    style={{zIndex: lastMoved === 'high' ? 2 : 1}}
                    onChange={event => {
                        setLastMoved('high');
                        onChange([low, Math.max(Number(event.target.value), low)]);
                    }}
                />
            </div>
        </fieldset>
    );
}
