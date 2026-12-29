import React from "react";
import {ListBulletIcon, Squares2X2Icon} from "@heroicons/react/24/solid";

export default function ViewToggle({isCompact, onChange}: { isCompact: boolean, onChange: (isCompact: boolean) => void }) {
    return (
        <div role="group" aria-label="View" className="flex rounded-full bg-surface p-1">
            {[
                {compact: false, label: "Covers", Icon: Squares2X2Icon},
                {compact: true, label: "List", Icon: ListBulletIcon},
            ].map(({compact, label, Icon}) => (
                <button
                    key={label}
                    aria-label={label}
                    title={label}
                    aria-pressed={isCompact === compact}
                    onClick={() => onChange(compact)}
                    className={`flex h-9 w-9 sm:w-11 items-center justify-center rounded-full ${isCompact === compact ? 'bg-ink text-page' : ''}`}
                >
                    <Icon className="h-5 w-5"/>
                </button>
            ))}
        </div>
    );
}
