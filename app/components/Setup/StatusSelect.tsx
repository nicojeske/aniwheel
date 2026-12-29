import React from "react";
import {ChevronDownIcon} from "@heroicons/react/24/solid";
import {MediaListStatus} from "@/app/gql/graphql";
import {convertMediaStatusToString} from "@/app/mapper/WatchStatusMapper";

// Most useful first
const STATUSES = [
    MediaListStatus.Planning,
    MediaListStatus.Current,
    MediaListStatus.Paused,
    MediaListStatus.Dropped,
    MediaListStatus.Completed,
    MediaListStatus.Repeating,
];

export default function StatusSelect({id, value, onChange}: {
    id: string,
    value: MediaListStatus,
    onChange: (status: MediaListStatus) => void,
}) {
    return (
        <div className="relative">
            <select
                id={id}
                value={value}
                onChange={event => onChange(event.target.value as MediaListStatus)}
                className="field-input cursor-pointer appearance-none pr-11 font-medium"
            >
                {STATUSES.map(status => <option key={status} value={status}>{convertMediaStatusToString(status)}</option>)}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-on-field"/>
        </div>
    );
}
