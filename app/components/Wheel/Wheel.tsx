import React from "react";

type WheelProps = {
    entries: string[];
    wheelRef?: React.RefObject<SVGSVGElement>;
    pointerRef?: React.RefObject<SVGSVGElement>;
    wheelClassName?: string;
}

const SIZE = 1000;
const CENTER = SIZE / 2;
const RIM = 26;
const RADIUS = CENTER - RIM;
const HUB = 74;
/** Labels start near the rim and run inwards */
const LABEL_START = RADIUS - 34;

const INK = "#1C1714";
const COLORS = [
    {fill: "#E2342A", text: "#FFFFFF"},
    {fill: "#FFF6E3", text: INK},
    {fill: "#2478C8", text: "#FFFFFF"},
    {fill: "#FFCF24", text: INK},
    {fill: "#FF9EB8", text: INK},
];
export const WHEEL_COLORS = COLORS.map(color => color.fill);

/** Fills the width of its container. The segment under the pointer (at the top) wins. */
export const Wheel: React.FC<WheelProps> = ({entries, wheelRef, pointerRef, wheelClassName}) => {
    const segmentAngle = 360 / entries.length;

    return (
        <div className="relative pt-[5%]">
            {/* Clipped, because the corners of the turning square would make the page scroll */}
            <div className="overflow-hidden rounded-full">
                <svg ref={wheelRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className={`block w-full ${wheelClassName ?? ''}`}>
                    <circle cx={CENTER} cy={CENTER} r={CENTER} fill={INK}/>
                    {entries.map((entry, index) => {
                        const color = colorOf(index, entries.length);
                        const middle = (index + 0.5) * segmentAngle;
                        // Turn labels on the left half around, so that they are not upside down at the start
                        const flipped = middle > 90 && middle < 270;
                        const label = fitLabel(entry, entries.length);
                        return (
                            <g key={index}>
                                <path d={segmentPath(index * segmentAngle, (index + 1) * segmentAngle)} fill={color.fill} stroke={INK} strokeWidth="3"/>
                                <text
                                    transform={`rotate(${middle} ${CENTER} ${CENTER}) translate(${CENTER + LABEL_START} ${CENTER})${flipped ? ' rotate(180)' : ''}`}
                                    textAnchor={flipped ? "start" : "end"}
                                    dominantBaseline="central"
                                    fontSize={label.size}
                                    fontWeight="700"
                                    fill={color.text}
                                    className="select-none font-sans"
                                >
                                    {label.text}
                                </text>
                            </g>
                        );
                    })}
                    {entries.map((_, index) => {
                        const pin = point(index * segmentAngle, RADIUS + RIM / 2);
                        return <circle key={index} cx={pin.x} cy={pin.y} r="8" fill="#FFF6E3"/>;
                    })}
                    <circle cx={CENTER} cy={CENTER} r={HUB} fill={INK}/>
                    <circle cx={CENTER} cy={CENTER} r={HUB - 18} fill="#E2342A"/>
                    <circle cx={CENTER} cy={CENTER} r="16" fill="#FFF6E3"/>
                </svg>
            </div>
            <svg ref={pointerRef} viewBox="0 0 60 80" className="absolute left-1/2 top-0 z-10 w-[8%] origin-top -translate-x-1/2">
                <path d="M4 4h52L30 76z" fill="#E2342A" stroke={INK} strokeWidth="6" strokeLinejoin="round"/>
            </svg>
        </div>
    );
};

function colorOf(index: number, count: number) {
    // The last segment touches the first one, so it must not have the same colour
    if (index === count - 1 && index % COLORS.length === 0 && count > 1) return COLORS[2];
    return COLORS[index % COLORS.length];
}

function point(angle: number, radius: number) {
    const radians = (angle * Math.PI) / 180;
    // Rounded, because server and browser can differ in the last digit
    const round = (value: number) => Math.round(value * 100) / 100;
    return {x: round(CENTER + radius * Math.cos(radians)), y: round(CENTER + radius * Math.sin(radians))};
}

function segmentPath(startAngle: number, endAngle: number) {
    const start = point(startAngle, RADIUS);
    const end = point(endAngle, RADIUS);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M${CENTER} ${CENTER}L${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}Z`;
}

/** Long titles get smaller first, and are only cut when they still do not fit. */
function fitLabel(text: string, count: number) {
    const largest = Math.min(40, (Math.PI * RADIUS) / count);
    const smallest = Math.min(28, largest);
    for (let size = largest; ; size--) {
        // A segment gets too narrow for the letters before it reaches the hub
        const innerEnd = Math.max(HUB + 14, (size * count) / (2 * Math.PI));
        const space = (LABEL_START - innerEnd) / size;
        if (estimateWidth(text) <= space) return {text, size};
        if (size - 1 < smallest) {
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
