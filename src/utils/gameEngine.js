import {
  BOARD_TILES,
  BUYABLE_TYPES,
  STATION_IDS,
  UTILITY_IDS,
  getGroupTileIds,
  getNearestStationAhead,
} from '../data/boardData.js';
import { CARDS_DATA, shuffleIds, getCardById } from '../data/cardsData.js';
import {
  addDrinks,
  applyIntensity,
  emptyDrink,
  formatDrink,
  getDrinkPoints,
  getPropertyBuyPoints,
  multiplyDrink,
  parseDrinkString,
} from './drinkEngine.js';

export const STORAGE_KEY = 'el_bebepoly_state_v1';

export function saveGameState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
  }
}

export function loadGameState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length < 2) {
      return null;
    }
    return {
      endMode: 'rondas',
      maxRounds: 10,
      currentRound: 1,
      suddenDeathTriggered: false,
      finishReason: null,
      abandonedPlayerId: null,
      ...parsed,
    };
  } catch (err) {
    console.warn('Error cargando partida guardada:', err);
    return null;
  }
}

export function clearGameState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function createInitialPropertyStates() {
  const map = {};
  for (const tile of BOARD_TILES) {
    if (BUYABLE_TYPES.includes(tile.type)) {
      map[tile.id] = { ownerId: null, level: 0 };
    }
  }
  return map;
}

export function createNewGame(
  playersConfig,
  modoIntensidad = 'normal',
  endGameConfig = { mode: 'rondas', maxRounds: 10 }
) {
  const endMode = endGameConfig?.mode || 'rondas';
  const maxRounds = endGameConfig?.maxRounds || 10;
  const players = playersConfig.map((p, idx) => ({
    id: `p_${idx + 1}_${Date.now()}`,
    nombre: p.nombre.trim() || `Jugador ${idx + 1}`,
    colorFicha: p.colorFicha,
    posicion: 0,
    enCarcel: false,
    turnosEnCarcel: 0,
    propiedades: [],
    cartasSalirCarcel: 0,
    saltarTurno: false,
    uberRondas: 0,
    estadisticas: {
      tragos: 0,
      mediosVasos: 0,
      chupitos: 0,
      tragosRepartidos: 0,
      propiedadesCompradas: 0,
      vecesCarcel: 0,
    },
  }));

  const modeLabel =
    endMode === 'rondas'
      ? `Por Rondas (${maxRounds})`
      : endMode === 'muerte_subita'
        ? 'Muerte Súbita'
        : 'Coma Etílico (Infinita)';

  return {
    phase: 'playing',
    modoIntensidad,
    endMode,
    maxRounds,
    currentRound: 1,
    suddenDeathTriggered: false,
    finishReason: null,
    abandonedPlayerId: null,
    players,
    currentPlayerIndex: 0,
    doblesConsecutivos: 0,
    extraTurnPending: false,
    ultimoAvisoDobles: false,
    boteParking: 0,
    propertyStates: createInitialPropertyStates(),
    suerteDeck: shuffleIds(CARDS_DATA.suerte),
    comunidadDeck: shuffleIds(CARDS_DATA.comunidad),
    turnCount: 1,
    modalQueue: [],
    logs: [
      {
        id: `log_start_${Date.now()}`,
        turn: 1,
        type: 'info',
        text: `¡Empieza El Bebepoly (${modeLabel} · ${modoIntensidad.toUpperCase()}) con ${players.length} jugadores!`,
      },
    ],
  };
}

export function addLog(state, text, type = 'info') {
  const entry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    turn: state.turnCount,
    type,
    text,
  };
  return {
    ...state,
    logs: [entry, ...(state.logs || [])].slice(0, 80),
  };
}

export function getPlayerById(state, playerId) {
  return state.players.find((p) => p.id === playerId) || null;
}

export function getPlayerDrunkScore(player) {
  return getDrinkPoints(player.estadisticas);
}

export function syncPlayerProperties(players, propertyStates) {
  return players.map((player) => {
    const owned = Object.entries(propertyStates)
      .filter(([, prop]) => prop.ownerId === player.id)
      .map(([id]) => Number(id))
      .sort((a, b) => a - b);
    return { ...player, propiedades: owned };
  });
}

/**
 * Records drinks consumed by targetPlayerId.
 * Also applies active "Modo Uber" (C4): any other player with uberRondas > 0 drinks +1 trago.
 */
export function recordPlayerDrink(state, targetPlayerId, drink, { triggerUber = true } = {}) {
  const pts = getDrinkPoints(drink);
  if (pts <= 0) return state;

  let uberLogs = [];
  const nextPlayers = state.players.map((p) => {
    if (p.id === targetPlayerId) {
      return {
        ...p,
        estadisticas: {
          ...p.estadisticas,
          tragos: p.estadisticas.tragos + (drink.tragos || 0),
          mediosVasos: p.estadisticas.mediosVasos + (drink.mediosVasos || 0),
          chupitos: p.estadisticas.chupitos + (drink.chupitos || 0),
        },
      };
    }
    if (triggerUber && p.uberRondas > 0) {
      uberLogs.push(`🚕 ${p.nombre} bebe 1 trago extra (Modo Uber)`);
      return {
        ...p,
        estadisticas: {
          ...p.estadisticas,
          tragos: p.estadisticas.tragos + 1,
        },
      };
    }
    return p;
  });

  let nextState = { ...state, players: nextPlayers };
  for (const msg of uberLogs) {
    nextState = addLog(nextState, msg, 'drink');
  }
  return nextState;
}

export function recordDistributedStat(state, distributorId, amountInTragosEquiv) {
  if (!distributorId || amountInTragosEquiv <= 0) return state;
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === distributorId
        ? {
            ...p,
            estadisticas: {
              ...p.estadisticas,
              tragosRepartidos: p.estadisticas.tragosRepartidos + amountInTragosEquiv,
            },
          }
        : p
    ),
  };
}

export function hasMonopoly(propertyStates, ownerId, group) {
  if (!ownerId || !group || group === 'estacion' || group === 'servicio') return false;
  const groupIds = getGroupTileIds(group);
  return groupIds.length > 0 && groupIds.every((id) => propertyStates[id]?.ownerId === ownerId);
}

