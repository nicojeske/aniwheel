import React from "react";
import Header from "./Header";
import {Wheel} from "@/app/components/Wheel/Wheel";

// AniList's covers. If one is ever replaced there, its segment shows a plain colour.
const COVERS = "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large";
const SHOWS = [
    {title: "Frieren", cover: `${COVERS}/bx154587-qQTzQnEJJ3oB.jpg`},
    {title: "Cowboy Bebop", cover: `${COVERS}/bx1-GCsPm7waJ4kS.png`},
    {title: "Mob Psycho 100", cover: `${COVERS}/bx21507-6YUSbh2m0N1p.jpg`},
    {title: "Monster", cover: `${COVERS}/bx19-gtMC64182sm4.jpg`},
    {title: "Haikyu!!", cover: `${COVERS}/bx20464-ooZUyBe4ptp9.png`},
    {title: "Spy x Family", cover: `${COVERS}/bx140960-Kb6R5nYQfjmP.jpg`},
    {title: "Mushishi", cover: `${COVERS}/bx457-l6cTtNgI9Bi6.png`},
    {title: "Steins;Gate", cover: `${COVERS}/bx9253-tIUXF2gfU8Sg.jpg`},
    {title: "One Piece", cover: `${COVERS}/bx21-ELSYx3yMPcKM.jpg`},
    {title: "Nichijou", cover: `${COVERS}/bx10165-tw8Cz7K9tfVJ.png`},
    {title: "Vinland Saga", cover: `${COVERS}/bx101348-2fhDFPCuMNiz.jpg`},
    {title: "Your Name", cover: `${COVERS}/bx21519-SUo3ZQuCbYhJ.png`},
    {title: "Gurren Lagann", cover: `${COVERS}/bx2001-XwRnjzGeFWRQ.png`},
    {title: "Trigun", cover: `${COVERS}/bx6-wd4saT1JzStH.jpg`},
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
