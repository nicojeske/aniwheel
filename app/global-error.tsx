"use client";

import {useEffect} from "react";
import * as Sentry from "@sentry/nextjs";
import "./globals.css";
import {fontVariables} from "@/app/fonts";

/** Replaces the whole page, including the layout, so it brings its own html and body. */
export default function GlobalError({error}: { error: Error & { digest?: string } }) {
    useEffect(() => {
        Sentry.captureException(error);
    }, [error]);

    const handleResetStorage = () => {
        localStorage.clear();
        window.location.reload();
    };

    return (
        <html lang="en">
        <body className={`${fontVariables} antialiased`}>
        <main className="flex min-h-dvh flex-col justify-center bg-field px-6 py-10 text-on-field">
            <div className="mx-auto w-full max-w-xl">
                <h1 className="text-balance font-display text-4xl leading-tight sm:text-5xl">Something went wrong</h1>
                <p className="mt-4 text-lg">
                    The error has been reported. Reloading the page often helps. If it does not, reset your local data.
                    That forgets the usernames and picks saved in this browser.
                </p>
                {error.digest && <p className="mt-3 text-sm">Error ID: {error.digest}</p>}
                <div className="mt-7 flex flex-wrap gap-3">
                    <button onClick={() => window.location.reload()} className="btn-accent">Reload</button>
                    <button onClick={handleResetStorage} className="btn-line">Reset local data and reload</button>
                </div>
                <p className="mt-7">
                    Need help? <a href="mailto:aniwheel@nicojeske.de" className="text-link font-bold">Contact support</a>
                </p>
            </div>
        </main>
        </body>
        </html>
    );
}
