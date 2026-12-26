import React, {useState} from "react";
import {MAX_USERNAME_LENGTH, RoomMember} from "@/room-server/src/protocol";

interface MemberListProps {
    members: RoomMember[];
    hostId: string;
    ownId: string;
    onRename: (username: string) => void;
}

export default function MemberList({members, hostId, ownId, onRename}: MemberListProps) {
    return (
        <section>
            <h2 className="font-medium mb-3">In the room</h2>
            <ul className="flex flex-col gap-3">
                {members.map(member => (
                    <li key={member.id} className={member.connected ? '' : 'opacity-50'}>
                        <div className="flex items-center gap-2">
                            <span
                                aria-hidden
                                className={`w-2 h-2 rounded-full flex-shrink-0 ${member.connected ? 'bg-green-500' : 'bg-gray-500'}`}
                            />
                            <span className="truncate">{member.username}</span>
                            <span className="text-xs text-gray-400 flex-shrink-0">
                                {[
                                    member.id === ownId && 'you',
                                    member.id === hostId && 'host',
                                    !member.connected && 'away',
                                    member.list === 'loading' && 'loading list...',
                                ].filter(Boolean).join(', ')}
                            </span>
                        </div>
                        {member.error && <p className="text-sm text-red-400 mt-1">{member.error}</p>}
                        {member.error && member.id === ownId && <RenameForm username={member.username} onRename={onRename}/>}
                    </li>
                ))}
            </ul>
        </section>
    );
}

const RenameForm = ({username, onRename}: { username: string, onRename: (username: string) => void }) => {
    const [value, setValue] = useState(username);
    return (
        <form
            className="flex gap-2 mt-2"
            onSubmit={e => {
                e.preventDefault();
                if (value.trim()) onRename(value);
            }}
        >
            <input
                value={value}
                onChange={e => setValue(e.target.value)}
                maxLength={MAX_USERNAME_LENGTH}
                aria-label="AniList username"
                className="p-2 min-w-0 flex-grow border border-gray-600 bg-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="submit" className="px-3 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">Try again</button>
        </form>
    );
};
