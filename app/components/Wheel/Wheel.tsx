import React, {useId} from "react";
import {getImageProps} from "next/image";

export type WheelEntry = { title: string, cover: string };

type WheelProps = {
    entries: WheelEntry[];
    wheelRef?: React.RefObject<SVGSVGElement>;
    pointerRef?: React.RefObject<SVGSVGElement>;
    wheelClassName?: string;
    isSpinning?: boolean;
    /** The entry to light up. -1 while there is no winner. */
    winner?: number;
}

const SIZE = 1000;
const CENTER = SIZE / 2;
const VIEW_BOX = `0 0 ${SIZE} ${SIZE}`;

// The turning part, which has its own coordinates from 0 to 1000 inside the frame
const RADIUS = 492;
const PIN_RADIUS = 478;
const HUB = 84;
/** Titles start near the rim and run inwards */
const TITLE_START = 458;
const MAX_TITLE_SIZE = 38;
const MIN_TITLE_SIZE = 28;

const BULBS = 28;

const INK = "#1C1714";
const CREAM = "#FFF6E3";
const COLORS = [
    {fill: "#E2342A", text: "#FFFFFF"},
    {fill: CREAM, text: INK},
    {fill: "#2478C8", text: "#FFFFFF"},
    {fill: "#FFCF24", text: INK},
    {fill: "#FF9EB8", text: INK},
];
export const WHEEL_COLORS = COLORS.map(color => color.fill);

/**
 * Fills the width of its container. The segment under the pointer (at the top) wins.
 *
 * Only the inner svg turns. Frame, light and shadow stay still, as on a real wheel, and
 * are layers of their own, so that the browser can turn the covers without redrawing them.
 */
export const Wheel: React.FC<WheelProps> = ({entries, wheelRef, pointerRef, wheelClassName, isSpinning = false, winner = -1}) => {
    const id = useId().replace(/:/g, '');
    const lights = isSpinning ? 'lights-fast' : winner >= 0 ? 'lights-won' : 'lights-slow';

    return (
        <div className="relative pt-[6%]">
            <div className="relative aspect-square">
                <div className="absolute inset-0 translate-x-[1.5%] translate-y-[2.5%] rounded-full bg-black/20"/>
                <Frame id={id}/>
                {/* Clipped, because the corners of the turning square would make the page scroll */}
                <div className="absolute inset-[5.5%] overflow-hidden rounded-full">
                    <svg ref={wheelRef} viewBox={VIEW_BOX} className={`block w-full will-change-transform ${wheelClassName ?? ''}`}>
                        <defs>
                            <radialGradient id={`${id}-depth`} gradientUnits="userSpaceOnUse" cx={CENTER} cy={CENTER} r={RADIUS}>
                                <stop offset="0.15" stopColor={INK} stopOpacity="0.75"/>
                                <stop offset="0.5" stopColor={INK} stopOpacity="0"/>
                            </radialGradient>
                            <Brass id={`${id}-pin`}/>
                        </defs>
                        <circle cx={CENTER} cy={CENTER} r={CENTER} fill={INK}/>
                        {entries.map((entry, index) => (
                            <Segment key={index} id={`${id}-${index}`} entry={entry} index={index} count={entries.length} depth={`url(#${id}-depth)`}/>
                        ))}
                        <Spotlight winner={winner} count={entries.length}/>
                        <circle cx={CENTER} cy={CENTER} r={RADIUS + 2} fill="none" stroke={INK} strokeWidth="8"/>
                        {entries.map((_, index) => {
                            const pin = point(index * 360 / entries.length, PIN_RADIUS);
                            return <circle key={index} cx={pin.x} cy={pin.y} r="9" fill={`url(#${id}-pin)`} stroke={INK} strokeWidth="3"/>;
                        })}
                        <circle cx={CENTER} cy={CENTER} r={HUB} fill={`url(#${id}-pin)`} stroke={INK} strokeWidth="6"/>
                        <circle cx={CENTER} cy={CENTER} r={HUB - 18} fill="#C9251C" stroke={INK} strokeWidth="5"/>
                        <path d={starPath(40, 18)} fill={CREAM} stroke={INK} strokeWidth="4" strokeLinejoin="round"/>
                    </svg>
                </div>
                <Light id={id}/>
                <Bulbs className="opacity-30"/>
                <Bulbs lit={0} className={lights}/>
                <Bulbs lit={1} className={`${lights} lights-second`}/>
            </div>
            <Pointer id={id} pointerRef={pointerRef}/>
        </div>
    );
};

