import AnimeEntryModel from "@/app/models/AnimeEntry";

const SEASONS: Record<string, string> = {WINTER: "Winter", SPRING: "Spring", SUMMER: "Summer", FALL: "Fall"};
const STATUSES: Record<string, string> = {
    FINISHED: "Finished",
    RELEASING: "Airing",
    NOT_YET_RELEASED: "Not released yet",
    CANCELLED: "Cancelled",
    HIATUS: "On hiatus",
};

export const seasonLabel = (season: string) => SEASONS[season] ?? season;
export const statusLabel = (status: string) => STATUSES[status] ?? status;

export const anilistUrl = (id: number) => `https://anilist.co/anime/${id}`;

/** For example "2014, 22 episodes, 82%". AniList leaves out what it does not know, which we store as 0. */
export function describeAnime(anime: AnimeEntryModel, short = false): string {
    const episodes = anime.episodeCount === 1 ? "1 episode" : `${anime.episodeCount} episodes`;
    return [
        anime.seasonYear > 0 && String(anime.seasonYear),
        anime.episodeCount > 0 && (short ? `${anime.episodeCount} ep` : episodes),
        anime.averageScore > 0 && `${anime.averageScore}%`,
    ].filter(Boolean).join(short ? " · " : ", ");
}

/** "Nico", "Nico and Lena", "Nico, Lena and Tom" */
export function joinNames(names: string[]): string {
    return names.length < 2 ? names.join() : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
