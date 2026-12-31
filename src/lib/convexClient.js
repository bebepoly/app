import { ConvexReactClient } from 'convex/react';
import { makeFunctionReference } from 'convex/server';

export const ROOM_SESSION_STORAGE_KEY = 'bebepoly_room_session_v1';

const rawEnvUrl =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_CONVEX_URL : '';

export const CONVEX_URL = typeof rawEnvUrl === 'string' ? rawEnvUrl.trim() : '';
export const isConvexConfigured = Boolean(CONVEX_URL);

let singletonClient = null;

export function getConvexClient() {
  if (!isConvexConfigured) return null;
  if (!singletonClient) {
    singletonClient = new ConvexReactClient(CONVEX_URL);
  }
  return singletonClient;
}

export const roomsApi = {
  getRoom: makeFunctionReference('rooms:getRoom'),
  createRoom: makeFunctionReference('rooms:createRoom'),
  joinRoom: makeFunctionReference('rooms:joinRoom'),
  updateLobbyPlayer: makeFunctionReference('rooms:updateLobbyPlayer'),
  updateRoomConfig: makeFunctionReference('rooms:updateRoomConfig'),
  leaveRoom: makeFunctionReference('rooms:leaveRoom'),
  startGame: makeFunctionReference('rooms:startGame'),
  dispatchAction: makeFunctionReference('rooms:dispatchAction'),
  heartbeat: makeFunctionReference('rooms:heartbeat'),
  rematch: makeFunctionReference('rooms:rematch'),
};

export function saveRoomSession({ code, playerToken = null, playerId = null, role = 'player' }) {
  try {
    const normalizedCode = code ? String(code).trim().toUpperCase() : '';
    if (!normalizedCode) return;
    const normalizedRole = role === 'screen' ? 'screen' : 'player';
    if (normalizedRole === 'player' && (!playerToken || !playerId)) return;

    const payload = {
      code: normalizedCode,
      playerToken:
        normalizedRole === 'screen'
          ? playerToken
            ? String(playerToken)
            : null
          : String(playerToken),
      playerId:
        normalizedRole === 'screen' ? (playerId ? String(playerId) : null) : String(playerId),
      role: normalizedRole,
      savedAt: Date.now(),
    };
    globalThis.localStorage?.setItem(ROOM_SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('No se pudo guardar la sesión de sala:', err);
  }
}

export function loadRoomSession() {
  try {
    const raw = globalThis.localStorage?.getItem(ROOM_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.code !== 'string' ||
      !parsed.code.trim()
    ) {
      return null;
    }

    const role = parsed.role === 'screen' ? 'screen' : 'player';
    if (role === 'player') {
      if (
        typeof parsed.playerToken !== 'string' ||
        typeof parsed.playerId !== 'string' ||
        !parsed.playerToken ||
        !parsed.playerId
      ) {
        return null;
      }
      return {
        code: parsed.code.trim().toUpperCase(),
        playerToken: parsed.playerToken,
        playerId: parsed.playerId,
        role: 'player',
      };
    }

    return {
      code: parsed.code.trim().toUpperCase(),
      playerToken:
        typeof parsed.playerToken === 'string' && parsed.playerToken ? parsed.playerToken : null,
      playerId: typeof parsed.playerId === 'string' && parsed.playerId ? parsed.playerId : null,
      role: 'screen',
    };
  } catch {
    return null;
  }
}

export function clearRoomSession() {
  try {
    globalThis.localStorage?.removeItem(ROOM_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function isTruthyQueryFlag(params, key) {
  if (!params.has(key)) return false;
  const val = String(params.get(key) ?? '')
    .trim()
    .toLowerCase();
  return val === '' || val === '1' || val === 'true' || val === 'yes';
}

export function getScreenModeFromUrl() {
  try {
    if (typeof globalThis.window === 'undefined' || !globalThis.window.location) return false;
    const params = new URLSearchParams(globalThis.window.location.search);
    return (
      isTruthyQueryFlag(params, 'screen') ||
      isTruthyQueryFlag(params, 'tv') ||
      isTruthyQueryFlag(params, 'host')
    );
  } catch {
    return false;
  }
}

export function getRoomCodeFromUrl() {
  try {
    if (typeof globalThis.window === 'undefined' || !globalThis.window.location) return null;
    const params = new URLSearchParams(globalThis.window.location.search);
    const raw = params.get('room') || params.get('sala');
    if (!raw) return null;
    const normalized = raw.trim().toUpperCase();
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

export function setRoomCodeInUrl(code, { screen = false } = {}) {
  try {
    if (typeof globalThis.window === 'undefined' || !globalThis.window.history) return;
    const url = new URL(globalThis.window.location.href);
    const normalized = code ? String(code).trim().toUpperCase() : '';
    if (normalized) {
      url.searchParams.set('room', normalized);
      if (screen) {
        url.searchParams.set('screen', '1');
        url.searchParams.delete('tv');
        url.searchParams.delete('host');
      } else {
        url.searchParams.delete('screen');
        url.searchParams.delete('tv');
        url.searchParams.delete('host');
      }
    } else {
      url.searchParams.delete('room');
      url.searchParams.delete('sala');
      url.searchParams.delete('screen');
      url.searchParams.delete('tv');
      url.searchParams.delete('host');
    }
    globalThis.window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore
  }
}

export function buildScreenShareUrl(code, origin, pathname) {
  const normalized = code ? String(code).trim().toUpperCase() : '';
  const resolvedOrigin =
    origin ?? (typeof globalThis.window !== 'undefined' ? globalThis.window.location?.origin : '');
  const resolvedPathname =
    pathname ??
    (typeof globalThis.window !== 'undefined' ? globalThis.window.location?.pathname : '/');
  if (!normalized) {
    return `${resolvedOrigin}${resolvedPathname}`;
  }
  return `${resolvedOrigin}${resolvedPathname}?room=${encodeURIComponent(normalized)}&screen=1`;
}
