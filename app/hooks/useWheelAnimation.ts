import React, { useRef, useState, useEffect } from 'react';
import configuration from '@/configuration';
import AnimeEntryModel from '@/app/models/AnimeEntry';
import {SharedSpin} from '@/app/models/Room';
import {SPIN_DURATION_MS, winningIndex} from '@/room-server/src/protocol';

type UseWheelAnimationProps = {
    animes: AnimeEntryModel[];
    wheelRef: React.RefObject<SVGSVGElement>;
    pointerRef: React.RefObject<SVGSVGElement>;
    onSelection: (anime: AnimeEntryModel | null) => void;
    /** In a room, the spin that the server drew for everyone. */
    sharedSpin?: SharedSpin;
};

export default function useWheelAnimation({
                                              animes,
                                              wheelRef,
                                              pointerRef,
                                              onSelection,
                                              sharedSpin,
                                          }: UseWheelAnimationProps) {
    const [isSpinning, setIsSpinning] = useState(false);
    const [selectedAnime, setSelectedAnime] = useState<AnimeEntryModel | null>(null);

    // Animation variables
    const animationRef = useRef<number>();
    const startTimeRef = useRef<number>();
    const totalRotationRef = useRef<number>(0);
    const currentRotationRef = useRef<number>(0);
    const lastClickRotationRef = useRef<number>(0);

    // Sound refs
    const clickSoundRef = useRef<HTMLAudioElement>();
    const fanfareSoundRef = useRef<HTMLAudioElement>();

    useEffect(() => {
        // Initialize sounds
        clickSoundRef.current = new Audio('/click.mp3');
        clickSoundRef.current.volume = 0.5;

        fanfareSoundRef.current = new Audio('/fanfare.mp3');
        fanfareSoundRef.current.volume = 0.1;

        return () => {
            // Clean up on unmount
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, []);

    useEffect(() => {
        onSelection(selectedAnime);

        if (selectedAnime) {
            // Play fanfare sound
            if (fanfareSoundRef.current && configuration.playFanfare) {
                fanfareSoundRef.current.currentTime = 0;
                fanfareSoundRef.current.play().catch(ignoreBlockedSound);
            }
        } else {
            // Reset fanfare sound
            if (fanfareSoundRef.current && configuration.playFanfare) {
                fanfareSoundRef.current.pause();
                fanfareSoundRef.current.currentTime = 0;
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedAnime]);

    const playClickSound = () => {
        if (clickSoundRef.current && configuration.playClicks) {
            clickSoundRef.current.currentTime = 0;
            clickSoundRef.current.play().catch(ignoreBlockedSound);
        }
    };

    const flickPointer = () => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        pointerRef.current?.animate(
            [{rotate: '-14deg'}, {rotate: '0deg'}],
            {duration: 160, easing: 'ease-out'},
        );
    };

    const animateWheel = (timestamp: number) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp;
        const elapsed = timestamp - startTimeRef.current;

        // A shared spin can start slightly in the future
        const progress = Math.max(elapsed / SPIN_DURATION_MS, 0);

        const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
        const easedProgress = easeOutCubic(Math.min(progress, 1));

        const rotation = easedProgress * totalRotationRef.current + currentRotationRef.current;

        // Update wheel rotation
        if (wheelRef.current) {
            wheelRef.current.style.transform = `rotate(${rotation}deg)`;
        }

        // Play click sound when passing a pin
        const normalizedRotation = rotation % 360;
        const arrowOffset = 90;
        const currentArrowRotation = (normalizedRotation + arrowOffset) % 360;
        const degreesPerPin = 360 / animes.length;
        const rotationSinceLastClick = currentArrowRotation - lastClickRotationRef.current;

        if (rotationSinceLastClick >= degreesPerPin || rotationSinceLastClick < 0) {
            playClickSound();
            flickPointer();
            lastClickRotationRef.current = currentArrowRotation;
        }

        if (progress < 1) {
            animationRef.current = requestAnimationFrame(animateWheel);
        } else {
            cancelAnimationFrame(animationRef.current!);
            setIsSpinning(false);
            currentRotationRef.current = rotation % 360;

            // Determine selected anime
            setSelectedAnime(animes[winningIndex(rotation, animes.length)]);
        }
    };


    const startSpin = (rotation: number, startTime?: number) => {
        if (animationRef.current) cancelAnimationFrame(animationRef.current);

        setIsSpinning(true);
        setSelectedAnime(null);

        // Reset animation variables
        startTimeRef.current = startTime;
        totalRotationRef.current = rotation;
        currentRotationRef.current = 0;
        lastClickRotationRef.current = 0;

        animationRef.current = requestAnimationFrame(animateWheel);
    };

    const spinWheel = () => {
        if (isSpinning) return;
        startSpin(Math.floor(Math.random() * 360) + 3600);
    };

    useEffect(() => {
        // Counting from the shared start lets people who join late see the wheel where everyone else does
        if (sharedSpin) startSpin(sharedSpin.rotation, performance.now() + sharedSpin.startsAt - Date.now());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sharedSpin?.id]);

    return {
        isSpinning,
        selectedAnime,
        spinWheel,
    };
}

// Browsers refuse sound until somebody has clicked on the page, for example after a reload
function ignoreBlockedSound() {}
