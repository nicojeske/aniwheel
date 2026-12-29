import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { ListError, type GetList } from '../src/anilist.ts';
import { CLOSE_REPLACED } from '../src/protocol.ts';
import { startServer, type ServerOptions } from '../src/server.ts';
import { anime, Client } from './helpers.ts';

const LISTS: Record<string, number[]> = { nico: [1, 2, 3, 4], lena: [2, 3, 4, 5], tom: [3, 4, 5], kim: [9] };
const getList: GetList = async (username, watchState) => {
    const ids = LISTS[username.toLowerCase()];
    if (!ids) throw new ListError(`AniList user "${username}" not found.`);
    return ids.map(id => anime(watchState === 'CURRENT' ? id + 100 : id));
};

const closers: (() => Promise<void>)[] = [];
after(() => Promise.all(closers.map(close => close())));

async function setup(options: Partial<ServerOptions> = {}) {
    const events: Record<string, unknown>[] = [];
    const server = await startServer({ port: 0, getList, log: event => events.push(event), ...options });
    closers.push(server.close);
    const host = await Client.open(server.port);
    host.send({ type: 'create', username: 'Nico', watchState: 'PLANNING' });
    const { code, memberId, token } = await host.until('joined');
    const join = async (username: string) => {
        const client = await Client.open(server.port);
        client.send({ type: 'join', code, username });
        await client.until('joined');
        await client.until('state', state => state.members.every(member => member.list !== 'loading'));
        return client;
    };
    return { server, events, host, code, hostId: memberId, hostToken: token, join };
}

const ids = (client: Client) => client.last('shows')!.shows.map(show => show.anime.id);

test('people join, share matches and picks, and see the same spin', async () => {
    const { host, join, server, code } = await setup();
    const lena = await join('Lena');
    assert.deepEqual(ids(lena).sort(), [2, 3, 4]);

    lena.send({ type: 'pick', ids: [2], picked: false });
    await host.until('state', state => !state.picked.includes(2));

    lena.send({ type: 'spin' });
    await sleep(50);
    assert.equal(host.last('spin'), undefined, 'only the host can spin');

    host.send({ type: 'spin' });
    const seen = await lena.until('spin');
    assert.deepEqual(seen.spin, (await host.until('spin')).spin);
    assert.deepEqual(seen.spin.animes.map(show => show.id).sort(), [3, 4]);
    assert.ok(seen.spin.startsAt > seen.now);

    host.send({ type: 'spin' });
    await sleep(50);
    assert.equal(host.last('spin')!.spin.id, 1, 'no second spin while the wheel turns');

    const late = await Client.open(server.port);
    late.send({ type: 'preview', code: code.toLowerCase() });
    assert.deepEqual((await late.until('preview')).usernames, ['Nico', 'Lena']);
    late.send({ type: 'join', code, username: 'Tom' });
    assert.equal((await late.until('spin')).spin.id, 1, 'late joiners get the running spin');
});

test('a third person moves partial matches off the wheel, but keeps manual choices', async () => {
    const { host, join } = await setup();
    const lena = await join('Lena');
    lena.send({ type: 'pick', ids: [3], picked: false });
    await host.until('state', state => !state.picked.includes(3));
    await join('Tom');
    await host.until('state', state => state.members.length === 3 && state.members.every(member => member.list === 'ready'));
    assert.deepEqual(ids(host).sort(), [2, 3, 4, 5]);
    assert.deepEqual(host.last('state')!.picked, [4]);
    host.send({ type: 'pick', ids: [5, 999], picked: true });
    await host.until('state', state => state.picked.length === 2 && state.picked.includes(5));
});

test('an unknown user does not block the others and can fix the name', async () => {
    const { host, join } = await setup();
    const typo = await join('Lenaa');
    const { members } = await host.until('state', state => state.members[1]?.list === 'error');
    assert.match(members[1].error!, /not found/);
    assert.equal(ids(host).length, 4);
    typo.send({ type: 'rename', username: 'Lena' });
    await host.until('state', state => state.members[1].list === 'ready');
    assert.deepEqual(ids(host).sort(), [2, 3, 4]);
});

