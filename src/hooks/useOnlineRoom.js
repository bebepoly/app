import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import {
  clearRoomSession,
  getRoomCodeFromUrl,
  loadRoomSession,
  roomsApi,
  saveRoomSession,
  setRoomCodeInUrl,
} from '../lib/convexClient';

const HEARTBEAT_INTERVAL_MS = 25000;

function extractErrorMessage(err) {
  const raw = typeof err?.message === 'string' ? err.message : '';
  if (!raw) return 'No se pudo completar la operación.';

  const uncaughtMatch = raw.match(/Uncaught Error:\s*(.+?)(?:\s+at\s+handler\b|\s+at\s+\w+|\n|$)/);
  if (uncaughtMatch && uncaughtMatch[1]) {
    return uncaughtMatch[1].trim();
  }

  const serverMatch = raw.match(/Server Error\s+(.+?)(?:\n|$)/);
  if (serverMatch && serverMatch[1]) {
    return serverMatch[1].trim();
  }

  return raw.replace(/^\[CONVEX[^\]]*\]\s*/g, '').trim() || 'No se pudo completar la operación.';
}

export function createOfflineRoomController(initialCode = null) {
  const resolvedCode = initialCode ?? getRoomCodeFromUrl();
  const unavailable = async () => ({
    ok: false,
    error: 'Las salas online requieren configurar Convex.',
  });

  return {
    configured: false,
    session: null,
    room: null,
    initialJoinCode: resolvedCode,
    busy: false,
    error: null,
    clearError: () => {},
    createRoom: unavailable,
    joinRoom: unavailable,
    updateLobbyPlayer: unavailable,
    updateRoomConfig: unavailable,
    leaveRoom: async () => ({ ok: true }),
    startGame: unavailable,
    dispatchAction: unavailable,
    rematch: unavailable,
    clearLocalRoomSession: () => {
      clearRoomSession();
      setRoomCodeInUrl(null);
    },
  };
}

