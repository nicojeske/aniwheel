import React, {useState} from "react";
import Alert from "@/app/components/Layout/Alert";
import {MAX_USERNAME_LENGTH, RoomMember} from "@/room-server/src/protocol";

interface MemberListProps {
    members: RoomMember[];
    hostId: string;
    ownId: string;
    onRename: (username: string) => void;
}

export default function MemberList({members, hostId, ownId, onRename}: MemberListProps) {
    const own = members.find(member => member.id === ownId);

    return (
        <section aria-label="In the room" className="flex flex-col gap-3">
            <ul className="flex flex-wrap gap-2">
                {members.map(member => {
                    const notes = [
                        member.id === ownId && 'you',
                        member.id === hostId && 'host',
                        !member.connected && 'away',
                        member.list === 'loading' && 'loading list...',
                        member.error && member.id !== ownId && 'no list',
                    ].filter(Boolean).join(', ');
                    return (
                        <li
                            key={member.id}
                            className={`flex min-h-[40px] max-w-full items-center gap-2 rounded-full border-2 border-on-field px-4 ${
                                member.connected ? 'bg-field-input' : 'border-dashed'
                            }`}
                        >
                            <span className="truncate font-bold">{member.username}</span>
                            {notes && <span className="shrink-0 text-sm">{notes}</span>}
                        </li>
                    );
                })}
            </ul>
            {own?.error && (
                <div className="flex max-w-md flex-col gap-3">
                    <Alert>{own.error}</Alert>
                    <RenameForm key={own.username} username={own.username} onRename={onRename}/>
                </div>
            )}
        </section>
    );
}

const RenameForm = ({username, onRename}: { username: string, onRename: (username: string) => void }) => {
    const [value, setValue] = useState(username);
    return (
        <form
            className="flex gap-2"
            onSubmit={event => {
                event.preventDefault();
                if (value.trim()) onRename(value);
            }}
        >
            <input
                value={value}
                onChange={event => setValue(event.target.value)}
                maxLength={MAX_USERNAME_LENGTH}
                aria-label="AniList username"
                autoCapitalize="none"
                spellCheck={false}
                className="field-input"
            />
            <button type="submit" className="btn-accent shrink-0">Try again</button>
        </form>
    );
};
