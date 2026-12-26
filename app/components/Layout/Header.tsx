'use client';

import Link from "next/link";
import {useIsClient} from "usehooks-ts";
import configuration from "@/configuration";

export default function Header() {
    const isClient = useIsClient();

    return (
        <header className="gutter flex items-center justify-between gap-3 py-4">
            <Link href="/" className="flex items-center gap-2 font-display text-xl sm:text-2xl">
                <Logo/>
                Aniwheel
            </Link>
            <nav className="flex items-center gap-4 whitespace-nowrap text-sm font-bold sm:gap-6 sm:text-base">
                {isClient && configuration.enableRooms && <Link href="/r/new" className="py-2 hover:underline underline-offset-4">Rooms</Link>}
                <a
                    href="https://ko-fi.com/nicojeske"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 hover:underline underline-offset-4"
                >
                    Support me
                </a>
            </nav>
        </header>
    );
}

const Logo = () => (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <circle cx="16" cy="17" r="14" fill="currentColor"/>
        <path d="M16 17V6a11 11 0 0 1 9.5 16.5z" fill="#E2342A"/>
        <path d="M16 17l9.5 5.5a11 11 0 0 1-19 0z" fill="#FFF6E3"/>
        <path d="M16 17L6.5 22.5A11 11 0 0 1 16 6z" fill="#2478C8"/>
        <path d="M11.5 0h9L16 9z" fill="#E2342A" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
);