/** Like a manga volume: the title on a coloured spine, next to it the cover. */
const Segment = ({id, entry, index, count, depth}: { id: string, entry: WheelEntry, index: number, count: number, depth: string }) => {
    const angle = 360 / count;
    const start = index * angle;
    const color = colorOf(index, count);
    const spine = Math.min(60, (2 * Math.PI * RADIUS / count) * 0.42);
    const title = fitTitle(entry.title, angle, spine);
    const path = segmentPath(start, start + angle);

    // The cover stands upright when its segment is at the top, and is wide enough to fill it
    const chord = angle < 180 ? 2 * RADIUS * Math.sin(angle * Math.PI / 360) : 2 * RADIUS;
    const width = round(Math.max(chord, RADIUS * 2 / 3) + spine / 2);
    const height = round(width * 1.5);

    return (
        <g data-title={entry.title}>
            <clipPath id={id}><path d={path}/></clipPath>
            <g clipPath={`url(#${id})`}>
                <path d={path} fill={color.fill}/>
                {entry.cover && (
                    <image
                        href={coverUrl(entry.cover, count > 12 ? 128 : 256)}
                        x={round(CENTER - width / 2 + spine / 4)}
                        y={CENTER - RADIUS}
                        width={width}
                        height={height}
                        preserveAspectRatio="xMidYMin slice"
                        transform={`rotate(${round(start + angle / 2 + 90)} ${CENTER} ${CENTER})`}
                    />
                )}
                <path d={path} fill={depth}/>
                <g transform={`rotate(${round(start)} ${CENTER} ${CENTER})`}>
                    <rect x={CENTER} y={CENTER} width={RADIUS} height={round(spine)} fill={color.fill}/>
                    <path d={`M${CENTER} ${round(CENTER + spine)}h${RADIUS}`} stroke={INK} strokeWidth="4"/>
                    <text
                        transform={`translate(${CENTER + TITLE_START} ${round(CENTER + spine / 2)}) rotate(180)`}
                        dominantBaseline="central"
                        fontSize={round(title.size)}
                        fontWeight="700"
                        fill={color.text}
                        className="select-none font-sans"
                    >
                        {title.text}
                    </text>
                </g>
            </g>
            <path d={path} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round"/>
        </g>
    );
};

/** Darkens everything but the winner. */
const Spotlight = ({winner, count}: { winner: number, count: number }) => {
    if (winner < 0) return null;
    const angle = 360 / count;
    return (
        <g className="fade-in">
            <path d={segmentPath((winner + 1) * angle, (winner + count) * angle)} fill={INK} opacity="0.68"/>
            <path d={segmentPath(winner * angle, (winner + 1) * angle)} fill="none" stroke="#FFCF24" strokeWidth="14" strokeLinejoin="round"/>
        </g>
    );
};

const Frame = ({id}: { id: string }) => (
    <svg viewBox={VIEW_BOX} className="absolute inset-0 w-full">
        <defs>
            <Brass id={`${id}-brass`}/>
            <linearGradient id={`${id}-frame`} x1="0.2" y1="0" x2="0.8" y2="1">
                <stop offset="0" stopColor="#5A4840"/>
                <stop offset="0.5" stopColor="#2B221E"/>
                <stop offset="1" stopColor="#120E0C"/>
            </linearGradient>
        </defs>
        <circle cx={CENTER} cy={CENTER} r="500" fill={INK}/>
        <circle cx={CENTER} cy={CENTER} r="492" fill={`url(#${id}-brass)`}/>
        <circle cx={CENTER} cy={CENTER} r="483" fill={`url(#${id}-frame)`}/>
        <circle cx={CENTER} cy={CENTER} r="452" fill={`url(#${id}-brass)`}/>
    </svg>
);

/** Light from the top left and the shadow that the frame throws on the wheel */
const Light = ({id}: { id: string }) => (
    <svg viewBox={VIEW_BOX} className="pointer-events-none absolute inset-0 w-full">
        <defs>
            <linearGradient id={`${id}-gloss`} x1="0.15" y1="0.05" x2="0.6" y2="0.7">
                <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.2"/>
                <stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
            </linearGradient>
            <radialGradient id={`${id}-edge`} cx="0.51" cy="0.52" r="0.5">
                <stop offset="0.93" stopColor={INK} stopOpacity="0"/>
                <stop offset="1" stopColor={INK} stopOpacity="0.45"/>
            </radialGradient>
        </defs>
        <circle cx={CENTER} cy={CENTER} r="444" fill={`url(#${id}-edge)`}/>
        <path d="M80 640A444 444 0 0 1 700 104Q330 200 80 640Z" fill={`url(#${id}-gloss)`}/>
        <ellipse cx="478" cy="470" rx="30" ry="17" fill="#FFFFFF" opacity="0.45" transform="rotate(-35 478 470)"/>
    </svg>
);

