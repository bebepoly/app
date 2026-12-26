import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOARD_TILES, PLAYER_COLORS } from '../../data/boardData.js';
import {
  buildScreenShareUrl,
  loadRoomSession,
  ROOM_SESSION_STORAGE_KEY,
  saveRoomSession,
} from '../../lib/convexClient.js';
import {
  resolveInitialRoomSession,
  resolveWatchScreenSession,
} from '../../hooks/useOnlineRoom.js';
import { createNewGame } from '../gameEngine.js';
import {
  classifyLogEvent,
  getPlayerBoardSummary,
  getScreenSpotlight,
  getShortTileLabel,
} from '../screenEvents.js';

function makePlayers(count = 3) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p_${idx + 1}`,
    nombre: `Jugador ${idx + 1}`,
    colorFicha: PLAYER_COLORS[idx].hex,
  }));
}

function createLocalStorageMock() {
  const store = new Map();
  return {
    getItem: vi.fn((key) => (store.has(key) ? store.get(key) : null)),
    setItem: vi.fn((key, value) => {
      store.set(key, String(value));
    }),
    removeItem: vi.fn((key) => {
      store.delete(key);
    }),
    clear: vi.fn(() => {
      store.clear();
    }),
    _store: store,
  };
}

describe('screenEvents helpers', () => {
  describe('getShortTileLabel', () => {
    it('returns a non-empty short label for all 40 BOARD_TILES', () => {
      expect(BOARD_TILES).toHaveLength(40);
      for (const tile of BOARD_TILES) {
        const label = getShortTileLabel(tile);
        expect(typeof label).toBe('string');
        expect(label.trim().length).toBeGreaterThan(0);
        expect(label.length).toBeLessThanOrEqual(14);
      }
    });

    it('falls back to tile.name for generic objects and empty string for nullish values', () => {
      expect(getShortTileLabel({ id: 999, name: 'Casilla Especial' })).toBe('Casilla Especial');
      expect(getShortTileLabel({ id: 999 })).toBe('');
      expect(getShortTileLabel(null)).toBe('');
      expect(getShortTileLabel(undefined)).toBe('');
    });
  });

  describe('classifyLogEvent', () => {
    it('classifies every supported log category accurately', () => {
      expect(classifyLogEvent('Ana tiró los dados y sacó un 7').category).toBe('dice');
      expect(classifyLogEvent('Sacó una carta de Suerte').category).toBe('card');
      expect(classifyLogEvent('Luis paga alquiler a Ana').category).toBe('rent');
      expect(classifyLogEvent('Carlos compró Botellón').category).toBe('buy');
      expect(classifyLogEvent('Ana mejoró Terraza y puso un garito').category).toBe('upgrade');
      expect(classifyLogEvent('Luis fue a la cárcel').category).toBe('jail');
      expect(classifyLogEvent('Carlos paga impuesto a Hacienda').category).toBe('tax');
      expect(classifyLogEvent('Ana propuso un intercambio con Luis').category).toBe('trade');
      expect(classifyLogEvent('Carlos reparte 3 tragos').category).toBe('distribute');
      expect(classifyLogEvent('Ana superó el reto de previa').category).toBe('challenge');
      expect(classifyLogEvent('Evento informativo neutral de mesa').category).toBe('system');
      expect(classifyLogEvent('').category).toBe('system');
      expect(classifyLogEvent(null).category).toBe('system');
    });

    it('includes display style metadata on every classification', () => {
      const classified = classifyLogEvent('🎲 Dobles!');
      expect(classified).toMatchObject({
        category: 'dice',
        label: 'Tirada',
        tone: 'emerald',
      });
      expect(classified.borderClass).toBeTruthy();
      expect(classified.badgeClass).toBeTruthy();
    });
  });

  describe('getPlayerBoardSummary', () => {
    it('returns empty array for missing or empty player lists', () => {
      expect(getPlayerBoardSummary(null)).toEqual([]);
      expect(getPlayerBoardSummary({ players: [] })).toEqual([]);
    });

    it('preserves turn order, marks current turn, computes ranks, upgrades, badges and retosCompletados', () => {
      const base = createNewGame(makePlayers(3));
      const [p1, p2, p3] = base.players;

      const state = {
        ...base,
        currentPlayerIndex: 1,
        abandonedPlayerId: p3.id,
        propertyStates: {
          1: { ownerId: p2.id, level: 1 }, // garito
          3: { ownerId: p2.id, level: 1 }, // garito
          6: { ownerId: p2.id, level: 2 }, // discoteca
          8: { ownerId: p1.id, level: 0 },
        },
        players: [
          {
            ...p1,
            posicion: 10,
            propiedades: [8],
            enCarcel: true,
            turnosEnCarcel: 2,
            uberRondas: 1,
            estadisticas: {
              ...p1.estadisticas,
              tragos: 2,
              chupitos: 1,
              retosCompletados: 3,
            },
          },
          {
            ...p2,
            posicion: 6,
            propiedades: [1, 3, 6],
            estadisticas: {
              ...p2.estadisticas,
              tragos: 1,
              // retosCompletados omitted to verify default 0
            },
          },
          {
            ...p3,
            posicion: 20,
            propiedades: [],
            estadisticas: {
              ...p3.estadisticas,
              tragos: 5,
            },
          },
        ],
      };

      const summaries = getPlayerBoardSummary(state);

      // Preserves turn/table order
      expect(summaries.map((s) => s.id)).toEqual([p1.id, p2.id, p3.id]);

      const s1 = summaries[0];
      const s2 = summaries[1];
      const s3 = summaries[2];

      expect(s1.isCurrentTurn).toBe(false);
      expect(s2.isCurrentTurn).toBe(true);
      expect(s3.isCurrentTurn).toBe(false);

      // Ranks by wealth (abandoned always last)
      expect(s2.rank).toBe(1);
      expect(s1.rank).toBe(2);
      expect(s3.rank).toBe(3);

      // Counts properties / garitos / discotecas
      expect(s2.propertiesCount).toBe(3);
      expect(s2.garitos).toBe(2);
      expect(s2.discotecas).toBe(1);
      expect(s1.propertiesCount).toBe(1);
      expect(s1.garitos).toBe(0);
      expect(s1.discotecas).toBe(0);

      // Alcohol points (tragos=2 + chupito=1 => > 0)
      expect(s1.alcoholPts).toBeGreaterThan(s2.alcoholPts);

      // Status badges
      expect(s1.enCarcel).toBe(true);
      expect(s1.turnosEnCarcel).toBe(2);
      expect(s1.uberRondas).toBe(1);
      expect(s1.abandoned).toBe(false);
      expect(s3.abandoned).toBe(true);

      // retosCompletados default 0 and explicit value
      expect(s1.retosCompletados).toBe(3);
      expect(s2.retosCompletados).toBe(0);
      expect(s3.retosCompletados).toBe(0);
    });
  });

  describe('getScreenSpotlight', () => {
    it('handles null gameState and idle fallback when nothing is active', () => {
      const empty = getScreenSpotlight(null);
      expect(empty.type).toBe('idle');
      expect(empty.key).toBe('empty');

      const state = createNewGame(makePlayers(2));
      const idle = getScreenSpotlight({
        ...state,
        modalQueue: [],
        pendingTrade: null,
        lastDiceRoll: null,
        logs: [{ text: 'Comienza la partida' }],
      });
      expect(idle.type).toBe('idle');
      expect(idle.title).toContain(state.players[0].nombre);
      expect(idle.detail).toBe('Comienza la partida');
    });

    it('enforces priority modalQueue[0] > pendingTrade > lastDiceRoll > idle', () => {
      const base = createNewGame(makePlayers(2));
      const [p1, p2] = base.players;
      const roll = { d1: 3, d2: 4, total: 7, esDobles: false, playerId: p1.id, rolledAt: 100 };
      const trade = {
        id: 't_1',
        fromPlayerId: p1.id,
        toPlayerId: p2.id,
        fromPropIds: [1],
        toPropIds: [3],
      };
      const modal = { id: 'm_1', kind: 'buy', tileId: 1, drink: { tragos: 2 } };

      expect(
        getScreenSpotlight({ ...base, modalQueue: [modal], pendingTrade: trade, lastDiceRoll: roll })
          .type
      ).toBe('buy');
      expect(
        getScreenSpotlight({ ...base, modalQueue: [], pendingTrade: trade, lastDiceRoll: roll }).type
      ).toBe('trade');
      expect(
        getScreenSpotlight({ ...base, modalQueue: [], pendingTrade: null, lastDiceRoll: roll }).type
      ).toBe('dice');
      expect(
        getScreenSpotlight({ ...base, modalQueue: [], pendingTrade: null, lastDiceRoll: null }).type
      ).toBe('idle');
    });

    it('formats all modal kinds: card (classic & PARTY_CHALLENGE), rent (classic & rentChallenge), buy, upgrade, tax, distribute, info', () => {
      const base = createNewGame(makePlayers(2));
      const [p1, p2] = base.players;

      const classicCard = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 'c_1',
            kind: 'card',
            deck: 'suerte',
            card: { id: 'S1', title: 'Suerte loca', text: 'Bebe 2 tragos', deck: 'suerte' },
          },
        ],
      });
      expect(classicCard).toMatchObject({
        type: 'card',
        badge: 'Suerte',
        accent: 'chance',
        title: 'Suerte loca',
        challenge: null,
      });

      const challengeCard = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 'c_2',
            kind: 'card',
            deck: 'comunidad',
            card: {
              id: 'PC1',
              effect: 'PARTY_CHALLENGE',
              title: 'Duelo de miradas',
              text: 'Quien parpadee bebe',
            },
          },
        ],
      });
      expect(challengeCard).toMatchObject({
        type: 'card',
        badge: 'Reto de previa',
        accent: 'brass',
        title: 'Duelo de miradas',
        challenge: { title: 'Duelo de miradas', text: 'Quien parpadee bebe' },
      });

      const classicRent = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 'r_1',
            kind: 'rent',
            tileId: 1,
            ownerId: p2.id,
            drink: { tragos: 3 },
            details: ['Nivel Base: 2 Tragos', 'Monopolio de color (nivel base): x2'],
          },
        ],
      });
      expect(classicRent).toMatchObject({
        type: 'rent',
        badge: 'Alquiler',
        accent: 'danger',
        subtitle: `${p1.nombre} → ${p2.nombre}`,
        detail: 'Nivel Base: 2 Tragos · Monopolio de color (nivel base): x2',
        challenge: null,
      });
      expect(classicRent.amountText).toBeTruthy();

      const rentWithChallenge = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 'r_2',
            kind: 'rent',
            tileId: 3,
            ownerId: p2.id,
            drink: { chupitos: 1 },
            rentChallenge: { title: 'Trabalenguas', text: 'Dilo sin fallar' },
          },
        ],
      });
      expect(rentWithChallenge.type).toBe('rent');
      expect(rentWithChallenge.challenge).toEqual({
        title: 'Trabalenguas',
        text: 'Dilo sin fallar',
      });

      const buy = getScreenSpotlight({
        ...base,
        modalQueue: [{ id: 'b_1', kind: 'buy', tileId: 6, drink: { tragos: 2 } }],
      });
      expect(buy).toMatchObject({ type: 'buy', badge: 'Propiedad libre', accent: 'emerald' });
      expect(buy.amountText).toBeTruthy();

      const upgrade = getScreenSpotlight({
        ...base,
        modalQueue: [{ id: 'u_1', kind: 'upgrade', tileId: 6, nextLevel: 1, drink: { tragos: 2 } }],
      });
      expect(upgrade).toMatchObject({ type: 'upgrade', accent: 'brass' });
      expect(upgrade.badge).toContain('Mejora');

      const tax = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 't_1',
            kind: 'tax',
            tileId: 4,
            title: 'Impuesto al Hielo',
            description: 'Toca aportar al bote',
            drink: { tragos: 2 },
            potAdd: 2,
          },
        ],
      });
      expect(tax).toMatchObject({
        type: 'tax',
        badge: 'Impuesto',
        accent: 'danger',
        title: 'Impuesto al Hielo',
        detail: '+2 tragos al bote del Parking',
      });

      const distribute = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 'd_1',
            kind: 'distribute',
            sourcePlayerId: p2.id,
            drinkType: 'chupito',
            amount: 2,
            clearsParkingPot: true,
            title: 'Bote del Parking',
          },
        ],
      });
      expect(distribute).toMatchObject({
        type: 'distribute',
        badge: 'Bote Parking',
        accent: 'emerald',
        actorName: p2.nombre,
      });
      expect(distribute.amountText).toBeTruthy();

      const info = getScreenSpotlight({
        ...base,
        modalQueue: [
          {
            id: 'i_1',
            kind: 'info',
            tileId: 10,
            accent: 'rose',
            title: 'Visita en el calabozo',
            message: 'Solo de paso',
            banner: 'Sin sanción',
          },
        ],
      });
      expect(info).toMatchObject({
        type: 'info',
        badge: 'Casilla #10',
        accent: 'danger',
        title: 'Visita en el calabozo',
        subtitle: 'Solo de paso',
        detail: 'Sin sanción',
      });
    });

    it('formats pendingTrade and digital/physical lastDiceRoll', () => {
      const base = createNewGame(makePlayers(2));
      const [p1, p2] = base.players;

      const trade = getScreenSpotlight({
        ...base,
        modalQueue: [],
        pendingTrade: {
          id: 'tr_1',
          fromPlayerId: p1.id,
          toPlayerId: p2.id,
          fromPropIds: [1],
          toPropIds: [3],
        },
      });
      expect(trade).toMatchObject({
        type: 'trade',
        badge: 'Intercambio',
        accent: 'brass',
        title: `${p1.nombre} ↔ ${p2.nombre}`,
      });
      expect(trade.subtitle).toContain(BOARD_TILES[1].name);
      expect(trade.detail).toContain(BOARD_TILES[3].name);

      const digitalRoll = getScreenSpotlight({
        ...base,
        modalQueue: [],
        pendingTrade: null,
        lastDiceRoll: { d1: 4, d2: 4, total: 8, esDobles: true, playerId: p1.id, rolledAt: 200 },
      });
      expect(digitalRoll).toMatchObject({
        type: 'dice',
        badge: '¡DOBLES!',
        accent: 'brass',
        dice: { d1: 4, d2: 4, total: 8, esDobles: true },
      });

      const physicalRoll = getScreenSpotlight({
        ...base,
        modalQueue: [],
        pendingTrade: null,
        lastDiceRoll: { d1: null, d2: null, total: 9, esDobles: false, playerId: p2.id, rolledAt: 201 },
      });
      expect(physicalRoll).toMatchObject({
        type: 'dice',
        badge: 'Última tirada',
        accent: 'emerald',
        actorName: p2.nombre,
        dice: { d1: null, d2: null, total: 9, esDobles: false },
      });
    });
  });
});

describe('convexClient screen & session helpers', () => {
  let originalLocalStorage;

  beforeEach(() => {
    originalLocalStorage = globalThis.localStorage;
    globalThis.localStorage = createLocalStorageMock();
  });

  afterEach(() => {
    globalThis.localStorage = originalLocalStorage;
  });

  it('buildScreenShareUrl normalizes room code and appends screen=1', () => {
    expect(buildScreenShareUrl(' ab12 ', 'https://bebepoly.app', '/')).toBe(
      'https://bebepoly.app/?room=AB12&screen=1'
    );
    expect(buildScreenShareUrl('', 'https://bebepoly.app', '/play')).toBe(
      'https://bebepoly.app/play'
    );
  });

  it('saveRoomSession / loadRoomSession supports screen role with and without playerToken', () => {
    saveRoomSession({ code: 'sala1', role: 'screen' });
    expect(loadRoomSession()).toEqual({
      code: 'SALA1',
      playerToken: null,
      playerId: null,
      role: 'screen',
    });

    saveRoomSession({
      code: 'sala2',
      role: 'screen',
      playerToken: 'tok_host',
      playerId: 'p_host',
    });
    expect(loadRoomSession()).toEqual({
      code: 'SALA2',
      playerToken: 'tok_host',
      playerId: 'p_host',
      role: 'screen',
    });
  });

  it('loadRoomSession stays backwards compatible with legacy sessions without role', () => {
    globalThis.localStorage.setItem(
      ROOM_SESSION_STORAGE_KEY,
      JSON.stringify({
        code: 'leg9',
        playerToken: 'tok_123',
        playerId: 'p_1',
        savedAt: Date.now(),
      })
    );

    expect(loadRoomSession()).toEqual({
      code: 'LEG9',
      playerToken: 'tok_123',
      playerId: 'p_1',
      role: 'player',
    });
  });
});

describe('useOnlineRoom screen session helpers', () => {
  it('resolveInitialRoomSession preserves screen host session for same code and returns ephemeral viewer when player session exists', () => {
    const playerSession = {
      code: 'ABCD',
      playerToken: 'tok_player',
      playerId: 'p_1',
      role: 'player',
    };
    const screenHostSession = {
      code: 'ABCD',
      playerToken: 'tok_screen_host',
      playerId: null,
      role: 'screen',
    };

    expect(resolveInitialRoomSession(screenHostSession, 'ABCD', true)).toBe(screenHostSession);

    expect(resolveInitialRoomSession(playerSession, 'ABCD', true)).toEqual({
      code: 'ABCD',
      playerToken: null,
      playerId: null,
      role: 'screen',
      ephemeral: true,
    });

    expect(resolveInitialRoomSession(null, 'ABCD', true)).toEqual({
      code: 'ABCD',
      playerToken: null,
      playerId: null,
      role: 'screen',
      ephemeral: true,
    });

    expect(resolveInitialRoomSession(playerSession, 'ABCD', false)).toBe(playerSession);
  });

  it('resolveWatchScreenSession does not overwrite stored player session and preserves screen host token otherwise', () => {
    const storedPlayer = {
      code: 'ABCD',
      playerToken: 'tok_player',
      playerId: 'p_1',
      role: 'player',
    };
    const storedScreenHost = {
      code: 'WXYZ',
      playerToken: 'tok_screen_host',
      playerId: null,
      role: 'screen',
    };

    expect(resolveWatchScreenSession('ABCD', storedPlayer, storedPlayer)).toEqual({
      session: {
        code: 'ABCD',
        playerToken: null,
        playerId: null,
        role: 'screen',
        ephemeral: true,
      },
      shouldPersist: false,
    });

    expect(resolveWatchScreenSession('WXYZ', storedScreenHost, storedScreenHost)).toEqual({
      session: {
        code: 'WXYZ',
        playerToken: 'tok_screen_host',
        playerId: null,
        role: 'screen',
      },
      shouldPersist: true,
    });

    expect(resolveWatchScreenSession('QWER', null, null)).toEqual({
      session: {
        code: 'QWER',
        playerToken: null,
        playerId: null,
        role: 'screen',
      },
      shouldPersist: true,
    });
  });
});
