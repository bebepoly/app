import { internalMutationGeneric, mutationGeneric, queryGeneric } from 'convex/server';
import { v } from 'convex/values';
import { DRINK_PRESETS, PLAYER_COLORS, ROUND_OPTIONS } from '../src/data/boardData.js';
import { applyGameAction } from '../src/utils/gameActions.js';
import { createNewGame } from '../src/utils/gameEngine.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_LOBBY_PLAYERS = 8;
const MAX_ONLINE_LOGS = 60;

const VALID_INTENSITIES = new Set(['suave', 'normal', 'hardcore']);
const VALID_END_MODES = new Set(['rondas', 'muerte_subita', 'infinita']);
const VALID_COLOR_HEXES = new Set(PLAYER_COLORS.map((c) => c.hex));

function normalizeCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase();
}

function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx];
  }
  return code;
}

function generateToken() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `tok_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random()
    .toString(36)
    .slice(2)}`;
}

function generatePlayerId(indexHint = 0) {
  return `p_${indexHint + 1}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizePlayerName(nombre) {
  return String(nombre || '')
    .trim()
    .slice(0, 24);
}

function hasDuplicateName(lobbyPlayers, candidateName, excludePlayerId = null) {
  const lower = candidateName.toLowerCase();
  return lobbyPlayers.some(
    (p) => p.id !== excludePlayerId && p.nombre.trim().toLowerCase() === lower
  );
}

function pickAvailableColor(lobbyPlayers, requestedColor, excludePlayerId = null) {
  const used = new Set(
    lobbyPlayers.filter((p) => p.id !== excludePlayerId).map((p) => p.colorFicha)
  );
  if (requestedColor && VALID_COLOR_HEXES.has(requestedColor) && !used.has(requestedColor)) {
    return requestedColor;
  }
  const firstFree = PLAYER_COLORS.find((c) => !used.has(c.hex));
  return firstFree ? firstFree.hex : PLAYER_COLORS[0].hex;
}

function normalizeConfig(rawConfig = {}) {
  const modoIntensidad = VALID_INTENSITIES.has(rawConfig?.modoIntensidad)
    ? rawConfig.modoIntensidad
    : 'normal';
  const endMode = VALID_END_MODES.has(rawConfig?.endMode) ? rawConfig.endMode : 'rondas';
  const parsedRounds = Number(rawConfig?.maxRounds);
  const maxRounds = ROUND_OPTIONS.includes(parsedRounds) ? parsedRounds : 10;
  const drinkPreset =
    rawConfig?.drinkPreset && DRINK_PRESETS[rawConfig.drinkPreset]
      ? rawConfig.drinkPreset
      : 'clasico';
  const diceMode = rawConfig?.diceMode === 'digital' ? 'digital' : 'physical';

  return {
    modoIntensidad,
    endMode,
    maxRounds,
    drinkPreset,
    diceMode,
  };
}

async function cleanupExpiredBatch(ctx, now, limit = 10) {
  const expired = await ctx.db
    .query('rooms')
    .withIndex('by_expiresAt', (q) => q.lt('expiresAt', now))
    .take(limit);

  for (const room of expired) {
    await ctx.db.delete(room._id);
  }
  return expired.length;
}

async function findRoomByCode(ctx, code) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  return ctx.db
    .query('rooms')
    .withIndex('by_code', (q) => q.eq('code', normalized))
    .unique();
}

function sanitizeLobbyPlayers(lobbyPlayers) {
  return (lobbyPlayers || []).map(({ token: _token, ...publicFields }) => publicFields);
}

function isRoomScreenHost(room, playerToken) {
  return Boolean(playerToken && room?.screenHostToken && room.screenHostToken === playerToken);
}

function isRoomHost(room, playerToken) {
  return Boolean(
    playerToken && (room?.hostToken === playerToken || isRoomScreenHost(room, playerToken))
  );
}

export const getRoom = queryGeneric({
  args: {
    code: v.string(),
    playerToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return null;

    const token = args.playerToken || null;
    const me = token ? room.lobbyPlayers.find((p) => p.token === token) || null : null;

    return {
      code: room.code,
      status: room.status,
      config: room.config,
      myPlayerId: me ? me.id : null,
      isHost: isRoomHost(room, token),
      isScreenHost: isRoomScreenHost(room, token),
      hasScreenHost: Boolean(room.screenHostToken),
      lobbyPlayers: sanitizeLobbyPlayers(room.lobbyPlayers),
      gameState: room.gameState ?? null,
      version: room.version,
      updatedAt: room.updatedAt,
    };
  },
});

export const createRoom = mutationGeneric({
  args: {
    nombre: v.optional(v.string()),
    colorFicha: v.optional(v.string()),
    config: v.optional(v.any()),
    asScreen: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await cleanupExpiredBatch(ctx, now, 10);

    const asScreen = args.asScreen === true;
    const nombre = asScreen ? '' : sanitizePlayerName(args.nombre);
    if (!asScreen && !nombre) {
      throw new Error('Debes indicar tu nombre para crear la sala.');
    }

    let code = '';
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const candidate = generateRoomCode();
      const existing = await findRoomByCode(ctx, candidate);
      if (!existing) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      throw new Error('No se pudo generar un código de sala libre. Inténtalo de nuevo.');
    }

    if (asScreen) {
      const screenToken = generateToken();
      const rawConfig = args.config && typeof args.config === 'object' ? args.config : {};
      const config = normalizeConfig({
        ...rawConfig,
        diceMode: rawConfig.diceMode ?? 'digital',
      });

      await ctx.db.insert('rooms', {
        code,
        status: 'lobby',
        hostToken: screenToken,
        screenHostToken: screenToken,
        config,
        lobbyPlayers: [],
        version: 1,
        createdAt: now,
        updatedAt: now,
        expiresAt: now + ROOM_TTL_MS,
      });

      return {
        code,
        playerToken: screenToken,
        playerId: null,
        role: 'screen',
      };
    }

    const hostToken = generateToken();
    const playerId = generatePlayerId(0);
    const colorFicha = pickAvailableColor([], args.colorFicha);
    const config = normalizeConfig(args.config);

    await ctx.db.insert('rooms', {
      code,
      status: 'lobby',
      hostToken,
      config,
      lobbyPlayers: [
        {
          id: playerId,
          token: hostToken,
          nombre,
          colorFicha,
          isHost: true,
          joinedAt: now,
          lastSeenAt: now,
        },
      ],
      version: 1,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return {
      code,
      playerToken: hostToken,
      playerId,
      role: 'player',
    };
  },
});

export const joinRoom = mutationGeneric({
  args: {
    code: v.string(),
    nombre: v.optional(v.string()),
    colorFicha: v.optional(v.string()),
    playerToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room || room.expiresAt <= now) {
      throw new Error('Sala no encontrada o expirada.');
    }

    if (args.playerToken) {
      const existingPlayer = room.lobbyPlayers.find((p) => p.token === args.playerToken);
      if (existingPlayer) {
        const updatedPlayers = room.lobbyPlayers.map((p) =>
          p.id === existingPlayer.id ? { ...p, lastSeenAt: now } : p
        );
        await ctx.db.patch(room._id, {
          lobbyPlayers: updatedPlayers,
          updatedAt: now,
          expiresAt: now + ROOM_TTL_MS,
        });
        return {
          code: room.code,
          playerToken: existingPlayer.token,
          playerId: existingPlayer.id,
          reconnected: true,
        };
      }
    }

    if (room.status !== 'lobby') {
      throw new Error('La partida ya ha empezado y no admite nuevos jugadores.');
    }
    if (room.lobbyPlayers.length >= MAX_LOBBY_PLAYERS) {
      throw new Error(`La sala está llena (máximo ${MAX_LOBBY_PLAYERS} jugadores).`);
    }

    const nombre = sanitizePlayerName(args.nombre);
    if (!nombre) {
      throw new Error('Debes indicar tu nombre para unirte a la sala.');
    }
    if (hasDuplicateName(room.lobbyPlayers, nombre)) {
      throw new Error('Ya existe otro jugador con ese nombre en la sala.');
    }

    const playerToken = generateToken();
    const playerId = generatePlayerId(room.lobbyPlayers.length);
    const colorFicha = pickAvailableColor(room.lobbyPlayers, args.colorFicha);
    const isFirstPlayerWithScreen =
      room.lobbyPlayers.length === 0 && Boolean(room.screenHostToken);

    const nextPlayers = [
      ...room.lobbyPlayers,
      {
        id: playerId,
        token: playerToken,
        nombre,
        colorFicha,
        isHost: isFirstPlayerWithScreen,
        joinedAt: now,
        lastSeenAt: now,
      },
    ];

    await ctx.db.patch(room._id, {
      hostToken: isFirstPlayerWithScreen ? playerToken : room.hostToken,
      lobbyPlayers: nextPlayers,
      version: room.version + 1,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return {
      code: room.code,
      playerToken,
      playerId,
      reconnected: false,
    };
  },
});

export const updateLobbyPlayer = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
    nombre: v.optional(v.string()),
    colorFicha: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room) {
      throw new Error('Sala no encontrada.');
    }
    if (room.status !== 'lobby') {
      throw new Error('Solo puedes editar tu ficha antes de empezar la partida.');
    }

    const player = room.lobbyPlayers.find((p) => p.token === args.playerToken);
    if (!player) {
      throw new Error('No perteneces a esta sala.');
    }

    let nextName = player.nombre;
    if (args.nombre !== undefined) {
      const sanitized = sanitizePlayerName(args.nombre);
      if (!sanitized) {
        throw new Error('El nombre no puede estar vacío.');
      }
      if (hasDuplicateName(room.lobbyPlayers, sanitized, player.id)) {
        throw new Error('Ese nombre ya está en uso en la sala.');
      }
      nextName = sanitized;
    }

    let nextColor = player.colorFicha;
    if (args.colorFicha !== undefined) {
      if (!VALID_COLOR_HEXES.has(args.colorFicha)) {
        throw new Error('Color de ficha inválido.');
      }
      const colorInUse = room.lobbyPlayers.some(
        (p) => p.id !== player.id && p.colorFicha === args.colorFicha
      );
      if (colorInUse) {
        throw new Error('Ese color ya está ocupado por otro jugador.');
      }
      nextColor = args.colorFicha;
    }

    const nextPlayers = room.lobbyPlayers.map((p) =>
      p.id === player.id
        ? { ...p, nombre: nextName, colorFicha: nextColor, lastSeenAt: now }
        : p
    );

    await ctx.db.patch(room._id, {
      lobbyPlayers: nextPlayers,
      version: room.version + 1,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { ok: true };
  },
});

export const updateRoomConfig = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
    config: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room) {
      throw new Error('Sala no encontrada.');
    }
    if (!isRoomHost(room, args.playerToken)) {
      throw new Error('Solo el anfitrión puede modificar las reglas de la sala.');
    }
    if (room.status !== 'lobby') {
      throw new Error('No puedes cambiar la configuración con la partida ya iniciada.');
    }

    const nextConfig = normalizeConfig({ ...room.config, ...(args.config || {}) });

    await ctx.db.patch(room._id, {
      config: nextConfig,
      version: room.version + 1,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { ok: true, config: nextConfig };
  },
});

export const leaveRoom = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room) {
      return { left: false, deleted: false };
    }

    if (isRoomScreenHost(room, args.playerToken)) {
      if (room.status === 'lobby' && room.lobbyPlayers.length === 0) {
        await ctx.db.delete(room._id);
        return { left: true, deleted: true };
      }

      const patch = {
        screenHostToken: undefined,
        version: room.version + 1,
        updatedAt: now,
        expiresAt: now + ROOM_TTL_MS,
      };

      if (room.hostToken === args.playerToken && room.lobbyPlayers.length > 0) {
        patch.hostToken = room.lobbyPlayers[0].token;
        patch.lobbyPlayers = room.lobbyPlayers.map((p, idx) => ({ ...p, isHost: idx === 0 }));
      }

      await ctx.db.patch(room._id, patch);
      return { left: true, deleted: false };
    }

    if (room.status !== 'lobby') {
      throw new Error('En partida debes usar "Abandonar partida".');
    }

    const exists = room.lobbyPlayers.some((p) => p.token === args.playerToken);
    if (!exists) {
      return { left: false, deleted: false };
    }

    const remaining = room.lobbyPlayers.filter((p) => p.token !== args.playerToken);
    if (remaining.length === 0) {
      if (room.screenHostToken) {
        await ctx.db.patch(room._id, {
          hostToken: room.screenHostToken,
          lobbyPlayers: [],
          version: room.version + 1,
          updatedAt: now,
          expiresAt: now + ROOM_TTL_MS,
        });
        return { left: true, deleted: false };
      }
      await ctx.db.delete(room._id);
      return { left: true, deleted: true };
    }

    let nextHostToken = room.hostToken;
    let nextPlayers = remaining;
    if (room.hostToken === args.playerToken) {
      nextHostToken = remaining[0].token;
      nextPlayers = remaining.map((p, idx) => ({ ...p, isHost: idx === 0 }));
    }

    await ctx.db.patch(room._id, {
      hostToken: nextHostToken,
      lobbyPlayers: nextPlayers,
      version: room.version + 1,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { left: true, deleted: false };
  },
});

export const startGame = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room) {
      throw new Error('Sala no encontrada.');
    }
    if (!isRoomHost(room, args.playerToken)) {
      throw new Error('Solo el anfitrión puede iniciar la partida.');
    }
    if (room.status !== 'lobby') {
      throw new Error('La partida ya ha comenzado.');
    }
    if (room.lobbyPlayers.length < 2) {
      throw new Error('Se necesitan al menos 2 jugadores para empezar.');
    }

    const playersConfig = room.lobbyPlayers.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      colorFicha: p.colorFicha,
    }));

    const gameState = createNewGame(
      playersConfig,
      room.config.modoIntensidad,
      { mode: room.config.endMode, maxRounds: room.config.maxRounds },
      room.config.drinkPreset,
      room.config.diceMode
    );

    await ctx.db.patch(room._id, {
      status: 'playing',
      gameState,
      version: room.version + 1,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { ok: true };
  },
});

export const dispatchAction = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
    action: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room) {
      throw new Error('Sala no encontrada.');
    }
    if (room.status !== 'playing' || !room.gameState) {
      throw new Error('La partida no está activa.');
    }

    const isScreenHost = isRoomScreenHost(room, args.playerToken);
    const isHost = isRoomHost(room, args.playerToken);

    let actorPlayerId = null;
    if (isScreenHost && args.action?.type === 'FINISH_GAME') {
      actorPlayerId = null;
    } else {
      const player = room.lobbyPlayers.find((p) => p.token === args.playerToken);
      if (!player) {
        throw new Error('No tienes autorización en esta sala.');
      }
      actorPlayerId = player.id;
    }

    let resolvedAction = args.action;

    if (args.action?.type === 'ROLL_DIGITAL_DICE') {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      resolvedAction = { type: 'ROLL_DIGITAL_DICE', d1, d2 };
    }

    const result = applyGameAction(room.gameState, resolvedAction, actorPlayerId, { isHost, now });
    if (!result.ok) {
      throw new Error(result.error || 'Acción no permitida.');
    }

    const nextStatus = result.state.phase === 'finished' ? 'finished' : 'playing';
    const nextVersion = room.version + 1;
    const compactedState =
      Array.isArray(result.state.logs) && result.state.logs.length > MAX_ONLINE_LOGS
        ? { ...result.state, logs: result.state.logs.slice(0, MAX_ONLINE_LOGS) }
        : result.state;

    await ctx.db.patch(room._id, {
      status: nextStatus,
      gameState: compactedState,
      version: nextVersion,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { ok: true, version: nextVersion, status: nextStatus };
  },
});

export const heartbeat = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room || room.status !== 'lobby') {
      return { ok: false };
    }

    const exists = room.lobbyPlayers.some((p) => p.token === args.playerToken);
    if (!exists) {
      return { ok: false };
    }

    const nextPlayers = room.lobbyPlayers.map((p) =>
      p.token === args.playerToken ? { ...p, lastSeenAt: now } : p
    );

    await ctx.db.patch(room._id, {
      lobbyPlayers: nextPlayers,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { ok: true };
  },
});

export const rematch = mutationGeneric({
  args: {
    code: v.string(),
    playerToken: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const room = await findRoomByCode(ctx, args.code);
    if (!room) {
      throw new Error('Sala no encontrada.');
    }
    if (!isRoomHost(room, args.playerToken)) {
      throw new Error('Solo el anfitrión puede reiniciar la sala para revancha.');
    }
    if (room.status !== 'finished') {
      throw new Error('La partida aún no ha terminado.');
    }

    await ctx.db.patch(room._id, {
      status: 'lobby',
      gameState: undefined,
      version: room.version + 1,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    });

    return { ok: true };
  },
});

export const cleanupExpiredRooms = internalMutationGeneric({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    let totalDeleted = 0;
    for (let batch = 0; batch < 10; batch += 1) {
      const deleted = await cleanupExpiredBatch(ctx, now, 50);
      totalDeleted += deleted;
      if (deleted < 50) break;
    }
    return { deleted: totalDeleted };
  },
});