export function calculateTileRent(state, tile, rollValue = 7, extraMultiplier = 1) {
  const propState = state.propertyStates[tile.id];
  if (!propState || !propState.ownerId) {
    return { drink: emptyDrink(), details: [] };
  }

  const ownerId = propState.ownerId;
  const details = [];
  let drink = emptyDrink();

  if (tile.type === 'calle') {
    const level = propState.level || 0;
    drink = parseDrinkString(tile.rent[level]);
    const levelLabel = level === 0 ? 'Base' : level === 1 ? 'Garito' : 'Discoteca';
    details.push(`Nivel ${levelLabel}: ${tile.rent[level]}`);

    if (level === 0 && hasMonopoly(state.propertyStates, ownerId, tile.group)) {
      drink = multiplyDrink(drink, 2);
      details.push('Monopolio de color (nivel base): x2');
    }
  } else if (tile.type === 'estacion') {
    const ownedCount = STATION_IDS.filter((id) => state.propertyStates[id]?.ownerId === ownerId).length;
    const rentStr = tile.rent[Math.max(0, Math.min(3, ownedCount - 1))];
    drink = parseDrinkString(rentStr);
    details.push(`${ownedCount} estación${ownedCount > 1 ? 'es' : ''} en propiedad: ${rentStr}`);
  } else if (tile.type === 'servicio') {
    const ownedCount = UTILITY_IDS.filter((id) => state.propertyStates[id]?.ownerId === ownerId).length;
    const tragos = ownedCount >= 2 ? rollValue : Math.max(1, Math.floor(rollValue / 2));
    drink = { tragos, mediosVasos: 0, chupitos: 0 };
    details.push(
      ownedCount >= 2
        ? `2 compañías: tirada completa (${rollValue} tragos)`
        : `1 compañía: mitad de tu tirada (${rollValue} ÷ 2 = ${tragos} trago${tragos > 1 ? 's' : ''})`
    );
  }

  if (extraMultiplier > 1) {
    drink = multiplyDrink(drink, extraMultiplier);
    details.push(`Multiplicador de carta: x${extraMultiplier}`);
  }

  if (state.modoIntensidad === 'hardcore') {
    details.push('Modo Hardcore: x2');
  } else if (state.modoIntensidad === 'suave' && drink.chupitos > 0) {
    details.push('Modo Suave: Chupitos → Medios vasos');
  }

  drink = applyIntensity(drink, state.modoIntensidad, { isRentOrCard: true });

  return { drink, details };
}

export function drawCard(state, deckName) {
  const deckKey = deckName === 'suerte' ? 'suerteDeck' : 'comunidadDeck';
  let deck = [...state[deckKey]];
  if (deck.length === 0) {
    deck = shuffleIds(CARDS_DATA[deckName]);
  }
  const [cardId, ...rest] = deck;
  const card = getCardById(deckName, cardId);
  return {
    card,
    state: {
      ...state,
      [deckKey]: rest,
    },
  };
}

export function sendPlayerToJail(state, playerId, reasonText) {
  const nextPlayers = state.players.map((p) =>
    p.id === playerId
      ? {
          ...p,
          posicion: 10,
          enCarcel: true,
          turnosEnCarcel: 0,
          estadisticas: {
            ...p.estadisticas,
            vecesCarcel: p.estadisticas.vecesCarcel + 1,
          },
        }
      : p
  );
  let next = {
    ...state,
    players: nextPlayers,
    doblesConsecutivos: 0,
    extraTurnPending: false,
    ultimoAvisoDobles: false,
  };
  const player = getPlayerById(next, playerId);
  next = addLog(next, `🚓 ${player.nombre} va directo al Calabozo (${reasonText}).`, 'jail');
  return next;
}

export function buildTileModal(state, tileId, rollValue, extraMultiplier = 1, banner = null) {
  const tile = BOARD_TILES[tileId];
  const currentPlayer = state.players[state.currentPlayerIndex];

  if (tile.type === 'salida') {
    return {
      state,
      modals: [
        {
          kind: 'distribute',
          title: '🏁 ¡CAÍSTE EN LA SALIDA!',
          subtitle: 'Barra Libre: reparte 4 tragos entre quien quieras.',
          sourcePlayerId: currentPlayer.id,
          drinkType: 'trago',
          amount: 4,
          mode: 'free',
          banner,
        },
      ],
    };
  }

  if (tile.type === 'parking') {
    if (state.boteParking > 0) {
      return {
        state,
        modals: [
          {
            kind: 'distribute',
            title: '🅿️ ¡PARKING GRATUITO!',
            subtitle: `Te llevas el bote acumulado: reparte ${state.boteParking} tragos y el bote vuelve a 0.`,
            sourcePlayerId: currentPlayer.id,
            drinkType: 'trago',
            amount: state.boteParking,
            mode: 'free',
            clearsParkingPot: true,
            banner,
          },
        ],
      };
    }
    return {
      state,
      modals: [
        {
          kind: 'info',
          tileId,
          title: '🅿️ Parking Gratuito',
          description: 'El bote está a 0 tragos ahora mismo. ¡Respira y descansa el vaso!',
          accent: 'emerald',
          banner,
        },
      ],
    };
  }

  if (tile.type === 'carcel') {
    return {
      state,
      modals: [
        {
          kind: 'info',
          tileId,
          title: '⛓️ Cárcel / Calabozo',
          description: 'Solo estás de visita. Saluda a los detenidos y sigue con tu copa.',
          accent: 'zinc',
          banner,
        },
      ],
    };
  }

  if (tile.type === 'ir_carcel') {
    const jailedState = sendPlayerToJail(state, currentPlayer.id, 'casilla ¡Ve a la Cárcel!');
    return {
      state: jailedState,
      modals: [
        {
          kind: 'info',
          tileId: 30,
          title: '🚨 ¡VE A LA CÁRCEL!',
          description: `${currentPlayer.nombre} va directo al Calabozo (casilla 10) sin pasar por la Salida. Mientras esté detenido no cobra alquileres.`,
          accent: 'rose',
          banner,
        },
      ],
    };
  }

  if (tile.type === 'impuesto') {
    const rawDrink = parseDrinkString(tile.drinkPenalty);
    const finalDrink = applyIntensity(rawDrink, state.modoIntensidad, { isRentOrCard: false });
    return {
      state,
      modals: [
        {
          kind: 'tax',
          tileId,
          title: tile.name,
          drink: finalDrink,
          potAdd: tile.potAdd,
          description: tile.actionText,
          banner,
        },
      ],
    };
  }

  if (tile.type === 'suerte' || tile.type === 'comunidad') {
    const { card, state: nextState } = drawCard(state, tile.type);
    return {
      state: nextState,
      modals: [
        {
          kind: 'card',
          tileId,
          deck: tile.type,
          card,
          rollValue,
          banner,
        },
      ],
    };
  }

  // Buyable property (calle, estacion, servicio)
  const propState = state.propertyStates[tileId];
  if (!propState.ownerId) {
    const buyDrink = applyIntensity(parseDrinkString(tile.buyCost), state.modoIntensidad, {
      isRentOrCard: false,
    });
    return {
      state,
      modals: [
        {
          kind: 'buy',
          tileId,
          drink: buyDrink,
          banner,
        },
      ],
    };
  }

  if (propState.ownerId === currentPlayer.id) {
    if (tile.type === 'calle' && propState.level < 2) {
      const upgradeDrink = applyIntensity(parseDrinkString(tile.upgradeCost), state.modoIntensidad, {
        isRentOrCard: false,
      });
      return {
        state,
        modals: [
          {
            kind: 'upgrade',
            tileId,
            currentLevel: propState.level,
            nextLevel: propState.level + 1,
            drink: upgradeDrink,
            banner,
          },
        ],
      };
    }
    return {
      state,
      modals: [
        {
          kind: 'info',
          tileId,
          title: tile.name,
          description:
            tile.type === 'calle'
              ? '¡Ya es tu Discoteca al nivel máximo! Relájate en tu propio reservado.'
              : 'Esta propiedad ya es tuya. Tómate un respiro.',
          accent: 'emerald',
          banner,
        },
      ],
    };
  }

  // Owned by someone else
  const owner = getPlayerById(state, propState.ownerId);
  if (owner?.enCarcel) {
    return {
      state,
      modals: [
        {
          kind: 'info',
          tileId,
          title: tile.name,
          description: `Es propiedad de ${owner.nombre}, pero está en el Calabozo ⛓️. ¡No cobra alquileres, te libras de beber!`,
          accent: 'amber',
          banner,
        },
      ],
    };
  }

  const { drink, details } = calculateTileRent(state, tile, rollValue, extraMultiplier);
  return {
    state,
    modals: [
      {
        kind: 'rent',
        tileId,
        ownerId: owner.id,
        drink,
        details,
        banner,
      },
    ],
  };
}

