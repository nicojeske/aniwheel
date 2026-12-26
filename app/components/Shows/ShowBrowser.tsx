import React, {useState} from "react";
import {AdjustmentsHorizontalIcon, MagnifyingGlassIcon} from "@heroicons/react/24/solid";
import {MediaStatus} from "@/app/gql/graphql";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {useAnimeFilters} from "@/app/hooks/useAnimeFilter";
import useInfiniteScroll from "@/app/hooks/useInfiniteScroll";
import Filters, {countActiveFilters, hidesUnreleased, resetFilters} from "./Filters";
import {COVER_GRID, ROW_GRID, ShowCard, ShowRow} from "./ShowCard";
import ViewToggle from "./ViewToggle";

interface ShowBrowserProps {
    animes: AnimeEntryModel[];
    selectedIds: number[];
    onSelect: (id: number) => void;
}

/** Search, filter and tick the loaded shows. */
export default function ShowBrowser({animes, selectedIds, onSelect}: ShowBrowserProps) {
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [isCompact, setIsCompact] = useState(false);
    const {uniqueOptions, filterStates, filterAnimes, selectedAnimesOutOfFiltered} = useAnimeFilters(animes, selectedIds);
    const shown = filterAnimes(animes, selectedIds);
    const {ref, data, hasMore} = useInfiniteScroll(shown, 42, 42);

    const activeFilters = countActiveFilters(filterStates, uniqueOptions);
    const isAllSelected = shown.length > 0 && shown.every(anime => selectedIds.includes(anime.id));
    const toggleAll = () => shown
        .filter(anime => selectedIds.includes(anime.id) === isAllSelected)
        .forEach(anime => onSelect(anime.id));
    const reset = () => {
        resetFilters(filterStates, uniqueOptions);
        filterStates.setFilterText("");
        filterStates.setShowSelectedOnly(false);
    };

    const Show = isCompact ? ShowRow : ShowCard;

    return (
        <section aria-label="Shows">
            <div className="sticky top-0 z-20 bg-page py-3">
                <div className="gutter flex flex-wrap items-center gap-2 sm:gap-3">
                    <label className="flex min-h-[44px] w-full min-w-0 items-center gap-2 rounded-full bg-surface px-4 focus-within:outline focus-within:outline-[3px] sm:w-auto sm:flex-1">
                        <MagnifyingGlassIcon className="h-5 w-5 shrink-0 text-muted"/>
                        <input
                            type="search"
                            aria-label="Search by title"
                            placeholder="Search by title"
                            value={filterStates.filterText}
                            onChange={event => filterStates.setFilterText(event.target.value)}
                            className="w-full min-w-0 bg-transparent py-2 outline-none placeholder:text-muted focus-visible:outline-none"
                        />
                    </label>
                    <button onClick={() => setIsFiltersOpen(true)} className="btn-surface px-4">
                        <AdjustmentsHorizontalIcon className="h-5 w-5"/>
                        Filters{activeFilters > 0 && ` (${activeFilters})`}
                    </button>
                    <button
                        aria-pressed={filterStates.showSelectedOnly}
                        onClick={() => filterStates.setShowSelectedOnly(!filterStates.showSelectedOnly)}
                        className="chip min-h-[44px] text-base font-bold"
                    >
                        Picked
                    </button>
                    <div className="ml-auto"><ViewToggle isCompact={isCompact} onChange={setIsCompact}/></div>
                </div>
            </div>

            <div className="gutter pt-2">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm">
                    <p className="text-muted">
                        {shown.length === animes.length ? `${animes.length} shows` : `${shown.length} of ${animes.length} shows`}
                        {selectedAnimesOutOfFiltered > 0 && `, ${selectedAnimesOutOfFiltered} picked ones are hidden by the filters`}
                        {hidesUnreleased(filterStates, uniqueOptions) && <>
                            . Unreleased shows are hidden.{' '}
                            <button
                                onClick={() => filterStates.setSelectedStatus([...filterStates.selectedStatus, MediaStatus.NotYetReleased])}
                                className="text-link py-1 font-bold text-ink"
                            >
                                Show them
                            </button>
                        </>}
                    </p>
                    {shown.length > 0 && (
                        <button onClick={toggleAll} className="text-link py-1 font-bold">
                            {isAllSelected ? "Unpick all" : `Pick all ${shown.length}`}
                        </button>
                    )}
                </div>

                {shown.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="mb-4 text-lg">No show matches your search and filters.</p>
                        <button onClick={reset} className="btn-surface">Clear search and filters</button>
                    </div>
                ) : (
                    <div className={isCompact ? ROW_GRID : COVER_GRID}>
                        {data.map(anime => (
                            <Show key={anime.id} anime={anime} selected={selectedIds.includes(anime.id)} onSelect={onSelect}/>
                        ))}
                    </div>
                )}
                {hasMore && <div ref={ref} className="h-px"/>}
            </div>

            {isFiltersOpen && (
                <Filters
                    filters={filterStates}
                    options={uniqueOptions}
                    resultCount={shown.length}
                    onClose={() => setIsFiltersOpen(false)}
                />
            )}
        </section>
    );
}
