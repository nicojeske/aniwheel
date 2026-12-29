import React, {useEffect, useRef, useState} from "react";
import Image from "next/image";
import Confetti from "react-confetti-boom";
import {ArrowTopRightOnSquareIcon, XMarkIcon} from "@heroicons/react/24/solid";
import configuration from "@/configuration";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {SharedSpin} from "@/app/models/Room";
import useWheelAnimation from "@/app/hooks/useWheelAnimation";
import useUserSettings from "@/app/hooks/useUserSettings";
import {OpeningWithName} from "@/app/services/animethemesApi";
import {anilistUrl, describeAnime} from "@/app/utils/animeUtils";
import AudioPlayer from "./AudioPlayer";
import {Wheel, WHEEL_COLORS} from "./Wheel";

interface WheelStageProps {
    selectedAnimes: AnimeEntryModel[];
    onClose: () => void;
    onSelection: (anime: AnimeEntryModel | null) => void;
    openingTheme: OpeningWithName | undefined;
    wheelLimit: number;
    /** Set in a room, where the server draws the shows and the winner for everyone. */
    shared?: { spin: SharedSpin; canSpin: boolean; onSpin: () => void; hostName: string };
}

function drawShows(animes: AnimeEntryModel[], limit: number): AnimeEntryModel[] {
    return [...animes].sort(() => 0.5 - Math.random()).slice(0, limit);
}

/** The full-screen wheel. It starts spinning as soon as it opens. */
export default function WheelStage({
                                       selectedAnimes,
                                       onClose,
                                       onSelection,
                                       openingTheme,
                                       wheelLimit,
                                       shared,
                                   }: WheelStageProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const wheelRef = useRef<SVGSVGElement>(null);
    const pointerRef = useRef<SVGSVGElement>(null);
    const [ownDraw] = useState(() => drawShows(selectedAnimes, wheelLimit));
    const animes = shared ? shared.spin.animes : ownDraw;
    const {autoplayOpening, setAutoplayOpening} = useUserSettings();

    const {isSpinning, selectedAnime: winner, spinWheel} = useWheelAnimation({
        animes,
        wheelRef,
        pointerRef,
        onSelection,
        sharedSpin: shared?.spin,
    });

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        document.documentElement.style.overflow = 'hidden';
        if (!shared) spinWheel();
        return () => {
            dialog?.close();
            document.documentElement.style.overflow = '';
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-label="The wheel"
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
            className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overflow-x-hidden bg-field text-on-field"
        >
            {winner && configuration.enableConfetti && (
                <Confetti mode="boom" particleCount={140} shapeSize={14} y={0.3} launchSpeed={1.6} spreadDeg={70} colors={WHEEL_COLORS}/>
            )}
            <button
                onClick={onClose}
                aria-label="Close the wheel"
                className="fixed right-3 top-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-on-field text-field sm:right-6 sm:top-6"
            >
                <XMarkIcon className="h-6 w-6"/>
            </button>

            <div className="mx-auto grid min-h-full max-w-[1500px] grid-cols-[minmax(0,1fr)] content-center items-center gap-x-16 gap-y-5 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] lg:px-12">
                <div className="mx-auto w-[min(86vw,50dvh)] lg:w-[min(100%,88dvh)]">
                    <Wheel
                        entries={animes.map(anime => ({title: anime.title, cover: anime.coverImageUrlLarge}))}
                        wheelRef={wheelRef}
                        pointerRef={pointerRef}
                        isSpinning={isSpinning}
                        winner={winner ? animes.indexOf(winner) : -1}
                    />
                </div>

                <div className="mx-auto w-full max-w-md">
                    <div aria-live="polite">
                        {winner ? <Winner anime={winner}/> : (
                            <p className="text-center font-display text-2xl lg:mb-4 lg:text-left lg:text-4xl">Spinning...</p>
                        )}
                    </div>
                    {!winner && (
                        <ul className="hidden max-h-[60dvh] overflow-y-auto font-medium lg:block">
                            {animes.map(anime => <li key={anime.id} className="truncate py-0.5">{anime.title}</li>)}
                        </ul>
                    )}

                    {winner && (shared && !shared.canSpin ? (
                        <p className="mt-5 font-medium">{shared.hostName} can spin again.</p>
                    ) : (
                        <button
                            onClick={shared ? shared.onSpin : spinWheel}
                            disabled={isSpinning}
                            className="btn-accent mt-5 w-full py-3 text-lg"
                        >
                            Spin again
                        </button>
                    ))}

                    {winner && openingTheme && (
                        <div className="mt-4">
                            <AudioPlayer
                                key={openingTheme.openingUrl}
                                src={openingTheme.openingUrl}
                                title={openingTheme.name}
                                autoplay={autoplayOpening}
                            />
                            <label className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium">
                                <input
                                    type="checkbox"
                                    checked={autoplayOpening}
                                    onChange={event => setAutoplayOpening(event.target.checked)}
                                    className="slider h-5 w-5"
                                />
                                Play openings automatically
                            </label>
                        </div>
                    )}
                </div>
            </div>
        </dialog>
    );
}

const Winner = ({anime}: { anime: AnimeEntryModel }) => (
    <div className="rise flex items-center gap-4 lg:block">
        <div className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl lg:h-[min(52dvh,480px)] lg:w-auto">
            <Image src={anime.coverImageUrlLarge} alt="" fill sizes="(max-width: 1024px) 112px, 320px" className="object-cover"/>
        </div>
        <div className="min-w-0 lg:mt-5">
            <p className="font-medium">The wheel picked</p>
            <h2 data-testid="winner" className="line-clamp-3 text-balance font-display text-2xl leading-tight lg:text-4xl lg:leading-[1.1]">
                {anime.title}
            </h2>
            <p className="mt-1 lg:mt-2">{describeAnime(anime)}</p>
            <a
                href={anilistUrl(anime.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link mt-1 inline-flex min-h-[40px] items-center gap-1.5 font-bold"
            >
                Open on AniList <ArrowTopRightOnSquareIcon className="h-4 w-4"/>
            </a>
        </div>
    </div>
);
