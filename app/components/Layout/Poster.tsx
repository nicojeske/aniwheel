import React from "react";
import Header from "./Header";
import {Wheel} from "@/app/components/Wheel/Wheel";

const SHOWS = [
    "Frieren", "Cowboy Bebop", "Mob Psycho 100", "Monster", "Haikyu!!", "Spy x Family", "Mushishi",
    "Steins;Gate", "One Piece", "Nichijou", "Vinland Saga", "Your Name", "Gurren Lagann", "Trigun",
];

/** A full-screen poster with the big wheel. Used wherever there is no list to show yet. */
export default function Poster({children}: { children: React.ReactNode }) {
    return (
        <div className="relative flex min-h-dvh flex-col overflow-hidden bg-field text-on-field">
            <Header/>
            <main className="gutter relative z-10 flex flex-1 flex-col lg:justify-center lg:pb-24">
                <div className="w-full max-w-lg pt-4 sm:pt-10 lg:pt-0">{children}</div>
            </main>
            <div
                aria-hidden
                className="pointer-events-none relative mx-auto -mb-[60vw] mt-14 w-[120vw] max-w-[900px] shrink-0 self-center max-lg:left-1/2 max-lg:mx-0 max-lg:-translate-x-1/2 max-lg:self-start sm:-mb-[420px] lg:absolute lg:left-[52%] lg:top-[14vh] lg:m-0 lg:w-[max(58vw,105vh)] lg:max-w-none"
            >
                <Wheel entries={SHOWS} wheelClassName="turn-slowly"/>
            </div>
        </div>
    );
}
