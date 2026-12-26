'use client';

import React, {useEffect, useState} from "react";
import Link from "next/link";
import {useQuery} from "@tanstack/react-query";
import configuration from "@/configuration";
import {MediaListStatus} from "@/app/gql/graphql";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {useResponsive} from "@/app/hooks/useResponsive";
import {useRoom} from "@/app/hooks/useRoom";
import {getOpeningThemeForAnime} from "@/app/services/animethemesApi";
import CustomButton from "@/app/components/Configuration/CustomButton";
import MediaListStatusSelector from "@/app/components/Configuration/MediaListStatusSelector";
import SpinningWheelModal from "@/app/components/Wheel/SpinningWheelModal";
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
    const {windowSize} = useResponsive();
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
        return <JoinForm
            isNew={!initialCode}
            present={room.present}
            online={room.online}
            error={room.error}
            onJoin={room.join}
        />;
    }

    const isHost = state.hostId === room.memberId;
    const hostName = state.members.find(member => member.id === state.hostId)?.username;
    const picked = state.picked.length;
    const isWheelOpen = !!spin && openSpinId === spin.id;
    const spinWheel = () => room.send({type: 'spin'});
    const lastWinner = spin && !isWheelOpen && Date.now() > spin.startsAt + SPIN_DURATION_MS
        ? spin.animes[winningIndex(spin.rotation, spin.animes.length)]
        : null;

    return (
        <>
            <header className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <h1 className="text-3xl font-bold">
                    <Link href="/">Ani<span className="text-blue-500">wheel</span></Link>
                    {' '}room <span className="font-mono text-gray-400">{room.code}</span>
                </h1>
                <div className="flex gap-3">
                    <CopyLinkButton code={room.code!}/>
                    <button onClick={room.leave} className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors">
                        Leave
                    </button>
                </div>
            </header>

            {!room.online && <Banner text="Connection lost. Reconnecting..."/>}
            {room.error && <Banner text={room.error}/>}

            <div className="flex flex-col lg:flex-row gap-8">
                <div className="flex flex-col gap-6 lg:w-1/4 lg:sticky lg:top-10 lg:self-start">
                    <MemberList members={state.members} hostId={state.hostId} ownId={room.memberId} onRename={room.rename}/>
                    {isHost ? (
                        <MediaListStatusSelector
                            selectedWatchState={state.watchState as MediaListStatus}
                            setSelectedWatchState={watchState => room.send({type: 'watchState', watchState})}
                        />
                    ) : (
                        <p className="text-sm text-gray-400">
                            Showing lists: {convertMediaStatusToString(state.watchState as MediaListStatus)}
                        </p>
                    )}
                    {isHost ? (
                        <CustomButton
                            onClick={spinWheel}
                            text={`Spin the wheel (${Math.min(picked, state.wheelLimit)} shows)`}
                            color="tertiary"
                            disabled={picked < 2 || !room.online}
                            disabledText="Tick at least 2 shows"
                        />
                    ) : (
                        <p className="text-gray-300">{hostName} is the host and spins the wheel.</p>
                    )}
                    {picked > state.wheelLimit && (
                        <p className="text-sm text-yellow-500">
                            {picked} shows are ticked. The wheel takes {state.wheelLimit} of them at random.
                        </p>
                    )}
                    {lastWinner && (
                        <p className="text-gray-300">
                            Last pick:{' '}
                            <button onClick={() => setOpenSpinId(spin!.id)} className="text-blue-400 hover:underline text-left">
                                {lastWinner.title}
                            </button>
                        </p>
                    )}
                </div>

                <div className="lg:w-3/4">
                    <MatchList
                        matches={matches.shows}
                        total={matches.total}
                        members={state.members}
                        picked={state.picked}
                        onPick={(ids, isPicked) => room.send({type: 'pick', ids, picked: isPicked})}
                    />
                </div>
            </div>

            {isWheelOpen && (
                <SpinningWheelModal
                    selectedAnimes={spin.animes}
                    onClose={() => {
                        setOpenSpinId(null);
                        setDrawnAnime(null);
                    }}
                    onSelection={setDrawnAnime}
                    spinWheelSize={Math.min(0.5 * windowSize.width, 0.5 * windowSize.height)}
                    showConfetti={!!drawnAnime}
                    openingTheme={drawnAnime ? openingTheme : undefined}
                    wheelLimit={state.wheelLimit}
                    shared={{spin, canSpin: isHost, onSpin: spinWheel}}
                />
            )}
        </>
    );
}

const Notice = ({title, children}: { title: string, children?: React.ReactNode }) => (
    <div className="flex flex-col items-center gap-4 text-center py-20 text-gray-400">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        {children}
    </div>
);

const NoticeLink = ({href, text}: { href: string, text: string }) => (
    // A full page load on purpose: it starts with a fresh connection
    <a href={href} className="rounded-lg px-4 py-2 font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors">
        {text}
    </a>
);

const Banner = ({text}: { text: string }) => (
    <p role="status" className="rounded-lg bg-yellow-900/40 border border-yellow-700 text-yellow-200 px-4 py-2">{text}</p>
);
