import AnimeEntryModel from "@/app/models/AnimeEntry";
import {RoomMember, WatchState} from "@/room-server/src/protocol";

export type SharedSpin = {
    id: number,
    /** In wheel order */
    animes: AnimeEntryModel[],
    rotation: number,
    /** In this browser's time, not the server's */
    startsAt: number,
}

export type RoomMatch = {
    anime: AnimeEntryModel,
    owners: string[],
}

export type RoomState = {
    hostId: string,
    watchState: WatchState,
    members: RoomMember[],
    picked: number[],
    wheelLimit: number,
}
