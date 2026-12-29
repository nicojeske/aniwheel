import {MediaListStatus} from "@/app/gql/graphql";

export function convertMediaStatusToString(mediaStatus: MediaListStatus): string {
    switch (mediaStatus) {
        case MediaListStatus.Completed:
            return 'Completed';
        case MediaListStatus.Current:
            return 'Currently Watching';
        case MediaListStatus.Dropped:
            return 'Dropped';
        case MediaListStatus.Planning:
            return 'Plan to Watch';
        case MediaListStatus.Paused:
            return 'Paused';
        case MediaListStatus.Repeating:
            return 'Repeating';
    }
}
