import {useCallback, useEffect, useRef, useState} from "react";
import configuration from "@/configuration";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {RoomMatch, RoomState, SharedSpin} from "@/app/models/Room";
import {ClientMessage, CLOSE_REPLACED, RoomAnime, ServerMessage, WatchState} from "@/room-server/src/protocol";

export type RoomPhase =
    /** Waiting for the server */
    | 'connecting'
    /** Asking for a username */
    | 'form'
    | 'joined'
    /** The room does not exist (any more) */
    | 'ended'
    /** The person left */
    | 'left'
    /** Opened in another tab, which took over */
    | 'replaced';

type Session = { token: string, username: string };

const RECONNECT_MS = [500, 1000, 2000, 4000, 8000];

const sessionKey = (code: string) => `aniwheel-room-${code}`;

function readSession(code: string): Session | null {
    try {
        return JSON.parse(sessionStorage.getItem(sessionKey(code)) ?? 'null');
    } catch {
        return null;
    }
}

function serverUrl(): string {
    if (configuration.roomsUrl) return configuration.roomsUrl;
    return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
}

// The server sends AniList's values as plain strings, which are the values of the generated enums
const toModel = (anime: RoomAnime) => anime as AnimeEntryModel;

/** Connects to a room. Without a code, joining creates a new room. */
export function useRoom(initialCode: string | null) {
    const [phase, setPhase] = useState<RoomPhase>('connecting');
    const [online, setOnline] = useState(false);
    const [code, setCode] = useState(initialCode);
    const [memberId, setMemberId] = useState('');
    const [present, setPresent] = useState<string[]>([]);
    const [state, setState] = useState<RoomState | null>(null);
    const [matches, setMatches] = useState<{ shows: RoomMatch[], total: number }>({shows: [], total: 0});
    const [spin, setSpin] = useState<SharedSpin | null>(null);
    const [error, setError] = useState<string | null>(null);

    const socketRef = useRef<WebSocket | null>(null);
    const codeRef = useRef(initialCode);
    const usernameRef = useRef('');

    const send = useCallback((message: ClientMessage) => {
        if (socketRef.current?.readyState === WebSocket.OPEN) {
            setError(null);
            socketRef.current.send(JSON.stringify(message));
        }
    }, []);

    useEffect(() => {
        let stopped = false;
        let attempts = 0;
        let retryTimer: ReturnType<typeof setTimeout>;
        // Server time minus browser time. The largest sample had the shortest way here, so it is the best one.
        let clockOffset = -Infinity;

        const updateClock = (now: number) => {
            clockOffset = Math.max(clockOffset, now - Date.now());
        };

        const handle = (message: ServerMessage) => {
            switch (message.type) {
                case 'preview':
                    setPresent(message.usernames);
                    setPhase('form');
                    break;
                case 'joined': {
                    const session: Session = {token: message.token, username: usernameRef.current};
                    sessionStorage.setItem(sessionKey(message.code), JSON.stringify(session));
                    codeRef.current = message.code;
                    setCode(message.code);
                    setMemberId(message.memberId);
                    setPhase('joined');
                    window.history.replaceState(null, '', `/r/${message.code}`);
                    break;
                }
                case 'state':
                    updateClock(message.now);
                    setState(message);
                    break;
                case 'shows':
                    setMatches({
                        shows: message.shows.map(show => ({anime: toModel(show.anime), owners: show.owners})),
                        total: message.total,
                    });
                    break;
                case 'spin':
                    updateClock(message.now);
                    setSpin({
                        ...message.spin,
                        animes: message.spin.animes.map(toModel),
                        startsAt: message.spin.startsAt - clockOffset,
                    });
                    break;
                case 'error':
                    if (message.code === 'room-not-found') {
                        if (codeRef.current) sessionStorage.removeItem(sessionKey(codeRef.current));
                        setPhase('ended');
                    } else if (message.code === 'session-expired' && codeRef.current) {
                        // Away for longer than the server keeps a place, so take a new one
                        sessionStorage.removeItem(sessionKey(codeRef.current));
                        if (usernameRef.current) send({type: 'join', code: codeRef.current, username: usernameRef.current});
                        else send({type: 'preview', code: codeRef.current});
                    } else {
                        setError(message.message);
                    }
                    break;
            }
        };

        const connect = () => {
            const socket = new WebSocket(serverUrl());
            socketRef.current = socket;

            socket.onopen = () => {
                attempts = 0;
                clockOffset = -Infinity;
                setOnline(true);
                const roomCode = codeRef.current;
                if (!roomCode) {
                    setPhase('form');
                    return;
                }
                const session = readSession(roomCode);
                if (session) {
                    usernameRef.current = session.username;
                    send({type: 'resume', code: roomCode, token: session.token});
                } else {
                    send({type: 'preview', code: roomCode});
                }
            };
            socket.onmessage = event => handle(JSON.parse(event.data));
            socket.onclose = event => {
                if (stopped) return;
                setOnline(false);
                if (event.code === CLOSE_REPLACED) {
                    setPhase('replaced');
                    return;
                }
                retryTimer = setTimeout(connect, RECONNECT_MS[Math.min(attempts++, RECONNECT_MS.length - 1)]);
            };
        };

        connect();
        return () => {
            stopped = true;
            clearTimeout(retryTimer);
            socketRef.current?.close();
        };
    }, [send]);

    const join = useCallback((username: string, watchState: WatchState) => {
        usernameRef.current = username.trim();
        if (codeRef.current) send({type: 'join', code: codeRef.current, username});
        else send({type: 'create', username, watchState});
    }, [send]);

    const rename = useCallback((username: string) => {
        usernameRef.current = username.trim();
        if (codeRef.current) {
            const session = readSession(codeRef.current);
            if (session) {
                sessionStorage.setItem(sessionKey(codeRef.current), JSON.stringify({...session, username: username.trim()}));
            }
        }
        send({type: 'rename', username});
    }, [send]);

    const leave = useCallback(() => {
        send({type: 'leave'});
        if (codeRef.current) sessionStorage.removeItem(sessionKey(codeRef.current));
        setPhase('left');
    }, [send]);

    return {phase, online, code, memberId, present, state, matches, spin, error, send, join, rename, leave};
}
