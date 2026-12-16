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

export function saveRoomSession({ code, playerToken, playerId }) {
  try {
    if (!code || !playerToken || !playerId) return;
    const payload = {
      code: String(code).trim().toUpperCase(),
      playerToken: String(playerToken),
      playerId: String(playerId),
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
      typeof parsed.playerToken !== 'string' ||
      typeof parsed.playerId !== 'string' ||
      !parsed.code.trim() ||
      !parsed.playerToken ||
      !parsed.playerId
    ) {
      return null;
    }
    return {
      code: parsed.code.trim().toUpperCase(),
      playerToken: parsed.playerToken,
      playerId: parsed.playerId,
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

export function setRoomCodeInUrl(code) {
  try {
    if (typeof globalThis.window === 'undefined' || !globalThis.window.history) return;
    const url = new URL(globalThis.window.location.href);
    const normalized = code ? String(code).trim().toUpperCase() : '';
    if (normalized) {
      url.searchParams.set('room', normalized);
    } else {
      url.searchParams.delete('room');
      url.searchParams.delete('sala');
    }
    globalThis.window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore
  }
}
