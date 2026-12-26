import { createAniList } from './anilist.ts';
import { startServer } from './server.ts';

const log = (event: Record<string, unknown>) => console.log(JSON.stringify({ time: new Date().toISOString(), ...event }));

const server = await startServer({
    port: Number(process.env.PORT) || 3001,
    wheelLimit: Number(process.env.WHEEL_LIMIT) || 25,
    getList: createAniList(),
    log,
});
log({ event: 'listening', port: server.port });

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => void server.close().then(() => process.exit(0)));
}