test('only the host changes the watch status, which reloads all lists', async () => {
    const { host, join } = await setup();
    const lena = await join('Lena');
    lena.send({ type: 'watchState', watchState: 'CURRENT' });
    host.send({ type: 'pick', ids: [2], picked: false });
    await lena.until('state', state => !state.picked.includes(2));
    assert.equal(lena.last('state')!.watchState, 'PLANNING');
    host.send({ type: 'watchState', watchState: 'CURRENT' });
    await lena.until('state', state => state.watchState === 'CURRENT' && state.picked.length === 3);
    assert.deepEqual(ids(lena).sort(), [102, 103, 104]);
});

test('an answer for an old name or status is dropped', async () => {
    const waiting: (() => void)[] = [];
    const slow: GetList = (username, watchState) => new Promise(resolve =>
        waiting.push(() => resolve(getList(username, watchState))));
    const { host } = await setup({ getList: slow });
    host.send({ type: 'rename', username: 'Kim' });
    await host.until('state', state => state.members[0].username === 'Kim');
    waiting[1]();
    await host.until('state', state => state.members[0].list === 'ready');
    waiting[0]();
    await sleep(30);
    assert.deepEqual(ids(host), [9]);
});

test('a reload keeps place and host, a second tab replaces the first', async () => {
    const { server, host, code, hostId, hostToken, join } = await setup();
    const lena = await join('Lena');
    host.socket.close();
    await lena.until('state', state => !state.members[0].connected);

    const again = await Client.open(server.port);
    again.send({ type: 'resume', code, token: hostToken });
    assert.equal((await again.until('joined')).memberId, hostId);
    assert.equal((await again.until('state')).hostId, hostId);
    assert.equal(ids(again).length, 3);

    const secondTab = await Client.open(server.port);
    secondTab.send({ type: 'resume', code, token: hostToken });
    const [closeCode] = await once(again.socket, 'close');
    assert.equal(closeCode, CLOSE_REPLACED);
    await secondTab.until('state', state => state.members[0].connected && state.members.length === 2);
});

test('a host who stays away hands over and is removed later', async () => {
    const { server, host, code, hostId, hostToken, join } = await setup({ hostGraceMs: 40, memberGraceMs: 120 });
    const lena = await join('Lena');
    host.socket.close();
    const handedOver = await lena.until('state', state => state.hostId !== hostId);
    assert.equal(handedOver.members.length, 2);
    await lena.until('state', state => state.members.length === 1);
    assert.equal(ids(lena).length, 4, 'matches follow the people who are left');

    const back = await Client.open(server.port);
    back.send({ type: 'resume', code, token: hostToken });
    assert.equal((await back.until('error')).code, 'session-expired');
    back.send({ type: 'join', code, username: 'Nico' });
    await back.until('joined');
});

test('leaving takes effect at once', async () => {
    const { host, join } = await setup();
    const lena = await join('Lena');
    host.send({ type: 'leave' });
    await lena.until('state', state => state.members.length === 1 && state.hostId === state.members[0].id);
});

test('empty rooms end and are logged without names', async () => {
    const { server, host, code, events } = await setup({ emptyRoomMs: 10, sweepMs: 20 });
    host.send({ type: 'leave' });
    await sleep(80);
    const late = await Client.open(server.port);
    late.send({ type: 'join', code, username: 'Lena' });
    assert.equal((await late.until('error')).code, 'room-not-found');
    assert.deepEqual(events, [{ event: 'room_ended', reason: 'empty', peakMembers: 1, spins: 0, minutes: 0 }]);
});

test('limits: full rooms, too many rooms, bad messages, too many lookups', async () => {
    const { server, host, code } = await setup({ maxMembers: 1, maxRooms: 1 });
    const other = await Client.open(server.port);
    other.send({ type: 'join', code, username: 'Lena' });
    await other.until('error', error => error.code === 'room-full');
    other.send({ type: 'create', username: 'Lena', watchState: 'PLANNING' });
    await other.until('error', error => error.code === 'server-full');
    other.socket.send('hello');
    await other.until('error', error => error.code === 'bad-request');
    for (let i = 0; i < 6; i++) host.send({ type: 'rename', username: 'Lena' });
    await host.until('error', error => error.code === 'rate-limited');
});

test('health check answers', async () => {
    const { server } = await setup();
    assert.equal((await fetch(`http://localhost:${server.port}/healthz`)).status, 200);
});
