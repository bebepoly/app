import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import {
  clearRoomSession,
  getRoomCodeFromUrl,
  getScreenModeFromUrl,
  loadRoomSession,
  roomsApi,
  saveRoomSession,
  setRoomCodeInUrl,
} from '../lib/convexClient';

const HEARTBEAT_INTERVAL_MS = 25000;

export function resolveInitialRoomSession(loadedSession, urlCode, isScreenUrl) {
  if (isScreenUrl && urlCode) {
    if (
      loadedSession &&
      loadedSession.role === 'screen' &&
      loadedSession.code === urlCode
    ) {
      return loadedSession;
    }
    return {
      code: urlCode,
      playerToken: null,
      playerId: null,
      role: 'screen',
      ephemeral: true,
    };
  }
  return loadedSession;
}

export function resolveWatchScreenSession(normalizedCode, currentSession, storedSession) {
  const hasStoredPlayer = storedSession?.role === 'player';
  const preservedToken =
    currentSession &&
    currentSession.role === 'screen' &&
    currentSession.code === normalizedCode &&
    currentSession.playerToken
      ? currentSession.playerToken
      : storedSession &&
          storedSession.role === 'screen' &&
          storedSession.code === normalizedCode &&
          storedSession.playerToken
        ? storedSession.playerToken
        : null;

  if (hasStoredPlayer) {
    return {
      session: {
        code: normalizedCode,
        playerToken: null,
        playerId: null,
        role: 'screen',
        ephemeral: true,
      },
      shouldPersist: false,
    };
  }

  return {
    session: {
      code: normalizedCode,
      playerToken: preservedToken,
      playerId: null,
      role: 'screen',
    },
    shouldPersist: true,
  };
}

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
    initialScreenMode: getScreenModeFromUrl(),
    isScreenMode: false,
    isScreenHost: false,
    busy: false,
    error: null,
    clearError: () => {},
    createRoom: unavailable,
    createScreenRoom: unavailable,
    watchRoomAsScreen: unavailable,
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
  const [urlRoomCode, setUrlRoomCode] = useState(() => getRoomCodeFromUrl());
  const [urlScreenMode, setUrlScreenMode] = useState(() => getScreenModeFromUrl());
  const [session, setSession] = useState(() =>
    resolveInitialRoomSession(loadRoomSession(), getRoomCodeFromUrl(), getScreenModeFromUrl())
  );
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
    session
      ? session.playerToken
        ? { code: session.code, playerToken: session.playerToken }
        : { code: session.code }
      : 'skip'
  );

  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => {
    const handlePopState = () => {
      const nextCode = getRoomCodeFromUrl();
      const nextScreen = getScreenModeFromUrl();
      setUrlRoomCode(nextCode);
      setUrlScreenMode(nextScreen);
      if (nextScreen && nextCode) {
        const current = sessionRef.current;
        const alreadyScreenForCode =
          current?.role === 'screen' && current.code === nextCode;
        if (!alreadyScreenForCode) {
          setSession(resolveInitialRoomSession(loadRoomSession(), nextCode, true));
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const initialJoinCode =
    urlRoomCode && !urlScreenMode && (!session || urlRoomCode !== session.code)
      ? urlRoomCode
      : null;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearLocalRoomSession = useCallback(() => {
    if (!sessionRef.current?.ephemeral) {
      clearRoomSession();
    }
    setRoomCodeInUrl(null);
    setUrlRoomCode(null);
    setUrlScreenMode(false);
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
          role: 'player',
        };
        saveRoomSession(nextSession);
        setRoomCodeInUrl(res.code, { screen: false });
        setUrlRoomCode(res.code);
        setUrlScreenMode(false);
        setSession(nextSession);
        return res;
      }),
    [createRoomMutation, runBusy]
  );

  const createScreenRoom = useCallback(
    ({ config } = {}) =>
      runBusy(async () => {
        const res = await createRoomMutation({ asScreen: true, config });
        const nextSession = {
          code: res.code,
          playerToken: res.playerToken,
          playerId: null,
          role: 'screen',
        };
        saveRoomSession(nextSession);
        setRoomCodeInUrl(res.code, { screen: true });
        setUrlRoomCode(res.code);
        setUrlScreenMode(true);
        setSession(nextSession);
        return res;
      }),
    [createRoomMutation, runBusy]
  );

  const watchRoomAsScreen = useCallback((code) => {
    const normalizedCode = String(code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    if (normalizedCode.length !== 4) {
      const message = 'Introduce un código de sala válido de 4 caracteres.';
      setError(message);
      return { ok: false, error: message };
    }
    const { session: nextSession, shouldPersist } = resolveWatchScreenSession(
      normalizedCode,
      sessionRef.current,
      loadRoomSession()
    );
    if (shouldPersist) {
      saveRoomSession(nextSession);
    }
    setRoomCodeInUrl(normalizedCode, { screen: true });
    setUrlRoomCode(normalizedCode);
    setUrlScreenMode(true);
    setSession(nextSession);
    setError(null);
    return { ok: true, code: normalizedCode };
  }, []);

  const joinRoom = useCallback(
    ({ code, nombre, colorFicha }) =>
      runBusy(async () => {
        const normalizedCode = String(code || '')
          .trim()
          .toUpperCase();
        const currentSession = sessionRef.current;
        const playerToken =
          currentSession &&
          currentSession.role !== 'screen' &&
          currentSession.code === normalizedCode &&
          currentSession.playerToken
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
          role: 'player',
        };
        saveRoomSession(nextSession);
        setRoomCodeInUrl(res.code, { screen: false });
        setUrlRoomCode(res.code);
        setUrlScreenMode(false);
        setSession(nextSession);
        return res;
      }),
    [joinRoomMutation, runBusy]
  );

  const updateLobbyPlayer = useCallback(
    ({ nombre, colorFicha }) => {
      const current = sessionRef.current;
      if (!current?.playerToken) {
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
      if (!current?.playerToken) {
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
      if (current?.role === 'screen') {
        if (current.playerToken) {
          await leaveRoomMutation({
            code: current.code,
            playerToken: current.playerToken,
          });
        }
      } else if (current?.playerToken && currentRoom?.status === 'lobby') {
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
      if (!current?.ephemeral) {
        clearRoomSession();
      }
      setRoomCodeInUrl(null);
      setUrlRoomCode(null);
      setUrlScreenMode(false);
      setSession(null);
      setPendingCount((c) => Math.max(0, c - 1));
    }
  }, [leaveRoomMutation]);

  const startGame = useCallback(() => {
    const current = sessionRef.current;
    if (!current?.playerToken) {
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
      if (!current?.playerToken) {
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
    if (!current?.playerToken) {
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
  const shouldSendHeartbeat =
    session?.role !== 'screen' &&
    Boolean(session?.code) &&
    Boolean(session?.playerToken) &&
    isLobbyStatus;

  useEffect(() => {
    if (!shouldSendHeartbeat) return undefined;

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
  }, [shouldSendHeartbeat, session?.code, session?.playerToken, heartbeatMutation]);

  return {
    configured: true,
    session,
    room,
    initialJoinCode,
    initialScreenMode: urlScreenMode,
    isScreenMode: session?.role === 'screen',
    isScreenHost: Boolean(session?.role === 'screen' && room?.isScreenHost),
    busy: pendingCount > 0,
    error,
    clearError,
    createRoom,
    createScreenRoom,
    watchRoomAsScreen,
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