/**
 * Handles the main dice roll input from physical dice (2-12 + esDobles).
 */
export function submitPhysicalDiceRoll(state, valorTirada, esDobles) {
  const player = state.players[state.currentPlayerIndex];
  const isEven = valorTirada % 2 === 0;
  const safeDobles = isEven ? Boolean(esDobles) : false;

  let next = {
    ...state,
    ultimoAvisoDobles: false,
  };

  // Case 1: Player is currently in Jail
  if (player.enCarcel) {
    if (safeDobles) {
      // Escapes with doubles, moves rollValue, ENDS TURN (no repeat for doubles!)
      const newPos = (10 + valorTirada) % 40;
      next = {
        ...next,
        doblesConsecutivos: 0,
        extraTurnPending: false,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, enCarcel: false, turnosEnCarcel: 0, posicion: newPos } : p
        ),
      };
      next = addLog(
        next,
        `🔓 ${player.nombre} sacó ${valorTirada} (DOBLES), sale de la Cárcel y avanza a ${BOARD_TILES[newPos].name}.`,
        'jail'
      );
      const built = buildTileModal(
        next,
        newPos,
        valorTirada,
        1,
        '🔓 ¡DOBLES! Sales de la Cárcel y avanzas (sin repetir turno)'
      );
      return {
        ...built.state,
        modalQueue: [...built.state.modalQueue, ...built.modals],
      };
    }

    // Failed doubles in jail
    const nextAttempts = player.turnosEnCarcel + 1;
    if (nextAttempts >= 3) {
      // 3rd failed turn -> drinks medio vaso, freed, advances last roll, ends turn
      const newPos = (10 + valorTirada) % 40;
      const penalty = { tragos: 0, mediosVasos: 1, chupitos: 0 };
      next = {
        ...next,
        doblesConsecutivos: 0,
        extraTurnPending: false,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, enCarcel: false, turnosEnCarcel: 0, posicion: newPos } : p
        ),
      };
      next = recordPlayerDrink(next, player.id, penalty);
      next = addLog(
        next,
        `🥤 ${player.nombre} falló 3 turnos en la Cárcel: bebe medio vaso, sale y avanza a ${BOARD_TILES[newPos].name}.`,
        'jail'
      );
      const built = buildTileModal(
        next,
        newPos,
        valorTirada,
        1,
        '🥤 3º intento fallido: bebes Medio Vaso, sales libre y avanzas'
      );
      return {
        ...built.state,
        modalQueue: [...built.state.modalQueue, ...built.modals],
      };
    }

    // Still in jail (< 3 attempts)
    next = {
      ...next,
      doblesConsecutivos: 0,
      extraTurnPending: false,
      players: next.players.map((p) =>
        p.id === player.id ? { ...p, turnosEnCarcel: nextAttempts } : p
      ),
    };
    next = addLog(
      next,
      `⛓️ ${player.nombre} sacó ${valorTirada} sin dobles y sigue en el Calabozo (intento ${nextAttempts}/3).`,
      'jail'
    );
    return {
      ...next,
      modalQueue: [
        {
          kind: 'info',
          tileId: 10,
          title: '⛓️ Sigues en el Calabozo',
          description: `Sacaste ${valorTirada} sin dobles (intento ${nextAttempts} de 3). Si fallas el 3º turno beberás medio vaso para salir.`,
          accent: 'rose',
        },
      ],
    };
  }

  // Case 2: Normal turn — check 3 consecutive doubles FIRST
  let nextDobles = 0;
  if (safeDobles) {
    nextDobles = next.doblesConsecutivos + 1;
    if (nextDobles >= 3) {
      next = sendPlayerToJail(next, player.id, '3 dobles seguidos');
      return {
        ...next,
        modalQueue: [
          {
            kind: 'info',
            tileId: 10,
            title: '🚨 ¡3 DOBLES SEGUIDOS!',
            description: `¡Exceso de velocidad alcohólica! Se cancela el avance y ${player.nombre} va directo al Calabozo (casilla 10).`,
            accent: 'rose',
          },
        ],
      };
    }
  }

  // Move player forward
  const prevPos = player.posicion;
  const rawSum = prevPos + valorTirada;
  const passedGoWithoutLanding = rawSum > 40;
  const newPos = rawSum % 40;

  next = {
    ...next,
    doblesConsecutivos: nextDobles,
    extraTurnPending: safeDobles,
    players: next.players.map((p) =>
      p.id === player.id ? { ...p, posicion: newPos } : p
    ),
  };

  next = addLog(
    next,
    `🎲 ${player.nombre} sacó ${valorTirada}${safeDobles ? ' (DOBLES)' : ''} y cayó en ${BOARD_TILES[newPos].name} (#${newPos}).`,
    'info'
  );

  const modals = [];
  if (passedGoWithoutLanding) {
    next = addLog(next, `🏁 ${player.nombre} pasó por Salida y reparte 3 tragos.`, 'drink');
    modals.push({
      kind: 'distribute',
      title: '🏁 ¡PASASTE POR SALIDA!',
      subtitle: 'Reparte 3 tragos entre quien tú elijas antes de resolver tu casilla.',
      sourcePlayerId: player.id,
      drinkType: 'trago',
      amount: 3,
      mode: 'free',
    });
  }

  const built = buildTileModal(next, newPos, valorTirada, 1);
  return {
    ...built.state,
    modalQueue: [...built.state.modalQueue, ...modals, ...built.modals],
  };
}

