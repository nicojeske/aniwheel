import {useRef, useState} from "react";
import {getCommonAnimesForUsers} from "@/app/services/commonAnimeFinder";
import {MediaListStatus} from "@/app/gql/graphql";
import {animesForUser} from "@/app/queries/anilistQueries";
import {useLazyQuery} from "@apollo/client";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import * as Sentry from "@sentry/react";

export const useAnimeData = () => {
    const [animes, setAnimes] = useState<AnimeEntryModel[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const latestRequest = useRef(0);
    const [fetchAnimeWithCache] = useLazyQuery(animesForUser);
    const [fetchAnimeNoCache] = useLazyQuery(animesForUser, {fetchPolicy: 'no-cache'});

    const fetchAnimes = async (
        fetchFunction: typeof fetchAnimeWithCache,
        userNames: string[],
        watchState: MediaListStatus
    ) => {
        const request = ++latestRequest.current;
        setLoading(true);
        try {
            const commonAnimesResult = await getCommonAnimesForUsers(userNames, watchState, fetchFunction);
            // Somebody has asked for another list in the meantime
            if (request !== latestRequest.current) return null;

            if (commonAnimesResult.failed) {
                const failure = commonAnimesResult.error;
                setError(failure.message);
                return null;
            }

            const commonAnimes = commonAnimesResult.data;

            setAnimes(commonAnimes);
            setError(null);
            return commonAnimes;
        } catch (error) {
            if (request !== latestRequest.current) return null;
            setError(`Failed to fetch animes. Please try again later.`);
            Sentry.captureException(error);
            return null;
        } finally {
            if (request === latestRequest.current) setLoading(false);
        }
    };

    return {
        animes,
        setAnimes,
        loading,
        error,
        fetchAnimes,
        fetchAnimeWithCache,
        fetchAnimeNoCache
    };
};