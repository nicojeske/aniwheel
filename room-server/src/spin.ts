import { randomInt } from 'node:crypto';
import type { RoomAnime } from './protocol.ts';

const FULL_TURNS = 10;

export function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/** Degrees that bring segment `index` under the arrow. `position` (0 to 1) is the spot within the segment. */
export function rotationFor(index: number, count: number, position: number): number {
    const underArrow = (index + position) * (360 / count);
    return FULL_TURNS * 360 + (((270 - underArrow) % 360) + 360) % 360;
}

export function drawSpin(picked: readonly RoomAnime[], wheelLimit: number): { animes: RoomAnime[]; rotation: number } {
    const animes = shuffle(picked).slice(0, wheelLimit);
    // Stay off the segment borders, so nobody has to argue about which side the arrow is on.
    const position = 0.1 + 0.8 * (randomInt(1_000_000) / 1_000_000);
    return { animes, rotation: rotationFor(randomInt(animes.length), animes.length, position) };
}