export function payBailBeforeRoll(state) {
  const player = state.players[state.currentPlayerIndex];
  if (!player.enCarcel) return state;

  const bailDrink = { tragos: 3, mediosVasos: 0, chupitos: 0 };
  let next = recordPlayerDrink(state, player.id, bailDrink);
  next = {
    ...next,
    players: next.players.map((p) =>
      p.id === player.id ? { ...p, enCarcel: false, turnosEnCarcel: 0 } : p
    ),
  };
  next = addLog(next, `🍺 ${player.nombre} pagó la fianza (3 tragos) y salió libre de la Cárcel.`, 'jail');
  return next;
}

export function useJailFreeCardBeforeRoll(state) {
  const player = state.players[state.currentPlayerIndex];
  if (!player.enCarcel || player.cartasSalirCarcel <= 0) return state;

  let next = {
    ...state,
    players: state.players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            enCarcel: false,
            turnosEnCarcel: 0,
            cartasSalirCarcel: p.cartasSalirCarcel - 1,
          }
        : p
    ),
  };
  next = addLog(next, `🃏 ${player.nombre} usó su carta "Sales de la Cárcel Gratis" y queda libre.`, 'jail');
  return next;
}

/**
 * Advances queue or finishes turn once modalQueue is empty.
 */
export function advanceModalOrTurn(state) {
  const remaining = state.modalQueue.slice(1);
  if (remaining.length > 0) {
    return {
      ...state,
      modalQueue: remaining,
    };
  }

  // Queue is empty: check if extra turn for doubles applies
  const currentPlayer = state.players[state.currentPlayerIndex];
  if (state.extraTurnPending && !currentPlayer.enCarcel) {
    return {
      ...state,
      modalQueue: [],
      extraTurnPending: false,
      ultimoAvisoDobles: true,
    };
  }

  // End current player's turn -> decrement uberRondas on finishing player if active
  const updatedPlayers = state.players.map((p, idx) => {
    if (idx === state.currentPlayerIndex && p.uberRondas > 0) {
      return { ...p, uberRondas: p.uberRondas - 1 };
    }
    return p;
  });

  const nextIndex = (state.currentPlayerIndex + 1) % updatedPlayers.length;
  const completedFullRound = nextIndex === 0;

  // Check automatic end-of-game conditions at the end of a full round
  if (completedFullRound) {
    if (state.endMode === 'rondas' && state.currentRound >= state.maxRounds) {
      let ended = {
        ...state,
        phase: 'finished',
        finishReason: 'rondas',
        players: updatedPlayers,
        doblesConsecutivos: 0,
        extraTurnPending: false,
        ultimoAvisoDobles: false,
        modalQueue: [],
      };
      ended = addLog(
        ended,
        `🏁 ¡Se completaron las ${state.maxRounds} rondas! La partida ha terminado.`,
        'info'
      );
      return ended;
    }

    if (
      state.endMode === 'muerte_subita' &&
      (state.suddenDeathTriggered || getFreePropertiesCount(state.propertyStates) === 0)
    ) {
      let ended = {
        ...state,
        phase: 'finished',
        finishReason: 'muerte_subita',
        suddenDeathTriggered: true,
        players: updatedPlayers,
        doblesConsecutivos: 0,
        extraTurnPending: false,
        ultimoAvisoDobles: false,
        modalQueue: [],
      };
      ended = addLog(
        ended,
        '⚡ ¡Muerte Súbita completada! Se cerró la ronda tras comprar la última propiedad libre.',
        'info'
      );
      return ended;
    }
  }

  const nextPlayer = updatedPlayers[nextIndex];
  const nextRound = completedFullRound ? (state.currentRound || 1) + 1 : state.currentRound || 1;

  let nextState = {
    ...state,
    players: updatedPlayers,
    currentPlayerIndex: nextIndex,
    currentRound: nextRound,
    doblesConsecutivos: 0,
    extraTurnPending: false,
    ultimoAvisoDobles: false,
    turnCount: state.turnCount + 1,
    modalQueue: [],
  };

  // Handle skipped turn (from S10 "Te has olvidado el DNI")
  if (nextPlayer.saltarTurno) {
    nextState = {
      ...nextState,
      players: nextState.players.map((p, idx) =>
        idx === nextIndex ? { ...p, saltarTurno: false } : p
      ),
    };
    nextState = addLog(nextState, `⏭️ ${nextPlayer.nombre} pierde este turno por olvidarse el DNI.`, 'info');
    nextState = {
      ...nextState,
      modalQueue: [
        {
          kind: 'info',
          title: '🪪 Turno perdido',
          description: `${nextPlayer.nombre} se olvidó el DNI y pierde este turno. ¡Pasa al siguiente jugador!`,
          accent: 'amber',
        },
      ],
    };
  }

  return nextState;
}

export function resolveBuyProperty(state, tileId, drink, accept) {
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES[tileId];
  let next = state;

  if (accept) {
    next = recordPlayerDrink(next, player.id, drink);
    const nextPropStates = {
      ...next.propertyStates,
      [tileId]: { ownerId: player.id, level: 0 },
    };
    const syncedPlayers = syncPlayerProperties(next.players, nextPropStates).map((p) =>
      p.id === player.id
        ? {
            ...p,
            estadisticas: {
              ...p.estadisticas,
              propiedadesCompradas: p.estadisticas.propiedadesCompradas + 1,
            },
          }
        : p
    );
    next = {
      ...next,
      propertyStates: nextPropStates,
      players: syncedPlayers,
    };
    next = addLog(
      next,
      `🏠 ${player.nombre} compró ${tile.name} bebiendo ${formatDrink(drink)}.`,
      'property'
    );
    if (
      next.endMode === 'muerte_subita' &&
      !next.suddenDeathTriggered &&
      getFreePropertiesCount(nextPropStates) === 0
    ) {
      next = { ...next, suddenDeathTriggered: true };
      next = addLog(
        next,
        '⚡ ¡MUERTE SÚBITA ACTIVADA! Se ha comprado la última propiedad libre. La partida termina al cerrar esta ronda.',
        'info'
      );
    }
  } else {
    next = addLog(next, `🙅 ${player.nombre} decidió no comprar ${tile.name}.`, 'info');
  }

  return advanceModalOrTurn(next);
}

