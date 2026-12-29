import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAniList } from '../src/anilist.ts';
import { matchLists } from '../src/matching.ts';
import { parseMessage } from '../src/messages.ts';
import { winningIndex } from '../src/protocol.ts';
import { drawSpin, rotationFor } from '../src/spin.ts';
import { anime } from './helpers.ts';

const list = (username: string, ...ids: number[]) => ({ username, animes: ids.map(id => anime(id)) });
const matches = (...lists: ReturnType<typeof list>[]) =>
    matchLists(lists).map(show => [show.anime.id, show.owners.length]);

test('two people only see what both have', () => {
    assert.deepEqual(matches(list('a', 1, 2, 3), list('b', 2, 3, 4)), [[2, 2], [3, 2]]);
});

test('bigger groups also see what at least half of them have, full matches first', () => {
    assert.deepEqual(
        matches(list('a', 1, 2, 9), list('b', 1, 2), list('c', 1, 3), list('d', 1, 3, 2)),
        [[1, 4], [2, 3], [3, 2]]);
});

test('the same AniList user counts once', () => {
    assert.deepEqual(matches(list('Nico', 1, 2), list('nico', 1, 2)), [[1, 1], [2, 1]]);
});

test('every rotation lands on the segment it was made for', () => {
    for (let count = 2; count <= 25; count++) {
        for (let index = 0; index < count; index++) {
            for (const position of [0.1, 0.5, 0.9]) {
                assert.equal(winningIndex(rotationFor(index, count, position), count), index);
            }
        }
    }
});

test('a spin keeps to the wheel limit and every show can win', () => {
    const picked = Array.from({ length: 40 }, (_, id) => anime(id));
    assert.equal(drawSpin(picked, 25).animes.length, 25);

    const wins = new Map<number, number>();
    for (let i = 0; i < 4000; i++) {
        const { animes, rotation } = drawSpin(picked.slice(0, 4), 25);
        const id = animes[winningIndex(rotation, animes.length)].id;
        wins.set(id, (wins.get(id) ?? 0) + 1);
    }
    // 1000 expected each; 800 to 1200 is more than 7 standard deviations.
    for (let id = 0; id < 4; id++) assert.ok(wins.get(id)! > 800 && wins.get(id)! < 1200, `${id}: ${wins.get(id)}`);
});

test('bad messages are refused', () => {
    for (const raw of ['', '{', '[]', 'null', '{"type":"nope"}', '{"type":"join","code":"ABC"}',
        '{"type":"create","username":"  ","watchState":"PLANNING"}', '{"type":"create","username":"a","watchState":"X"}',
        '{"type":"pick","ids":["1"],"picked":true}', '{"type":"pick","ids":[1],"picked":1}']) {
        assert.equal(parseMessage(raw), null, raw);
    }
    assert.deepEqual(parseMessage('{"type":"join","code":" abc ","username":" nico "}'),
        { type: 'join', code: 'ABC', username: 'nico' });
});

const media = (id: number, status = 'FINISHED') => ({ media: { id, status, title: { english: null, romaji: `Show ${id}` } } });
const reply = (body: unknown, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const listReply = (...lists: unknown[][]) => reply({ data: { MediaListCollection: { lists: lists.map(entries => ({ entries })) } } });

test('AniList: merges custom lists, skips unreleased shows, caches answers', async () => {
    let calls = 0;
    const getList = createAniList({ fetch: async () => {
        calls++;
        return listReply([media(1), media(2)], [media(2), media(3, 'NOT_YET_RELEASED')]);
    } });
    const [first, second] = await Promise.all([getList('Nico', 'PLANNING'), getList('nico', 'PLANNING')]);
    assert.deepEqual(first.map(entry => [entry.id, entry.title]), [[1, 'Show 1'], [2, 'Show 2']]);
    assert.equal(second, first);
    assert.equal(calls, 1);
    await getList('nico', 'CURRENT');
    assert.equal(calls, 2);
});

test('AniList: waits as long as a 429 asks, then tries again', async () => {
    const waits: number[] = [];
    let calls = 0;
    const getList = createAniList({
        fetch: async () => ++calls === 1 ? reply({}, 429, { 'retry-after': '7' }) : listReply([media(1)]),
        sleep: async ms => { waits.push(ms); },
    });
    assert.equal((await getList('nico', 'PLANNING')).length, 1);
    assert.deepEqual(waits, [7000]);
});

test('AniList: explains failures and does not cache them', async () => {
    const answers = [
        () => reply({ errors: [{ message: 'User not found', status: 404 }], data: null }, 404),
        () => reply({ errors: [{ message: 'Private User', status: 404 }], data: null }, 404),
        () => { throw new TypeError('network'); },
        () => listReply([media(1)]),
    ];
    const getList = createAniList({ fetch: async () => answers.shift()!() });
    await assert.rejects(getList('nico', 'PLANNING'), /"nico" not found/);
    await assert.rejects(getList('nico', 'PLANNING'), /private/);
    await assert.rejects(getList('nico', 'PLANNING'), /did not answer/);
    assert.equal((await getList('nico', 'PLANNING')).length, 1);
});
