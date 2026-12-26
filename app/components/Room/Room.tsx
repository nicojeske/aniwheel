'use client';

import React, {useEffect, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import configuration from "@/configuration";
import {MediaListStatus} from "@/app/gql/graphql";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {useRoom} from "@/app/hooks/useRoom";
import {getOpeningThemeForAnime} from "@/app/services/animethemesApi";
import Alert from "@/app/components/Layout/Alert";
import Footer from "@/app/components/Layout/Footer";
import Header from "@/app/components/Layout/Header";
import Poster from "@/app/components/Layout/Poster";
import StatusSelect from "@/app/components/Setup/StatusSelect";
import Dock from "@/app/components/Shows/Dock";
import WheelStage from "@/app/components/Wheel/WheelStage";
import {convertMediaStatusToString} from "@/app/mapper/WatchStatusMapper";
import {SPIN_DURATION_MS, winningIndex} from "@/room-server/src/protocol";
import CopyLinkButton from "./CopyLinkButton";
import JoinForm from "./JoinForm";
import MatchList from "./MatchList";
import MemberList from "./MemberList";

// People who join within this time after a spin still see how it ended
const SHOW_RESULT_MS = 15_000;

export default function Room({code: initialCode}: { code: string | null }) {
    const room = useRoom(initialCode);
    const {phase, state, matches, spin} = room;
    const [openSpinId, setOpenSpinId] = useState<number | null>(null);
    const [drawnAnime, setDrawnAnime] = useState<AnimeEntryModel | null>(null);

    useEffect(() => {
        if (spin && Date.now() < spin.startsAt + SPIN_DURATION_MS + SHOW_RESULT_MS) setOpenSpinId(spin.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [spin?.id]);

    const {data: openingTheme} = useQuery({
        queryKey: ['openingTheme', drawnAnime?.id],
        queryFn: async () => getOpeningThemeForAnime(drawnAnime?.id as number),
        enabled: !!drawnAnime && configuration.enableOpenings,
    });

    if (phase === 'connecting') {
        return <Notice title="Connecting to the room...">
            {!room.online && <p>If this takes long, the room server may be down.</p>}
        </Notice>;
    }
    if (phase === 'ended') {
        return <Notice title="This room has ended">
            <p>Rooms close when everybody has left. You can start a new one.</p>
            <NoticeLink href="/r/new" text="Start a new room"/>
        </Notice>;
    }
    if (phase === 'left') {
        return <Notice title="You left the room">
            <NoticeLink href="/" text="Back to Aniwheel"/>
        </Notice>;
    }
    if (phase === 'replaced') {
        return <Notice title="This room is open in another tab">
            <p>Continue there, or reload this page to use the room here.</p>
        </Notice>;
    }
    if (phase === 'form' || !state) {
        return <Poster>
            <JoinForm
                isNew={!initialCode}
                present={room.present}
                online={room.online}
                error={room.error}
                onJoin={room.join}
            />
        </Poster>;
    }

    const isHost = state.hostId === room.memberId;
    const hostName = state.members.find(member => member.id === state.hostId)?.username ?? 'The host';
    const pickedAnimes = matches.shows.filter(show => state.picked.includes(show.anime.id)).map(show => show.anime);
    const isWheelOpen = !!spin && openSpinId === spin.id;
    const spinWheel = () => room.send({type: 'spin'});
    const lastWinner = spin && !isWheelOpen && Date.now() > spin.startsAt + SPIN_DURATION_MS
        ? spin.animes[winningIndex(spin.rotation, spin.animes.length)]
        : null;

    return (
        <>
            <div className="bg-field text-on-field">
                <Header/>
                <div className="gutter flex flex-col gap-5 pb-7 pt-2 sm:pb-10 sm:pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <h1 className="font-display text-3xl leading-[1.1] sm:text-5xl">Room {room.code}</h1>
                        <div className="flex gap-3">
                            <CopyLinkButton code={room.code!}/>
                            <button onClick={room.leave} className="btn-line">Leave</button>
                        </div>
                    </div>
                    {!room.online && <Alert role="status">Connection lost. Reconnecting...</Alert>}
                    {room.error && <Alert>{room.error}</Alert>}
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <MemberList members={state.members} hostId={state.hostId} ownId={room.memberId} onRename={room.rename}/>
                        {isHost ? (
                            <div className="shrink-0 lg:w-60">
                                <label htmlFor="room-status" className="sr-only">Which list</label>
                                <StatusSelect
                                    id="room-status"
                                    value={state.watchState as MediaListStatus}
                                    onChange={watchState => room.send({type: 'watchState', watchState})}
                                />
                            </div>
                        ) : (
                            <p className="shrink-0 font-medium lg:py-2">
                                List: {convertMediaStatusToString(state.watchState as MediaListStatus)}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <main className="gutter pt-6">
                {lastWinner && (
                    <p className="mb-4">
                        Last pick:{' '}
                        <button onClick={() => setOpenSpinId(spin!.id)} className="text-link py-2 text-left font-bold">
                            {lastWinner.title}
                        </button>
                    </p>
                )}
                <MatchList
                    matches={matches.shows}
                    total={matches.total}
                    members={state.members}
                    picked={state.picked}
                    onPick={(ids, isPicked) => room.send({type: 'pick', ids, picked: isPicked})}
                />
            </main>

            <Dock animes={pickedAnimes} wheelLimit={state.wheelLimit} hint={isHost ? undefined : `${hostName} spins the wheel`}>
                {isHost && (
                    <button
                        onClick={spinWheel}
                        disabled={state.picked.length < 2 || !room.online}
                        className="btn-lamp min-h-[52px] px-7 text-lg"
                    >
                        Spin
                    </button>
                )}
            </Dock>
            <Footer/>

            {isWheelOpen && (
                <WheelStage
                    selectedAnimes={spin.animes}
                    onClose={() => {
                        setOpenSpinId(null);
                        setDrawnAnime(null);
                    }}
                    onSelection={setDrawnAnime}
                    openingTheme={drawnAnime ? openingTheme : undefined}
                    wheelLimit={state.wheelLimit}
                    shared={{spin, canSpin: isHost, onSpin: spinWheel, hostName}}
                />
            )}
        </>
    );
}

const Notice = ({title, children}: { title: string, children?: React.ReactNode }) => (
    <Poster>
        <h1 className="mb-5 text-balance font-display text-4xl leading-[1.08] sm:text-6xl">{title}</h1>
        <div className="flex max-w-md flex-col items-start gap-6 text-lg">{children}</div>
    </Poster>
);

const NoticeLink = ({href, text}: { href: string, text: string }) => (
    // A full page load on purpose: it starts with a fresh connection
    <a href={href} className="btn-accent">{text}</a>
);
