import React, {useState} from "react";
import {MediaListStatus} from "@/app/gql/graphql";
import MediaListStatusSelector from "@/app/components/Configuration/MediaListStatusSelector";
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
        <form
            className="w-full max-w-md mx-auto flex flex-col gap-5 py-10"
            onSubmit={e => {
                e.preventDefault();
                if (username.trim()) onJoin(username, watchState);
            }}
        >
            <h1 className="text-3xl font-bold">{isNew ? 'Start a room' : 'Join the room'}</h1>
            <p className="text-gray-400">
                {isNew
                    ? 'You get a link for your friends. Everyone adds their own list and sees the same wheel.'
                    : present.length > 0
                        ? `Already here: ${present.join(', ')}`
                        : 'Nobody is here right now.'}
            </p>
            <div className="flex flex-col gap-2">
                <label htmlFor="username" className="font-medium">Your AniList username</label>
                <input
                    id="username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    maxLength={MAX_USERNAME_LENGTH}
                    autoComplete="off"
                    autoFocus
                    className="p-3 border border-gray-600 bg-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>
            {isNew && <MediaListStatusSelector selectedWatchState={watchState} setSelectedWatchState={setWatchState}/>}
            {error && <p role="alert" className="text-red-400">{error}</p>}
            <button
                type="submit"
                disabled={!online || !username.trim()}
                className="rounded-lg px-4 py-3 font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
                {!online ? 'Connecting...' : isNew ? 'Start the room' : 'Join'}
            </button>
        </form>
    );
}
