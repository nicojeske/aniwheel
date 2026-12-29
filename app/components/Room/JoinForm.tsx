import React, {useState} from "react";
import {MediaListStatus} from "@/app/gql/graphql";
import Alert from "@/app/components/Layout/Alert";
import StatusSelect from "@/app/components/Setup/StatusSelect";
import {joinNames} from "@/app/utils/animeUtils";
import {MAX_USERNAME_LENGTH, WatchState} from "@/room-server/src/protocol";

interface JoinFormProps {
    isNew: boolean;
    present: string[];
    online: boolean;
    error: string | null;
    onJoin: (username: string, watchState: WatchState) => void;
}

export default function JoinForm({isNew, present, online, error, onJoin}: JoinFormProps) {
    const [username, setUsername] = useState('');
    const [watchState, setWatchState] = useState(MediaListStatus.Planning);

    return (
        <>
            <h1 className="text-balance font-display text-4xl leading-[1.08] sm:text-6xl">
                {isNew ? 'Start a room' : 'Join the room'}
            </h1>
            <p className="mb-7 mt-4 max-w-md text-lg">
                {isNew
                    ? 'You get a link for your friends. Everyone adds their own list and sees the same wheel.'
                    : present.length > 0
                        ? `Already here: ${joinNames(present)}`
                        : 'Nobody is here right now.'}
            </p>
            <form
                className="flex max-w-md flex-col gap-4"
                onSubmit={event => {
                    event.preventDefault();
                    if (username.trim()) onJoin(username, watchState);
                }}
            >
                {error && <Alert>{error}</Alert>}
                <div>
                    <label htmlFor="username" className="mb-1.5 block font-bold">Your AniList username</label>
                    <input
                        id="username"
                        value={username}
                        onChange={event => setUsername(event.target.value)}
                        maxLength={MAX_USERNAME_LENGTH}
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        autoFocus
                        className="field-input"
                    />
                </div>
                {isNew && (
                    <div>
                        <label htmlFor="watch-status" className="mb-1.5 block font-bold">Which list</label>
                        <StatusSelect id="watch-status" value={watchState} onChange={setWatchState}/>
                    </div>
                )}
                <button type="submit" disabled={!online} className="btn-accent mt-1 py-3 text-lg">
                    {!online ? 'Connecting...' : isNew ? 'Start the room' : 'Join'}
                </button>
            </form>
        </>
    );
}
