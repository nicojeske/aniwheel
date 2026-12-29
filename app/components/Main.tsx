'use client';

import React, {useEffect, useRef, useState} from "react";
import Link from "next/link";
import {useQuery} from "@tanstack/react-query";
import {useIsClient} from "usehooks-ts";
import configuration from "@/configuration";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {MediaListStatus} from "@/app/gql/graphql";
import {getOpeningThemeForAnime} from "@/app/services/animethemesApi";
import {useAnimeSelections} from "@/app/hooks/useAnimeSelection";
import {useAnimeData} from "@/app/hooks/useAnimeData";
import {joinNames} from "@/app/utils/animeUtils";
import Alert from "@/app/components/Layout/Alert";
import Footer from "@/app/components/Layout/Footer";
import Header from "@/app/components/Layout/Header";
import Poster from "@/app/components/Layout/Poster";
import SetupForm from "@/app/components/Setup/SetupForm";
import StatusSelect from "@/app/components/Setup/StatusSelect";
import Dock from "@/app/components/Shows/Dock";
import ShowBrowser from "@/app/components/Shows/ShowBrowser";
import {COVER_GRID} from "@/app/components/Shows/ShowCard";
import WheelStage from "@/app/components/Wheel/WheelStage";

export default function Main() {
    const {
        userSelection,
        setUserSelection,
        userSelectionsByUsernames,
        handleSelectAnime,
        setUsernames,
        setWatchState,
        createLocalStorageEntry,
        getUsernamesKey
    } = useAnimeSelections();

    const {
        animes,
        loading,
        error,
        fetchAnimes,
        fetchAnimeWithCache,
        fetchAnimeNoCache
    } = useAnimeData();

    const isClient = useIsClient();
    const [showWheel, setShowWheel] = useState(false);
    const [drawnAnime, setDrawnAnime] = useState<AnimeEntryModel | null>(null);
    /** The people are being changed, so nothing loads until the form is sent */
    const [isEditing, setIsEditing] = useState(false);
    /** The people whose shows are on the screen, which can differ from what is being typed */
    const [loadedNames, setLoadedNames] = useState<string[] | null>(null);
    /** The list that was requested last, to not ask AniList for it twice */
    const requestedRef = useRef('');

    const {data: openingTheme} = useQuery({
        queryKey: ['openingTheme', drawnAnime?.id],
        queryFn: async () => getOpeningThemeForAnime(drawnAnime?.id as number),
        enabled: !!drawnAnime && configuration.enableOpenings,
    });

    const listKey = `${getUsernamesKey(userSelection.userNames)} ${userSelection.watchState}`;

    const load = async (fetchFunction: typeof fetchAnimeNoCache) => {
        const names = userSelection.userNames.map(name => name.trim()).filter(Boolean);
        requestedRef.current = listKey;
        const loaded = await fetchAnimes(fetchFunction, userSelection.userNames, userSelection.watchState);
        // After a failure the old shows stay, so their names have to stay too
        if (!loaded) return false;
        setLoadedNames(names);
        return true;
    };

    // Effect for fetching animes when usernames or watch state changes
    useEffect(() => {
        if (isEditing || requestedRef.current === listKey) return;
        const usernamesKey = getUsernamesKey(userSelection.userNames);
        if (userSelectionsByUsernames[usernamesKey] &&
            userSelectionsByUsernames[usernamesKey].selections[userSelection.watchState]) {
            load(fetchAnimeWithCache).catch(console.error);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userSelection.userNames, userSelection.watchState]);

    // Effect for handling initial anime load and local storage
    useEffect(() => {
        const anyEmpty = (x: string) => x.trim() === '';
        if (animes.length === 0 || userSelection.userNames.some(anyEmpty)) {
            return;
        }

        const usernamesKey = getUsernamesKey(userSelection.userNames);
        const existingSelection = userSelectionsByUsernames[usernamesKey];

        if (existingSelection) {
            // The list that was just asked for counts, not the one from last time
            const {watchState} = userSelection;
            setUserSelection({...existingSelection, watchState});
            if (existingSelection.watchState !== watchState) setWatchState(watchState);
        } else if (animes.length > 0) {
            createLocalStorageEntry(userSelection.userNames, userSelection.watchState);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [animes]);

    const selectedIds = userSelection.selections[userSelection.watchState] ?? [];
    const selectedAnimes = animes.filter(anime => selectedIds.includes(anime.id));

    const setupForm = (
        <SetupForm
            usernames={userSelection.userNames}
            watchState={userSelection.watchState}
            loading={loading}
            onSetUsernames={names => {
                setIsEditing(true);
                setUsernames(names);
            }}
            onSetWatchState={setWatchState}
            onSubmit={async () => {
                if (await load(fetchAnimeNoCache)) setIsEditing(false);
            }}
        />
    );
    const message = error ?? (loadedNames && !loading && animes.length === 0
        ? loadedNames.length > 1
            ? `${joinNames(loadedNames)} have no shows in common on this list. Try another one.`
            : "This list is empty. Try another one."
        : null);

    // Without shows, the poster is the page
    if (animes.length === 0) {
        return (
            <>
                <Poster>
                    <h1 className="text-balance font-display text-4xl leading-[1.08] sm:text-6xl">
                        What are we watching tonight?
                    </h1>
                    <p className="mb-6 mt-3 max-w-md text-lg sm:mt-4">
                        Load your AniList list, pick the candidates and let the wheel decide.
                    </p>
                    <div className="max-w-md">
                        {message && <div className="mb-4"><Alert>{message}</Alert></div>}
                        {setupForm}
                        {isClient && configuration.enableRooms && (
                            <p className="mt-5">
                                Watching with friends?{' '}
                                <Link href="/r/new" className="text-link font-bold">Start a room</Link>
                                {' '}and spin the same wheel together.
                            </p>
                        )}
                    </div>
                </Poster>
                <Footer/>
            </>
        );
    }

    const names = loadedNames ?? [];

    return (
        <>
            <div className="bg-field text-on-field">
                <Header/>
                <main className="gutter pb-7 pt-2 sm:pb-10 sm:pt-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                        <h1 className="text-balance font-display text-3xl leading-[1.1] sm:text-5xl">
                            {names.length > 1 ? `${joinNames(names)} have ${animes.length} in common` : `${names[0] ?? 'Your'}'s list`}
                        </h1>
                        {!isEditing && (
                            <div className="flex shrink-0 gap-3">
                                <div className="min-w-0 flex-1 lg:w-60">
                                    <label htmlFor="list-status" className="sr-only">Which list</label>
                                    <StatusSelect
                                        id="list-status"
                                        value={userSelection.watchState as MediaListStatus}
                                        onChange={setWatchState}
                                    />
                                </div>
                                <button onClick={() => setIsEditing(true)} className="btn-line min-h-[48px]">Change people</button>
                            </div>
                        )}
                    </div>
                    {(message || isEditing) && (
                        <div className="mt-6 max-w-md">
                            {message && <div className="mb-4"><Alert>{message}</Alert></div>}
                            {isEditing && <>
                                {setupForm}
                                <button
                                    onClick={() => {
                                        if (loadedNames) setUsernames(loadedNames);
                                        setIsEditing(false);
                                    }}
                                    className="text-link mt-3 min-h-[44px] font-bold"
                                >
                                    Cancel
                                </button>
                            </>}
                        </div>
                    )}
                </main>
            </div>

            {loading ? <LoadingGrid/> : (
                <ShowBrowser
                    // A new list starts with fresh filters, because their options come from the list
                    key={`${names.join()}-${userSelection.watchState}`}
                    animes={animes}
                    selectedIds={selectedIds}
                    onSelect={handleSelectAnime}
                />
            )}

            <Dock animes={selectedAnimes} wheelLimit={configuration.wheelLimit}>
                {selectedAnimes.length > 0 && (
                    <button
                        onClick={() => selectedAnimes.forEach(anime => handleSelectAnime(anime.id))}
                        className="min-h-[44px] px-1 text-sm font-bold hover:underline sm:text-base"
                    >
                        Clear
                    </button>
                )}
                <button
                    onClick={() => setShowWheel(true)}
                    disabled={selectedAnimes.length < 2 || loading}
                    className="btn-lamp min-h-[52px] px-7 text-lg"
                >
                    Spin
                </button>
            </Dock>
            <Footer/>

            {showWheel && (
                <WheelStage
                    selectedAnimes={selectedAnimes}
                    onClose={() => {
                        setShowWheel(false);
                        setDrawnAnime(null);
                    }}
                    onSelection={setDrawnAnime}
                    openingTheme={drawnAnime ? openingTheme : undefined}
                    wheelLimit={configuration.wheelLimit}
                />
            )}
        </>
    );
}

const LoadingGrid = () => (
    <div className="gutter pt-8" role="status" aria-label="Loading shows">
        <div className={COVER_GRID}>
            {Array.from({length: 14}, (_, index) => (
                <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-surface"/>
            ))}
        </div>
    </div>
);