/** All bulbs switched off, or every second one switched on */
const Bulbs = ({lit, className}: { lit?: 0 | 1, className: string }) => (
    <svg viewBox={VIEW_BOX} className={`pointer-events-none absolute inset-0 w-full ${className}`}>
        {Array.from({length: BULBS}, (_, index) => {
            if (lit !== undefined && index % 2 !== lit) return null;
            const {x, y} = point((index + 0.5) * 360 / BULBS, 467.5);
            return (
                <g key={index}>
                    {lit !== undefined && <circle cx={x} cy={y} r="19" fill="#FFCF24" opacity="0.35"/>}
                    <circle cx={x} cy={y} r="10.5" fill={lit === undefined ? "#FFCF24" : "#FFF3C4"}/>
                </g>
            );
        })}
    </svg>
);

const Pointer = ({id, pointerRef}: { id: string, pointerRef?: React.RefObject<SVGSVGElement> }) => (
    <svg ref={pointerRef} viewBox="0 0 100 150" className="absolute left-1/2 top-0 z-10 w-[11%] origin-[50%_25%] -translate-x-1/2">
        <path d="M20 5H50V145L20 72Q8 38 20 5Z" fill="#F0483D"/>
        <path d="M80 5H50V145L80 72Q92 38 80 5Z" fill="#B51E16"/>
        <path d="M20 5H80Q92 38 80 72L50 145L20 72Q8 38 20 5Z" fill="none" stroke={INK} strokeWidth="7" strokeLinejoin="round"/>
        <circle cx="50" cy="38" r="15" fill={`url(#${id}-brass)`} stroke={INK} strokeWidth="5"/>
    </svg>
);

const Brass = ({id}: { id: string }) => (
    <linearGradient id={id} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stopColor="#FFF0BC"/>
        <stop offset="0.45" stopColor="#E3AE3F"/>
        <stop offset="1" stopColor="#8F5E1A"/>
    </linearGradient>
);

/** The cover through Next's image service, which is much smaller than the original */
function coverUrl(src: string, width: number) {
    return getImageProps({src, alt: "", width, height: width * 1.5}).props.src;
}

function colorOf(index: number, count: number) {
    // The last segment touches the first one, so it must not have the same colour
    if (index === count - 1 && index % COLORS.length === 0 && count > 1) return COLORS[2];
    return COLORS[index % COLORS.length];
}

// Rounded, because server and browser can differ in the last digit
function round(value: number) {
    return Math.round(value * 100) / 100;
}

function point(angle: number, radius: number) {
    const radians = (angle * Math.PI) / 180;
    return {x: round(CENTER + radius * Math.cos(radians)), y: round(CENTER + radius * Math.sin(radians))};
}

function segmentPath(startAngle: number, endAngle: number) {
    const start = point(startAngle, RADIUS);
    const end = point(endAngle, RADIUS);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M${CENTER} ${CENTER}L${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}Z`;
}

function starPath(outer: number, inner: number) {
    return Array.from({length: 10}, (_, index) => {
        const {x, y} = point(index * 36 - 90, index % 2 === 0 ? outer : inner);
        return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
    }).join('') + 'Z';
}

/** Long titles get smaller first, and are only cut when they still do not fit. */
function fitTitle(text: string, angle: number, spine: number) {
    const largest = Math.min(MAX_TITLE_SIZE, spine * 0.64);
    for (let size = largest; ; size--) {
        // A narrow segment ends before the hub is reached
        const needed = spine / 2 + size * 0.4;
        const innerEnd = Math.max(HUB + 12, angle < 90 ? needed / Math.tan(angle * Math.PI / 180) : 0);
        const space = (TITLE_START - innerEnd) / size;
        if (estimateWidth(text) <= space) return {text, size};
        if (size - 1 < MIN_TITLE_SIZE) {
            let end = text.length;
            while (end > 1 && estimateWidth(text.slice(0, end)) > space - 0.6) end--;
            return {text: `${text.slice(0, end).trimEnd()}…`, size};
        }
    }
}

/** In multiples of the font size. An estimate, because the server cannot measure text. */
function estimateWidth(text: string) {
    return [...text].reduce((width, char) =>
        width + (/[^\x00-\u024f]/.test(char) ? 1 : /[A-Z@&%]/.test(char) ? 0.68 : /[ .,:;'!ilj]/.test(char) ? 0.3 : 0.55), 0);
}
