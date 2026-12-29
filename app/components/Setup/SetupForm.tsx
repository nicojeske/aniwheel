import React from "react";
import {PlusIcon, XMarkIcon} from "@heroicons/react/24/solid";
import {MediaListStatus} from "@/app/gql/graphql";
import StatusSelect from "./StatusSelect";

const MAX_USERNAMES = 5;

interface SetupFormProps {
    usernames: string[];
    watchState: MediaListStatus;
    loading: boolean;
    onSetUsernames: (usernames: string[]) => void;
    onSetWatchState: (state: MediaListStatus) => void;
    onSubmit: () => void;
}

/** Whose lists to load, and which part of them. */
export default function SetupForm({usernames, watchState, loading, onSetUsernames, onSetWatchState, onSubmit}: SetupFormProps) {
    const people = usernames.filter(name => name.trim()).length;

    return (
        <form
            className="flex flex-col gap-4"
            onSubmit={event => {
                event.preventDefault();
                if (people > 0) onSubmit();
            }}
        >
            <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 font-bold">{usernames.length > 1 ? "AniList usernames" : "Your AniList username"}</legend>
                {usernames.map((username, index) => (
                    <div key={index} className="flex items-center gap-1">
                        <input
                            type="text"
                            value={username}
                            onChange={event => onSetUsernames(usernames.map((name, i) => i === index ? event.target.value : name))}
                            aria-label={index === 0 ? "AniList username" : `AniList username ${index + 1}`}
                            required={index === 0 && people === 0}
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            className="field-input"
                        />
                        {usernames.length > 1 && (
                            <button
                                type="button"
                                onClick={() => onSetUsernames(usernames.filter((_, i) => i !== index))}
                                aria-label={username ? `Remove ${username}` : "Remove this person"}
                                className="flex h-12 w-11 shrink-0 items-center justify-center"
                            >
                                <XMarkIcon className="h-5 w-5"/>
                            </button>
                        )}
                    </div>
                ))}
                {usernames.length < MAX_USERNAMES && (
                    <button
                        type="button"
                        onClick={() => onSetUsernames([...usernames, ''])}
                        className="flex min-h-[44px] items-center gap-2 self-start font-bold underline-offset-4 hover:underline"
                    >
                        <PlusIcon className="h-5 w-5"/>
                        Add a friend
                    </button>
                )}
            </fieldset>
            <div>
                <label htmlFor="watch-status" className="mb-1.5 block font-bold">Which list</label>
                <StatusSelect id="watch-status" value={watchState} onChange={onSetWatchState}/>
            </div>
            <button type="submit" disabled={loading} className="btn-accent mt-1 py-3 text-lg">
                {loading ? "Loading..." : people > 1 ? "Find shows in common" : "Show my list"}
            </button>
        </form>
    );
}
