import React, {useCallback, useEffect, useRef, useState} from "react";
import {PauseIcon, PlayIcon, SpeakerWaveIcon, SpeakerXMarkIcon} from "@heroicons/react/24/solid";
import useUserSettings from "@/app/hooks/useUserSettings";

type AudioPlayerProps = {
    src: string;
    title: string;
    autoplay: boolean;
}

const formatTime = (seconds: number): string =>
    `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;

/** Plays an opening. Space pauses and M mutes, unless a control has the focus. */
export default function AudioPlayer({src, title, autoplay}: AudioPlayerProps) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isReady, setIsReady] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const {audioVolume, setAudioVolume} = useUserSettings();

    const togglePlay = useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) audio.play().catch(() => undefined);
        else audio.pause();
    }, []);

    useEffect(() => {
        if (audioRef.current) audioRef.current.volume = audioVolume / 100;
    }, [audioVolume]);

    useEffect(() => {
        // Browsers can refuse to start sound by themselves. Then the play button is still there.
        if (autoplay) audioRef.current?.play().catch(() => undefined);
        // Only when the opening appears, not when the setting is changed while it plays
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            if ((event.target as HTMLElement).closest('input, button, a, select')) return;
            if (event.code === 'Space') {
                event.preventDefault();
                togglePlay();
            } else if (event.code === 'KeyM') {
                setIsMuted(muted => !muted);
            }
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [togglePlay]);

    const isSilent = isMuted || audioVolume === 0;

    return (
        <div className="flex items-center gap-3 rounded-2xl bg-dock p-3 text-on-dock">
            <audio
                ref={audioRef}
                src={src}
                muted={isMuted}
                onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
                onCanPlay={() => setIsReady(true)}
                onTimeUpdate={event => setCurrentTime(event.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />
            <button
                onClick={togglePlay}
                disabled={!isReady}
                aria-label={isPlaying ? "Pause the opening" : "Play the opening"}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lamp text-night disabled:opacity-50"
            >
                {isPlaying ? <PauseIcon className="h-6 w-6"/> : <PlayIcon className="h-6 w-6"/>}
            </button>
            <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-bold">{title}</span>
                    <span className="shrink-0 tabular-nums">{formatTime(currentTime)} / {formatTime(duration)}</span>
                </div>
                <div className="flex items-center gap-2 text-lamp">
                    <input
                        type="range"
                        aria-label="Position"
                        min={0}
                        max={duration || 1}
                        step="any"
                        value={currentTime}
                        onChange={event => {
                            if (audioRef.current) audioRef.current.currentTime = Number(event.target.value);
                            setCurrentTime(Number(event.target.value));
                        }}
                        className="slider h-8 min-w-0 flex-1"
                    />
                    <button
                        onClick={() => setIsMuted(!isMuted)}
                        aria-label={isMuted ? "Sound on" : "Sound off"}
                        className="p-1.5 text-on-dock"
                    >
                        {isSilent ? <SpeakerXMarkIcon className="h-5 w-5"/> : <SpeakerWaveIcon className="h-5 w-5"/>}
                    </button>
                    <input
                        type="range"
                        aria-label="Volume"
                        min={0}
                        max={100}
                        value={isMuted ? 0 : audioVolume}
                        onChange={event => {
                            setAudioVolume(Number(event.target.value));
                            setIsMuted(false);
                        }}
                        className="slider h-8 w-16"
                    />
                </div>
            </div>
        </div>
    );
}