export function resolveUpgradeProperty(state, tileId, nextLevel, drink, accept) {
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES[tileId];
  const levelName = nextLevel === 1 ? 'Garito' : 'Discoteca';
  let next = state;

  if (accept) {
    next = recordPlayerDrink(next, player.id, drink);
    next = {
      ...next,
      propertyStates: {
        ...next.propertyStates,
        [tileId]: { ...next.propertyStates[tileId], level: nextLevel },
      },
    };
    next = addLog(
      next,
      `⬆️ ${player.nombre} mejoró ${tile.name} a ${levelName} bebiendo ${formatDrink(drink)}.`,
      'property'
    );
  } else {
    next = addLog(next, `🙅 ${player.nombre} no mejoró ${tile.name}.`, 'info');
  }

  return advanceModalOrTurn(next);
}

export function resolvePayRent(state, tileId, ownerId, drink) {
  const player = state.players[state.currentPlayerIndex];
  const owner = getPlayerById(state, ownerId);
  const tile = BOARD_TILES[tileId];

  let next = recordPlayerDrink(state, player.id, drink);
  next = addLog(
    next,
    `💸 ${player.nombre} pagó alquiler en ${tile.name} (de ${owner?.nombre}) bebiendo ${formatDrink(drink)}.`,
    'drink'
  );
  return advanceModalOrTurn(next);
}

export function resolveTax(state, tileId, drink, potAdd) {
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES[tileId];
  let next = recordPlayerDrink(state, player.id, drink);
  next = {
    ...next,
    boteParking: next.boteParking + potAdd,
  };
  next = addLog(
    next,
    `🧾 ${player.nombre} pagó ${tile.name}: bebió ${formatDrink(drink)} (+${potAdd} tragos al bote del Parking).`,
    'drink'
  );
  return advanceModalOrTurn(next);
}

export function resolveDistributeDrinks(state, modal, allocations) {
  // allocations: { [playerId]: numberOfUnits }
  let next = state;
  const sourcePlayer = getPlayerById(next, modal.sourcePlayerId);
  const summaryParts = [];
  let totalTragosEquiv = 0;

  for (const [targetId, count] of Object.entries(allocations)) {
    if (!count || count <= 0) continue;
    const target = getPlayerById(next, targetId);
    if (!target) continue;

    let drink = emptyDrink();
    if (modal.drinkType === 'medio_vaso') {
      drink = applyIntensity({ tragos: 0, mediosVasos: count, chupitos: 0 }, next.modoIntensidad, {
        isRentOrCard: false,
      });
    } else if (modal.drinkType === 'chupito') {
      drink = applyIntensity({ tragos: 0, mediosVasos: 0, chupitos: count }, next.modoIntensidad, {
        isRentOrCard: false,
      });
    } else {
      drink = { tragos: count, mediosVasos: 0, chupitos: 0 };
    }

    next = recordPlayerDrink(next, targetId, drink);
    totalTragosEquiv += getDrinkPoints(drink);
    summaryParts.push(`${target.nombre} (${formatDrink(drink)})`);
  }

  if (modal.clearsParkingPot) {
    next = { ...next, boteParking: 0 };
  }

  next = recordDistributedStat(next, modal.sourcePlayerId, totalTragosEquiv);
  if (summaryParts.length > 0) {
    next = addLog(
      next,
      `🎯 ${sourcePlayer?.nombre || 'Banca'} repartió: ${summaryParts.join(', ')}.`,
      'drink'
    );
  }

  return advanceModalOrTurn(next);
}

/**
 * Resolves any Suerte or Caja de Comunidad card action!
 */
