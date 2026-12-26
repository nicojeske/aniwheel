import React from "react";
import Image from "next/image";
import AnimeEntryModel from "@/app/models/AnimeEntry";

interface DockProps {
    /** The ticked shows */
    animes: AnimeEntryModel[];
    wheelLimit: number;
    /** Replaces the count, for example to say who spins */
    hint?: string;
    children: React.ReactNode;
}

/** The bar at the bottom: what is on the wheel, and the button to spin it. */
export default function Dock({animes, wheelLimit, hint, children}: DockProps) {
    const count = animes.length;
    const covers = animes.slice(0, 5);

    return (
        <div className="sticky bottom-0 z-30 mt-10 px-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:px-8 sm:pb-5">
            <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-[28px] bg-dock p-2.5 pl-4 text-on-dock shadow-xl sm:gap-5">
                {covers.length > 0 && (
                    <div className="hidden shrink-0 -space-x-4 sm:flex" aria-hidden>
                        {covers.map(anime => (
                            <span key={anime.id} className="relative block h-14 w-10 overflow-hidden rounded-md bg-muted ring-2 ring-dock">
                                <Image src={anime.coverImageUrlMedium} alt="" fill sizes="40px" className="object-cover"/>
                            </span>
                        ))}
                    </div>
                )}
                <p className="min-w-0 flex-1 text-sm leading-snug sm:text-base">
                    <strong className="block">
                        {count === 0 ? "The wheel is empty" : `${count} ${count === 1 ? "show" : "shows"} on the wheel`}
                    </strong>
                    <span className="block text-[13px] opacity-80 sm:text-sm">
                        {count < 2 ? "Pick at least 2 shows"
                            : count > wheelLimit ? `${wheelLimit} of them are drawn at random`
                                : hint}
                    </span>
                </p>
                {children}
            </div>
        </div>
    );
}