export function useConvexRoomController() {
  const [session, setSession] = useState(() => loadRoomSession());
  const [urlRoomCode, setUrlRoomCode] = useState(() => getRoomCodeFromUrl());
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState(null);

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const createRoomMutation = useMutation(roomsApi.createRoom);
  const joinRoomMutation = useMutation(roomsApi.joinRoom);
  const updateLobbyPlayerMutation = useMutation(roomsApi.updateLobbyPlayer);
  const updateRoomConfigMutation = useMutation(roomsApi.updateRoomConfig);
  const leaveRoomMutation = useMutation(roomsApi.leaveRoom);
  const startGameMutation = useMutation(roomsApi.startGame);
  const dispatchActionMutation = useMutation(roomsApi.dispatchAction);
  const heartbeatMutation = useMutation(roomsApi.heartbeat);
  const rematchMutation = useMutation(roomsApi.rematch);

  const room = useQuery(
    roomsApi.getRoom,
    session ? { code: session.code, playerToken: session.playerToken } : 'skip'
  );

  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => {
    const handlePopState = () => {
      setUrlRoomCode(getRoomCodeFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const initialJoinCode =
    urlRoomCode && (!session || urlRoomCode !== session.code) ? urlRoomCode : null;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearLocalRoomSession = useCallback(() => {
    clearRoomSession();
    setRoomCodeInUrl(null);
    setUrlRoomCode(null);
    setSession(null);
    setError(null);
  }, []);

  const runBusy = useCallback(async (task) => {
    setPendingCount((c) => c + 1);
    setError(null);
    try {
      const result = await task();
      return { ok: true, ...(result && typeof result === 'object' ? result : {}) };
    } catch (err) {
      const message = extractErrorMessage(err);
      setError(message);
      return { ok: false, error: message };
    } finally {
      setPendingCount((c) => Math.max(0, c - 1));
    }
  }, []);

  const createRoom = useCallback(
    ({ nombre, colorFicha, config }) =>
      runBusy(async () => {
        const res = await createRoomMutation({ nombre, colorFicha, config });
        const nextSession = {
          code: res.code,
          playerToken: res.playerToken,
          playerId: res.playerId,
        };
        saveRoomSession(nextSession);
        setRoomCodeInUrl(res.code);
        setUrlRoomCode(res.code);
        setSession(nextSession);
        return res;
      }),
    [createRoomMutation, runBusy]
  );

  const joinRoom = useCallback(
    ({ code, nombre, colorFicha }) =>
      runBusy(async () => {
        const normalizedCode = String(code || '')
          .trim()
          .toUpperCase();
        const currentSession = sessionRef.current;
        const playerToken =
          currentSession && currentSession.code === normalizedCode
            ? currentSession.playerToken
            : undefined;

        const res = await joinRoomMutation({
          code: normalizedCode,
          nombre,
          colorFicha,
          ...(playerToken ? { playerToken } : {}),
        });
        const nextSession = {
          code: res.code,
          playerToken: res.playerToken,
          playerId: res.playerId,
        };
        saveRoomSession(nextSession);
        setRoomCodeInUrl(res.code);
        setUrlRoomCode(res.code);
        setSession(nextSession);
        return res;
      }),
    [joinRoomMutation, runBusy]
  );

  const updateLobbyPlayer = useCallback(
    ({ nombre, colorFicha }) => {
      const current = sessionRef.current;
      if (!current) {
        return Promise.resolve({ ok: false, error: 'No hay sesión de sala activa.' });
      }
      return runBusy(() =>
        updateLobbyPlayerMutation({
          code: current.code,
          playerToken: current.playerToken,
          ...(nombre !== undefined ? { nombre } : {}),
          ...(colorFicha !== undefined ? { colorFicha } : {}),
        })
      );
    },
    [runBusy, updateLobbyPlayerMutation]
  );

  const updateRoomConfig = useCallback(
    (config) => {
      const current = sessionRef.current;
      if (!current) {
        return Promise.resolve({ ok: false, error: 'No hay sesión de sala activa.' });
      }
      return runBusy(() =>
        updateRoomConfigMutation({
          code: current.code,
          playerToken: current.playerToken,
          config,
        })
      );
    },
    [runBusy, updateRoomConfigMutation]
  );

  const leaveRoom = useCallback(async () => {
    const current = sessionRef.current;
    const currentRoom = roomRef.current;

    setPendingCount((c) => c + 1);
    setError(null);
    try {
      if (current && currentRoom?.status === 'lobby') {
        await leaveRoomMutation({
          code: current.code,
          playerToken: current.playerToken,
        });
      }
      return { ok: true };
    } catch (err) {
      const message = extractErrorMessage(err);
      setError(message);
      return { ok: false, error: message };
    } finally {
      clearRoomSession();
      setRoomCodeInUrl(null);
      setUrlRoomCode(null);
      setSession(null);
      setPendingCount((c) => Math.max(0, c - 1));
    }
  }, [leaveRoomMutation]);

  const startGame = useCallback(() => {
    const current = sessionRef.current;
    if (!current) {
      return Promise.resolve({ ok: false, error: 'No hay sesión de sala activa.' });
    }
    return runBusy(() =>
      startGameMutation({
        code: current.code,
        playerToken: current.playerToken,
      })
    );
  }, [runBusy, startGameMutation]);

  const dispatchAction = useCallback(
    (action) => {
      const current = sessionRef.current;
      if (!current) {
        return Promise.resolve({ ok: false, error: 'No hay sesión de sala activa.' });
      }
      return runBusy(() =>
        dispatchActionMutation({
          code: current.code,
          playerToken: current.playerToken,
          action,
        })
      );
    },
    [dispatchActionMutation, runBusy]
  );

  const rematch = useCallback(() => {
    const current = sessionRef.current;
    if (!current) {
      return Promise.resolve({ ok: false, error: 'No hay sesión de sala activa.' });
    }
    return runBusy(() =>
      rematchMutation({
        code: current.code,
        playerToken: current.playerToken,
      })
    );
  }, [rematchMutation, runBusy]);

  const isLobbyStatus = room?.status === 'lobby';

  useEffect(() => {
    if (!session?.code || !session?.playerToken || !isLobbyStatus) return undefined;

    const sendHeartbeat = () => {
      heartbeatMutation({
        code: session.code,
        playerToken: session.playerToken,
      }).catch(() => {});
    };

    const intervalId = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [session?.code, session?.playerToken, isLobbyStatus, heartbeatMutation]);

  return {
    configured: true,
    session,
    room,
    initialJoinCode,
    busy: pendingCount > 0,
    error,
    clearError,
    createRoom,
    joinRoom,
    updateLobbyPlayer,
    updateRoomConfig,
    leaveRoom,
    startGame,
    dispatchAction,
    rematch,
    clearLocalRoomSession,
  };
}