export function resolveCardAction(state, modal, payload = {}) {
  const { card, rollValue = 7 } = modal;
  const player = state.players[state.currentPlayerIndex];
  const isHardcore = state.modoIntensidad === 'hardcore';
  const cardMult = isHardcore ? 2 : 1;

  let next = addLog(
    state,
    `🃏 ${player.nombre} robó [${card.deck === 'suerte' ? 'Suerte' : 'Comunidad'}] "${card.title}".`,
    'card'
  );

  const enqueueAndAdvance = (newState, extraModals = []) => {
    const remaining = newState.modalQueue.slice(1);
    const combined = [...extraModals, ...remaining];
    if (combined.length > 0) {
      return { ...newState, modalQueue: combined };
    }
    return advanceModalOrTurn(newState);
  };

  switch (card.effect) {
    case 'MOVE_TO': {
      const targetPos = card.target;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, posicion: targetPos } : p
        ),
      };
      if (targetPos === 0) {
        const reward = (card.rewardDrinks || 4) * cardMult;
        return enqueueAndAdvance(next, [
          {
            kind: 'distribute',
            title: '🏁 Avanzas hasta la Salida',
            subtitle: `Reparte ${reward} tragos entre quien quieras.${isHardcore ? ' (x2 Hardcore)' : ''}`,
            sourcePlayerId: player.id,
            drinkType: 'trago',
            amount: reward,
            mode: 'free',
          },
        ]);
      }
      const built = buildTileModal(next, targetPos, rollValue, 1, `🃏 ${card.title}`);
      return enqueueAndAdvance(built.state, built.modals);
    }

    case 'GO_TO_JAIL': {
      next = sendPlayerToJail(next, player.id, `carta "${card.title}"`);
      return advanceModalOrTurn(next);
    }

    case 'DRINK_PER_PROPERTY': {
      const count = player.propiedades.length;
      const total = count * card.amount * cardMult;
      if (total > 0) {
        const drink = { tragos: total, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🍺 ${player.nombre} bebió ${formatDrink(drink)} por sus ${count} propiedades.`,
          'drink'
        );
      } else {
        next = addLog(next, `✨ ${player.nombre} no tiene propiedades y se libra.`, 'info');
      }
      return advanceModalOrTurn(next);
    }

    case 'DISTRIBUTE_DRINK': {
      const amt = (card.amount || 1) * cardMult;
      const drinkType = card.drinkType === 'medio_vaso' ? 'medio_vaso' : 'trago';
      return enqueueAndAdvance(next, [
        {
          kind: 'distribute',
          title: `🃏 ${card.title}`,
          subtitle: `Elige a quién mandarle ${formatDrink(
            applyIntensity(
              drinkType === 'medio_vaso'
                ? { tragos: 0, mediosVasos: amt, chupitos: 0 }
                : { tragos: amt, mediosVasos: 0, chupitos: 0 },
              next.modoIntensidad
            )
          )}.`,
          sourcePlayerId: player.id,
          drinkType,
          amount: amt,
          mode: 'single_target',
        },
      ]);
    }

    case 'DISTRIBUTE_TRAGOS': {
      const amt = (card.amount || 3) * cardMult;
      const mode = card.splitPairs ? 'two_targets' : card.singleTarget ? 'single_target' : 'free';
      return enqueueAndAdvance(next, [
        {
          kind: 'distribute',
          title: `🃏 ${card.title}`,
          subtitle: card.splitPairs
            ? `Elige a 2 jugadores: cada uno bebe ${amt / 2} tragos.`
            : card.singleTarget
              ? `Elige a 1 jugador para beberse ${amt} tragos.`
              : `Reparte ${amt} tragos como quieras.${isHardcore ? ' (x2 Hardcore)' : ''}`,
          sourcePlayerId: player.id,
          drinkType: 'trago',
          amount: amt,
          mode,
        },
      ]);
    }

    case 'DRINK_AND_POT': {
      const drink = { tragos: card.drinkAmount * cardMult, mediosVasos: 0, chupitos: 0 };
      next = recordPlayerDrink(next, player.id, drink);
      next = { ...next, boteParking: next.boteParking + card.potAdd };
      next = addLog(
        next,
        `🍺 ${player.nombre} bebió ${formatDrink(drink)} y sumó +${card.potAdd} al bote del Parking.`,
        'drink'
      );
      return advanceModalOrTurn(next);
    }

    case 'DRINK_MEDIO_VASO_AND_POT': {
      const drink = applyIntensity({ tragos: 0, mediosVasos: 1, chupitos: 0 }, next.modoIntensidad, {
        isRentOrCard: true,
      });
      next = recordPlayerDrink(next, player.id, drink);
      next = { ...next, boteParking: next.boteParking + card.potAdd };
      next = addLog(
        next,
        `🥤 ${player.nombre} bebió ${formatDrink(drink)} y sumó +${card.potAdd} al bote del Parking.`,
        'drink'
      );
      return advanceModalOrTurn(next);
    }

    case 'MOVE_NEAREST_STATION': {
      const { stationId, passedGo } = getNearestStationAhead(player.posicion);
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, posicion: stationId } : p
        ),
      };
      const extraModals = [];
      if (passedGo) {
        extraModals.push({
          kind: 'distribute',
          title: '🏁 ¡PASASTE POR SALIDA!',
          subtitle: 'De camino a la estación pasaste por Salida: reparte 3 tragos.',
          sourcePlayerId: player.id,
          drinkType: 'trago',
          amount: 3,
          mode: 'free',
        });
      }
      const built = buildTileModal(
        next,
        stationId,
        rollValue,
        card.multiplier || 2,
        '🚆 Viaje exprés: si tiene dueño, bebes el DOBLE'
      );
      return enqueueAndAdvance(built.state, [...extraModals, ...built.modals]);
    }

    case 'MOVE_RELATIVE': {
      const newPos = (player.posicion + card.steps + 40) % 40;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, posicion: newPos } : p
        ),
      };
      const built = buildTileModal(
        next,
        newPos,
        rollValue,
        1,
        `⏪ Retrocediste ${Math.abs(card.steps)} casillas hasta ${BOARD_TILES[newPos].name}`
      );
      return enqueueAndAdvance(built.state, built.modals);
    }

    case 'CHOICE_SKIP_OR_DRINK': {
      if (payload.choice === 'drink') {
        const drink = { tragos: card.drinkAmount * cardMult, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(next, `🍺 ${player.nombre} bebió ${formatDrink(drink)} para no perder turno.`, 'drink');
      } else {
        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === player.id ? { ...p, saltarTurno: true } : p
          ),
        };
        next = addLog(next, `🪪 ${player.nombre} perderá su próximo turno.`, 'info');
      }
      return advanceModalOrTurn(next);
    }

    case 'ALL_OTHERS_DRINK': {
      const drink = { tragos: card.amount * cardMult, mediosVasos: 0, chupitos: 0 };
      for (const p of next.players) {
        if (p.id !== player.id) {
          next = recordPlayerDrink(next, p.id, drink, { triggerUber: false });
        }
      }
      next = recordDistributedStat(next, player.id, drink.tragos * (next.players.length - 1));
      next = addLog(
        next,
        `🍻 Todos menos ${player.nombre} bebieron ${formatDrink(drink)}.`,
        'drink'
      );
      return advanceModalOrTurn(next);
    }

    case 'GET_JAIL_FREE_CARD': {
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, cartasSalirCarcel: p.cartasSalirCarcel + 1 } : p
        ),
      };
      next = addLog(next, `🃏 ${player.nombre} guardó una carta "Sales de la Cárcel Gratis".`, 'card');
      return advanceModalOrTurn(next);
    }

    case 'INFO_RULE_OR_DRINK': {
      if (payload.choice === 'drink') {
        const drink = { tragos: card.drinkAmount * cardMult, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(next, `🍺 ${player.nombre} pagó ${formatDrink(drink)} para librarse de hacer de Uber.`, 'drink');
      } else {
        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === player.id ? { ...p, uberRondas: 2 } : p
          ),
        };
        next = addLog(next, `🚕 ${player.nombre} activa MODO UBER durante 1 ronda completa.`, 'card');
      }
      return advanceModalOrTurn(next);
    }

    case 'TARGET_CHUPITO_OR_PROPERTY': {
      const { targetId, refusalPropertyId } = payload;
      const target = getPlayerById(next, targetId);
      if (!target) return advanceModalOrTurn(next);

      if (refusalPropertyId != null) {
        const propTile = BOARD_TILES[refusalPropertyId];
        const nextPropStates = {
          ...next.propertyStates,
          [refusalPropertyId]: { ...next.propertyStates[refusalPropertyId], ownerId: player.id },
        };
        next = {
          ...next,
          propertyStates: nextPropStates,
          players: syncPlayerProperties(next.players, nextPropStates),
        };
        next = addLog(
          next,
          `🏠 ${target.nombre} rechazó el chupito y cedió ${propTile.name} a ${player.nombre}.`,
          'property'
        );
      } else {
        const drink = applyIntensity({ tragos: 0, mediosVasos: 0, chupitos: 1 }, next.modoIntensidad, {
          isRentOrCard: true,
        });
        next = recordPlayerDrink(next, target.id, drink);
        next = recordDistributedStat(next, player.id, getDrinkPoints(drink));
        next = addLog(
          next,
          `🥃 ${target.nombre} aceptó el reto de ${player.nombre} y bebió ${formatDrink(drink)}.`,
          'drink'
        );
      }
      return advanceModalOrTurn(next);
    }

    case 'DRINK_PER_UPGRADE': {
      let garitos = 0;
      let discotecas = 0;
      for (const id of player.propiedades) {
        const level = next.propertyStates[id]?.level || 0;
        if (level === 1) garitos += 1;
        if (level === 2) discotecas += 1;
      }
      const total = (garitos * card.garito + discotecas * card.discoteca) * cardMult;
      if (total > 0) {
        const drink = { tragos: total, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🏗️ ${player.nombre} pagó derrama (${garitos} Garitos, ${discotecas} Discotecas): bebió ${formatDrink(drink)}.`,
          'drink'
        );
      } else {
        next = addLog(next, `✨ ${player.nombre} no tiene Garitos ni Discotecas y se libra.`, 'info');
      }
      return advanceModalOrTurn(next);
    }

    case 'LEAST_DRUNK_PLAYER_DRINKS': {
      const targetId = payload.targetId;
      const target = getPlayerById(next, targetId);
      if (target) {
        const drink = { tragos: card.amount * cardMult, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, target.id, drink);
        next = addLog(
          next,
          `🚔 Control de alcoholemia: ${target.nombre} (el más sobrio) bebe ${formatDrink(drink)}.`,
          'drink'
        );
      }
      return advanceModalOrTurn(next);
    }

    case 'ADD_POT': {
      next = { ...next, boteParking: next.boteParking + card.potAdd };
      next = addLog(next, `🅿️ Se suman +${card.potAdd} tragos al bote del Parking Gratuito.`, 'info');
      return advanceModalOrTurn(next);
    }

    case 'CHOICE_LOSE_PROP_OR_MEDIO_VASO': {
      if (payload.choice === 'lose_property' && player.propiedades.length > 0) {
        // Find cheapest property owned by player
        const sortedProps = [...player.propiedades].sort(
          (a, b) => getPropertyBuyPoints(BOARD_TILES[a]) - getPropertyBuyPoints(BOARD_TILES[b])
        );
        const cheapestId = sortedProps[0];
        const nextPropStates = {
          ...next.propertyStates,
          [cheapestId]: { ownerId: null, level: 0 },
        };
        next = {
          ...next,
          propertyStates: nextPropStates,
          players: syncPlayerProperties(next.players, nextPropStates),
        };
        next = addLog(
          next,
          `🚫 Inspección de Sanidad: ${player.nombre} perdió ${BOARD_TILES[cheapestId].name}.`,
          'property'
        );
      } else {
        const drink = applyIntensity({ tragos: 0, mediosVasos: 1, chupitos: 0 }, next.modoIntensidad, {
          isRentOrCard: true,
        });
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🥤 ${player.nombre} bebió ${formatDrink(drink)} para salvar sus locales.`,
          'drink'
        );
      }
      return advanceModalOrTurn(next);
    }

    case 'ALL_DRINK': {
      const drink = { tragos: card.amount * cardMult, mediosVasos: 0, chupitos: 0 };
      for (const p of next.players) {
        next = recordPlayerDrink(next, p.id, drink, { triggerUber: false });
      }
      let extraMsg = '';
      if (payload.lastPlayerId) {
        const lastP = getPlayerById(next, payload.lastPlayerId);
        if (lastP) {
          const extraDrink = { tragos: 1 * cardMult, mediosVasos: 0, chupitos: 0 };
          next = recordPlayerDrink(next, lastP.id, extraDrink, { triggerUber: false });
          extraMsg = ` ${lastP.nombre} fue el último y bebe ${formatDrink(extraDrink)} extra.`;
        }
      }
      next = addLog(next, `🍻 ¡Brindis grupal! Todos beben ${formatDrink(drink)}.${extraMsg}`, 'drink');
      return advanceModalOrTurn(next);
    }

    case 'CLAIM_RANDOM_FREE_PROPERTY': {
      const freeIds = Object.entries(next.propertyStates)
        .filter(([, prop]) => prop.ownerId === null)
        .map(([id]) => Number(id));
      if (freeIds.length > 0) {
        const chosenId = payload.chosenPropertyId ?? freeIds[Math.floor(Math.random() * freeIds.length)];
        const nextPropStates = {
          ...next.propertyStates,
          [chosenId]: { ownerId: player.id, level: 0 },
        };
        next = {
          ...next,
          propertyStates: nextPropStates,
          players: syncPlayerProperties(next.players, nextPropStates),
        };
        next = addLog(
          next,
          `🎁 Herencia del tío lejano: ${player.nombre} recibe ${BOARD_TILES[chosenId].name} gratis.`,
          'property'
        );
        if (
          next.endMode === 'muerte_subita' &&
          !next.suddenDeathTriggered &&
          getFreePropertiesCount(nextPropStates) === 0
        ) {
          next = { ...next, suddenDeathTriggered: true };
          next = addLog(
            next,
            '⚡ ¡MUERTE SÚBITA ACTIVADA! No quedan propiedades libres. La partida termina al cerrar esta ronda.',
            'info'
          );
        }
      } else {
        next = addLog(next, `🎁 Herencia del tío lejano: no quedan propiedades libres en el tablero.`, 'info');
      }
      return advanceModalOrTurn(next);
    }

    default:
      return advanceModalOrTurn(next);
  }
}

export function executePropertyTrade(state, playerAId, playerBId, propsFromA, propsFromB) {
  if (playerAId === playerBId) return state;
  if (propsFromA.length === 0 && propsFromB.length === 0) return state;

  const nextPropStates = { ...state.propertyStates };
  for (const id of propsFromA) {
    if (nextPropStates[id]?.ownerId === playerAId) {
      nextPropStates[id] = { ...nextPropStates[id], ownerId: playerBId };
    }
  }
  for (const id of propsFromB) {
    if (nextPropStates[id]?.ownerId === playerBId) {
      nextPropStates[id] = { ...nextPropStates[id], ownerId: playerAId };
    }
  }

  const playerA = getPlayerById(state, playerAId);
  const playerB = getPlayerById(state, playerBId);

  let next = {
    ...state,
    propertyStates: nextPropStates,
    players: syncPlayerProperties(state.players, nextPropStates),
  };

  const parts = [];
  if (propsFromA.length > 0) {
    parts.push(`${playerA.nombre} dio ${propsFromA.map((id) => BOARD_TILES[id].name).join(', ')} a ${playerB.nombre}`);
  }
  if (propsFromB.length > 0) {
    parts.push(`${playerB.nombre} dio ${propsFromB.map((id) => BOARD_TILES[id].name).join(', ')} a ${playerA.nombre}`);
  }

  next = addLog(next, `🤝 Intercambio: ${parts.join(' | ')}.`, 'trade');
  return next;
}

export function addManualDrinkStat(state, playerId, type) {
  const drink =
    type === 'chupito'
      ? { tragos: 0, mediosVasos: 0, chupitos: 1 }
      : type === 'medio_vaso'
        ? { tragos: 0, mediosVasos: 1, chupitos: 0 }
        : { tragos: 1, mediosVasos: 0, chupitos: 0 };

  const player = getPlayerById(state, playerId);
  let next = recordPlayerDrink(state, playerId, drink, { triggerUber: false });
  next = addLog(next, `➕ Registro manual: ${player?.nombre} +${formatDrink(drink)}.`, 'drink');
  return next;
}

export function getFreePropertiesCount(propertyStates) {
  return Object.values(propertyStates || {}).filter((prop) => prop.ownerId === null).length;
}

export function getPlayerUpgradeBreakdown(player, propertyStates) {
  let garitos = 0;
  let discotecas = 0;
  for (const id of player.propiedades || []) {
    const level = propertyStates?.[id]?.level || 0;
    if (level === 1) garitos += 1;
    if (level === 2) discotecas += 1;
  }
  return {
    garitos,
    discotecas,
    totalMejoras: garitos * 1 + discotecas * 2,
  };
}

/**
 * Puntuación Patrimonial:
 * 1 pt por propiedad + 1 pt por cada Garito (Nivel 1) + 2 pts por cada Discoteca (Nivel 2).
 */
export function getPatrimonialScore(player, propertyStates) {
  const { totalMejoras } = getPlayerUpgradeBreakdown(player, propertyStates);
  return (player.propiedades?.length || 0) + totalMejoras;
}

/**
 * Puntuación de alcohol bebido ("El Perdido"):
 * tragosBebidos * 1 + mediosVasosBebidos * 3 + chupitosBebidos * 4
 */
export function getPlayerAlcoholPoints(player) {
  const s = player.estadisticas || {};
  return (s.tragos || 0) * 1 + (s.mediosVasos || 0) * 3 + (s.chupitos || 0) * 4;
}

/**
 * Interacción total ("El Tibio"):
 * propiedades.length + totalMejoras + totalAlcoholBebidoPts + tragosRepartidos
 */
export function getPlayerTotalInteraction(player, propertyStates) {
  const { totalMejoras } = getPlayerUpgradeBreakdown(player, propertyStates);
  const alcoholPts = getPlayerAlcoholPoints(player);
  const tragosRepartidos = player.estadisticas?.tragosRepartidos || 0;
  return (player.propiedades?.length || 0) + totalMejoras + alcoholPts + tragosRepartidos;
}

export function finishGameByAbandon(state, abandonedPlayerId) {
  const quitter = getPlayerById(state, abandonedPlayerId);
  let next = {
    ...state,
    phase: 'finished',
    finishReason: 'abandono',
    abandonedPlayerId,
    modalQueue: [],
    extraTurnPending: false,
    ultimoAvisoDobles: false,
  };
  next = addLog(
    next,
    `🏳️ ${quitter?.nombre || 'Un jugador'} abandonó la mesa. ¡Partida finalizada!`,
    'info'
  );
  return next;
}

export function finishGameManually(state) {
  let next = {
    ...state,
    phase: 'finished',
    finishReason: 'manual',
    modalQueue: [],
    extraTurnPending: false,
    ultimoAvisoDobles: false,
  };
  next = addLog(next, '🏁 Partida finalizada manualmente. ¡A ver el Podio Final!', 'info');
  return next;
}

export function computeFinalPodium(state) {
  const enriched = state.players.map((player) => {
    const upgrades = getPlayerUpgradeBreakdown(player, state.propertyStates);
    const patrimonialScore = (player.propiedades?.length || 0) + upgrades.totalMejoras;
    const alcoholPts = getPlayerAlcoholPoints(player);
    const tragosRepartidos = player.estadisticas?.tragosRepartidos || 0;
    const totalInteraction =
      (player.propiedades?.length || 0) + upgrades.totalMejoras + alcoholPts + tragosRepartidos;
    const isAbandoned = Boolean(state.abandonedPlayerId && player.id === state.abandonedPlayerId);

    return {
      player,
      propiedadesCount: player.propiedades?.length || 0,
      garitos: upgrades.garitos,
      discotecas: upgrades.discotecas,
      totalMejoras: upgrades.totalMejoras,
      patrimonialScore,
      alcoholPts,
      tragosRepartidos,
      totalInteraction,
      isAbandoned,
    };
  });

  // Sort active players first by patrimonialScore desc, tie-break by tragosRepartidos desc.
  // Abandoned player (in Coma Etílico) cannot win and goes to bottom.
  const rankedPlayers = [...enriched].sort((a, b) => {
    if (a.isAbandoned !== b.isAbandoned) return a.isAbandoned ? 1 : -1;
    if (b.patrimonialScore !== a.patrimonialScore) {
      return b.patrimonialScore - a.patrimonialScore;
    }
    if (b.tragosRepartidos !== a.tragosRepartidos) {
      return b.tragosRepartidos - a.tragosRepartidos;
    }
    return b.alcoholPts - a.alcoholPts;
  });

  const winner = rankedPlayers[0] || null;
  const abandonedEntry = enriched.find((e) => e.isAbandoned) || null;

  // Detect if winner won via tie-breaker on patrimonialScore
  const activeRunnersUp = rankedPlayers.filter((e) => !e.isAbandoned && e.player.id !== winner?.player.id);
  const wonByTieBreaker =
    winner && activeRunnersUp.some((e) => e.patrimonialScore === winner.patrimonialScore);

  // 1. El Perdido: max alcoholPts (tie-break: more chupitos, then mediosVasos)
  const elPerdido = [...enriched].sort((a, b) => {
    if (b.alcoholPts !== a.alcoholPts) return b.alcoholPts - a.alcoholPts;
    if ((b.player.estadisticas.chupitos || 0) !== (a.player.estadisticas.chupitos || 0)) {
      return (b.player.estadisticas.chupitos || 0) - (a.player.estadisticas.chupitos || 0);
    }
    return (b.player.estadisticas.mediosVasos || 0) - (a.player.estadisticas.mediosVasos || 0);
  })[0];

  // 2. El Generoso: max tragosRepartidos (tie-break: patrimonialScore)
  const elGeneroso = [...enriched].sort((a, b) => {
    if (b.tragosRepartidos !== a.tragosRepartidos) return b.tragosRepartidos - a.tragosRepartidos;
    return b.patrimonialScore - a.patrimonialScore;
  })[0];

  // 3. El Tibio: min totalInteraction (tie-break: lower alcoholPts)
  const elTibio = [...enriched].sort((a, b) => {
    if (a.totalInteraction !== b.totalInteraction) return a.totalInteraction - b.totalInteraction;
    return a.alcoholPts - b.alcoholPts;
  })[0];

  const showLoserPunishment =
    state.endMode === 'rondas' || state.endMode === 'muerte_subita';

  return {
    rankedPlayers,
    winner,
    wonByTieBreaker,
    abandonedEntry,
    showLoserPunishment,
    mentions: {
      elPerdido,
      elGeneroso,
      elTibio,
    },
  };
}
