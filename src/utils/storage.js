import { DRINK_PRESETS } from '../data/boardData.js';

export const SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'el_bebepoly_state_v1';
export const DELETED_BACKUP_KEY = 'bebepoly_last_deleted_v1';

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidPlayer(player) {
  if (!isPlainObject(player)) return false;
  if (typeof player.id !== 'string' || player.id.length === 0) return false;
  if (typeof player.nombre !== 'string') return false;
  if (!Number.isInteger(player.posicion) || player.posicion < 0 || player.posicion > 39) {
    return false;
  }
  if (!Array.isArray(player.propiedades)) return false;
  if (!isPlainObject(player.estadisticas)) return false;
  return true;
}

export function validateGameState(parsed) {
  if (!isPlainObject(parsed)) return null;
  if (!Array.isArray(parsed.players) || parsed.players.length < 2) return null;
  if (!parsed.players.every(isValidPlayer)) return null;

  if (
    !Number.isInteger(parsed.currentPlayerIndex) ||
    parsed.currentPlayerIndex < 0 ||
    parsed.currentPlayerIndex >= parsed.players.length
  ) {
    return null;
  }

  if (!isPlainObject(parsed.propertyStates)) return null;
  if (!Array.isArray(parsed.suerteDeck) || !Array.isArray(parsed.comunidadDeck)) return null;
  if (!Array.isArray(parsed.modalQueue) || !Array.isArray(parsed.logs)) return null;

  return {
    endMode: 'rondas',
    maxRounds: 10,
    currentRound: 1,
    suddenDeathTriggered: false,
    finishReason: null,
    abandonedPlayerId: null,
    ...parsed,
    schemaVersion: SCHEMA_VERSION,
    drinkPreset:
      parsed.drinkPreset && DRINK_PRESETS[parsed.drinkPreset] ? parsed.drinkPreset : 'clasico',
    diceMode: parsed.diceMode === 'digital' ? 'digital' : 'physical',
    lastDiceRoll: parsed.lastDiceRoll ?? null,
    pendingTrade: parsed.pendingTrade ?? null,
  };
}

export function saveGameState(state) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
  }
}

export function loadGameState() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateGameState(parsed);
  } catch (err) {
    console.warn('Error cargando partida guardada:', err);
    return null;
  }
}

export function clearGameState() {
  try {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function saveDeletedBackup(state) {
  try {
    if (!state) return;
    globalThis.localStorage?.setItem(DELETED_BACKUP_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('No se pudo guardar la copia de seguridad:', err);
  }
}

export function loadDeletedBackup() {
  try {
    const raw = globalThis.localStorage?.getItem(DELETED_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateGameState(parsed);
  } catch {
    return null;
  }
}

export function clearDeletedBackup() {
  try {
    globalThis.localStorage?.removeItem(DELETED_BACKUP_KEY);
  } catch {
    // ignore
  }
}
