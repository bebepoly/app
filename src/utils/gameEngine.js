import {
  BOARD_TILES,
  BUYABLE_TYPES,
  COLOR_GROUP_LABELS,
  STATION_IDS,
  UTILITY_IDS,
  getGroupTileIds,
  getNearestStationAhead,
} from '../data/boardData.js';
import {
  getCardById,
  getDeckCardsForMode,
  getRentChallengeById,
  shuffleIds,
  shuffleRentChallengeIds,
} from '../data/cardsData.js';
import {
  applyIntensity,
  emptyDrink,
  formatDrink,
  getDrinkAlcoholPoints,
  getJailBailDrink,
  getJailFailDrink,
  getPropertyBuyPoints,
  getSalidaRewardTragos,
  multiplyDrink,
  scaleCardTragos,
  toDrinkAmount,
} from './drinkEngine.js';
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  DELETED_BACKUP_KEY,
  validateGameState,
  saveGameState,
  loadGameState,
  clearGameState,
  saveDeletedBackup,
  loadDeletedBackup,
  clearDeletedBackup,
} from './storage.js';
import {
  getPlayerUpgradeBreakdown,
  getPatrimonialScore,
  getPlayerAlcoholPoints,
  getPlayerTotalInteraction,
  computeFinalPodium,
} from './podiumCalculator.js';

export {
  SCHEMA_VERSION,
  STORAGE_KEY,
  DELETED_BACKUP_KEY,
  validateGameState,
  saveGameState,
  loadGameState,
  clearGameState,
  saveDeletedBackup,
  loadDeletedBackup,
  clearDeletedBackup,
  getPlayerUpgradeBreakdown,
  getPatrimonialScore,
  getPlayerAlcoholPoints,
  getPlayerTotalInteraction,
  computeFinalPodium,
};

const MAX_LOGS = 200;
let modalSequence = 0;

export function createModalId() {
  modalSequence += 1;
  return `modal_${Date.now()}_${modalSequence}_${Math.random().toString(36).slice(2, 7)}`;
}

function withModalId(modal) {
  return modal.id ? modal : { ...modal, id: createModalId() };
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
  endGameConfig = { mode: 'rondas', maxRounds: 10 },
  drinkPreset = 'clasico',
  diceMode = 'physical'
) {
  const endMode = endGameConfig?.mode || 'rondas';
  const maxRounds = endGameConfig?.maxRounds || 10;
  const resolvedPreset =
    typeof drinkPreset === 'string' && drinkPreset
      ? drinkPreset
      : endGameConfig?.drinkPreset || 'clasico';
  const rawDiceMode =
    typeof diceMode === 'string'
      ? diceMode
      : diceMode?.diceMode || endGameConfig?.diceMode || 'physical';
  const resolvedDiceMode = rawDiceMode === 'digital' ? 'digital' : 'physical';

  const players = playersConfig.map((p, idx) => ({
    id:
      typeof p.id === 'string' && p.id.trim().length > 0
        ? p.id.trim()
        : `p_${idx + 1}_${Date.now()}_${idx}`,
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
      alcoholPts: 0,
      tragosRepartidos: 0,
      retosCompletados: 0,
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
    schemaVersion: SCHEMA_VERSION,
    phase: 'playing',
    modoIntensidad,
    drinkPreset: resolvedPreset,
    diceMode: resolvedDiceMode,
    lastDiceRoll: null,
    pendingTrade: null,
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
    suerteDeck: shuffleIds(getDeckCardsForMode('suerte', modoIntensidad)),
    comunidadDeck: shuffleIds(getDeckCardsForMode('comunidad', modoIntensidad)),
    rentChallengeDeck: shuffleRentChallengeIds(),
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
    logs: [entry, ...(state.logs || [])].slice(0, MAX_LOGS),
  };
}

export function getPlayerById(state, playerId) {
  return state.players.find((p) => p.id === playerId) || null;
}

export function getPlayerDrunkScore(player) {
  return getDrinkAlcoholPoints(player?.estadisticas);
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

export function countFreeProperties(stateOrPropStates) {
  const propertyStates =
    stateOrPropStates && typeof stateOrPropStates === 'object' && 'propertyStates' in stateOrPropStates
      ? stateOrPropStates.propertyStates
      : stateOrPropStates;
  return Object.values(propertyStates || {}).filter((prop) => prop && prop.ownerId === null).length;
}

export function getFreePropertiesCount(propertyStates) {
  return countFreeProperties(propertyStates);
}

/**
 * Records drinks consumed by targetPlayerId.
 * Also applies active "Modo Uber" (C4): any other player with uberRondas > 0 drinks +1 trago.
 */
export function recordPlayerDrink(state, targetPlayerId, drink, { triggerUber = true } = {}) {
  const normalizedDrink = toDrinkAmount(drink);
  const pts = getDrinkAlcoholPoints(normalizedDrink);
  if (pts <= 0) return state;

  const preset = state.drinkPreset || 'clasico';
  const uberLogs = [];
  const nextPlayers = state.players.map((p) => {
    if (p.id === targetPlayerId) {
      const nextStats = {
        ...p.estadisticas,
        tragos: (p.estadisticas?.tragos || 0) + normalizedDrink.tragos,
        mediosVasos: (p.estadisticas?.mediosVasos || 0) + normalizedDrink.mediosVasos,
        chupitos: (p.estadisticas?.chupitos || 0) + normalizedDrink.chupitos,
      };
      nextStats.alcoholPts = getDrinkAlcoholPoints(nextStats);
      return {
        ...p,
        estadisticas: nextStats,
      };
    }
    if (triggerUber && p.uberRondas > 0) {
      const uberDrink = { tragos: 1, mediosVasos: 0, chupitos: 0 };
      uberLogs.push(`🚕 ${p.nombre} bebe ${formatDrink(uberDrink, preset)} extra (Modo Uber).`);
      const nextStats = {
        ...p.estadisticas,
        tragos: (p.estadisticas?.tragos || 0) + 1,
      };
      nextStats.alcoholPts = getDrinkAlcoholPoints(nextStats);
      return {
        ...p,
        estadisticas: nextStats,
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
              tragosRepartidos: (p.estadisticas?.tragosRepartidos || 0) + amountInTragosEquiv,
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

/**
 * Checks whether a player can build/upgrade a street (Base -> Garito -> Discoteca).
 * In "Coma Etílico" (`endMode === 'infinita'`), owning all 2 or 3 streets of the color group is required.
 */
export function getUpgradeEligibility(state, playerId, tileId) {
  const tile = BOARD_TILES[tileId];
  const propState = state?.propertyStates?.[tileId];

  if (!tile || tile.type !== 'calle') {
    return { canUpgrade: false, reason: 'not_street' };
  }
  if (!propState || propState.ownerId !== playerId) {
    return { canUpgrade: false, reason: 'not_owner' };
  }

  const currentLevel = propState.level || 0;
  if (currentLevel >= 2) {
    return { canUpgrade: false, reason: 'max_level', currentLevel };
  }

  const groupIds = getGroupTileIds(tile.group);
  const ownedInGroup = groupIds.filter(
    (id) => state.propertyStates?.[id]?.ownerId === playerId
  ).length;
  const totalInGroup = groupIds.length;
  const groupLabel = COLOR_GROUP_LABELS[tile.group] || tile.group;
  const requiresMonopoly = state.endMode === 'infinita';
  const monopoly = totalInGroup > 0 && ownedInGroup === totalInGroup;

  if (requiresMonopoly && !monopoly) {
    return {
      canUpgrade: false,
      reason: 'requires_monopoly',
      currentLevel,
      nextLevel: currentLevel + 1,
      ownedInGroup,
      totalInGroup,
      groupLabel,
    };
  }

  const drink = applyIntensity(toDrinkAmount(tile.upgradeCost), state.modoIntensidad, {
    context: 'upgrade',
    drinkPreset: state.drinkPreset,
  });

  return {
    canUpgrade: true,
    reason: null,
    currentLevel,
    nextLevel: currentLevel + 1,
    drink,
    ownedInGroup,
    totalInGroup,
    groupLabel,
  };
}

export function calculateTileRent(state, tile, rollValue = 7, extraMultiplier = 1) {
  const propState = state.propertyStates[tile.id];
  if (!propState || !propState.ownerId) {
    return { drink: emptyDrink(), details: [] };
  }

  const preset = state.drinkPreset || 'clasico';
  const ownerId = propState.ownerId;
  const details = [];
  let drink = emptyDrink();

  if (tile.type === 'calle') {
    const level = propState.level || 0;
    drink = toDrinkAmount(tile.rent[level]);
    const levelLabel = level === 0 ? 'Base' : level === 1 ? 'Garito' : 'Discoteca';
    details.push(`Nivel ${levelLabel}: ${formatDrink(drink, preset)}`);

    if (level === 0 && hasMonopoly(state.propertyStates, ownerId, tile.group)) {
      drink = multiplyDrink(drink, 2);
      details.push('Monopolio de color (nivel base): x2');
    }
  } else if (tile.type === 'estacion') {
    const ownedCount = STATION_IDS.filter((id) => state.propertyStates[id]?.ownerId === ownerId).length;
    const rawRent = toDrinkAmount(tile.rent[Math.max(0, Math.min(3, ownedCount - 1))]);
    drink = rawRent;
    details.push(
      `${ownedCount} estación${ownedCount > 1 ? 'es' : ''} en propiedad: ${formatDrink(rawRent, preset)}`
    );
  } else if (tile.type === 'servicio') {
    const ownedCount = UTILITY_IDS.filter((id) => state.propertyStates[id]?.ownerId === ownerId).length;
    const tragos = ownedCount >= 2 ? rollValue : Math.max(1, Math.floor(rollValue / 2));
    drink = { tragos, mediosVasos: 0, chupitos: 0 };
    details.push(
      ownedCount >= 2
        ? `2 compañías: tirada completa (${formatDrink(drink, preset)})`
        : `1 compañía: mitad de tu tirada (${rollValue} ÷ 2 = ${formatDrink(drink, preset)})`
    );
  }

  if (extraMultiplier > 1) {
    drink = multiplyDrink(drink, extraMultiplier);
    details.push(`Multiplicador de carta: x${extraMultiplier}`);
  }

  if (state.modoIntensidad === 'hardcore') {
    details.push('Modo Hardcore: reforzado');
  } else if (state.modoIntensidad === 'suave') {
    if (preset === 'cerveza' && drink.chupitos > 0) {
      details.push('Modo Suave: Hidalgos → Medios vasos');
    } else if (preset !== 'cerveza' && (drink.mediosVasos > 0 || drink.chupitos > 0)) {
      details.push('Modo Suave: adaptado a tragos');
    }
  }

  drink = applyIntensity(drink, state.modoIntensidad, {
    context: 'rent',
    drinkPreset: preset,
  });

  return { drink, details };
}

export function drawCard(state, deckName) {
  const deckKey = deckName === 'suerte' ? 'suerteDeck' : 'comunidadDeck';
  let deck = [...(state[deckKey] || [])];
  if (deck.length === 0) {
    let sourceCards = getDeckCardsForMode(deckName, state.modoIntensidad);
    if (deckName === 'suerte') {
      const someoneHoldsJailFree = (state.players || []).some(
        (p) => p.id !== state.abandonedPlayerId && (p.cartasSalirCarcel || 0) > 0
      );
      if (someoneHoldsJailFree) {
        sourceCards = sourceCards.filter((card) => card.id !== 'S12');
      }
    }
    deck = shuffleIds(sourceCards);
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

export function drawRentChallenge(state, tier = 'suave') {
  let deck =
    Array.isArray(state.rentChallengeDeck) && state.rentChallengeDeck.length > 0
      ? [...state.rentChallengeDeck]
      : shuffleRentChallengeIds();

  let pickedIdx = deck.findIndex((id) => getRentChallengeById(id)?.tier === tier);
  if (pickedIdx === -1) {
    pickedIdx = 0;
  }

  const pickedId = deck[pickedIdx];
  const challenge = getRentChallengeById(pickedId);
  deck.splice(pickedIdx, 1);

  return {
    challenge,
    state: {
      ...state,
      rentChallengeDeck: deck,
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
            vecesCarcel: (p.estadisticas?.vecesCarcel || 0) + 1,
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
  next = addLog(next, `🚓 ${player?.nombre || 'Jugador'} va directo al Calabozo (${reasonText}).`, 'jail');
  return next;
}

export function buildTileModal(state, tileId, rollValue, extraMultiplier = 1, banner = null) {
  const tile = BOARD_TILES[tileId];
  const currentPlayer = state.players[state.currentPlayerIndex];
  const preset = state.drinkPreset || 'clasico';

  if (tile.type === 'salida') {
    const exactReward = getSalidaRewardTragos(true, state.modoIntensidad, preset);
    return {
      state,
      modals: [
        withModalId({
          kind: 'distribute',
          title: '🏁 ¡CAÍSTE EN LA SALIDA!',
          subtitle: `Barra Libre: reparte ${exactReward} tragos entre quien quieras.`,
          sourcePlayerId: currentPlayer.id,
          drinkType: 'trago',
          amount: exactReward,
          mode: 'free',
          banner,
        }),
      ],
    };
  }

  if (tile.type === 'parking') {
    if (state.boteParking > 0) {
      return {
        state,
        modals: [
          withModalId({
            kind: 'distribute',
            title: '🅿️ ¡PARKING GRATUITO!',
            subtitle: `Te llevas el bote acumulado: reparte ${state.boteParking} tragos y el bote vuelve a 0.`,
            sourcePlayerId: currentPlayer.id,
            drinkType: 'trago',
            amount: state.boteParking,
            mode: 'free',
            clearsParkingPot: true,
            banner,
          }),
        ],
      };
    }
    return {
      state,
      modals: [
        withModalId({
          kind: 'info',
          tileId,
          title: '🅿️ Parking Gratuito',
          description: 'El bote está a 0 tragos ahora mismo. ¡Respira y descansa el vaso!',
          accent: 'emerald',
          banner,
        }),
      ],
    };
  }

  if (tile.type === 'carcel') {
    return {
      state,
      modals: [
        withModalId({
          kind: 'info',
          tileId,
          title: '⛓️ Cárcel / Calabozo',
          description: 'Solo estás de visita. Saluda a los detenidos y sigue con tu copa.',
          accent: 'zinc',
          banner,
        }),
      ],
    };
  }

  if (tile.type === 'ir_carcel') {
    const jailedState = sendPlayerToJail(state, currentPlayer.id, 'casilla ¡Ve a la Cárcel!');
    return {
      state: jailedState,
      modals: [
        withModalId({
          kind: 'info',
          tileId: 30,
          title: '🚨 ¡VE A LA CÁRCEL!',
          description: `${currentPlayer.nombre} va directo al Calabozo (casilla 10) sin pasar por la Salida. Mientras esté detenido no cobra alquileres.`,
          accent: 'rose',
          banner,
        }),
      ],
    };
  }

  if (tile.type === 'impuesto') {
    const rawDrink = toDrinkAmount(tile.drinkPenalty);
    const finalDrink = applyIntensity(rawDrink, state.modoIntensidad, {
      context: 'tax',
      drinkPreset: preset,
    });
    return {
      state,
      modals: [
        withModalId({
          kind: 'tax',
          tileId,
          title: tile.name,
          drink: finalDrink,
          potAdd: tile.potAdd,
          description: `Bebes ${formatDrink(finalDrink, preset)} (+${tile.potAdd} tragos al bote del Parking)`,
          banner,
        }),
      ],
    };
  }

  if (tile.type === 'suerte' || tile.type === 'comunidad') {
    const { card, state: nextState } = drawCard(state, tile.type);
    const cardModal = withModalId({
      kind: 'card',
      tileId,
      deck: tile.type,
      card,
      rollValue,
      banner,
    });
    if (card?.id === 'C12' || card?.effect === 'CLAIM_RANDOM_FREE_PROPERTY') {
      const freeIds = Object.entries(nextState.propertyStates)
        .filter(([, prop]) => prop.ownerId === null)
        .map(([id]) => Number(id));
      cardModal.chosenPropertyId =
        freeIds.length > 0 ? freeIds[Math.floor(Math.random() * freeIds.length)] : null;
    }
    return {
      state: nextState,
      modals: [cardModal],
    };
  }

  // Buyable property (calle, estacion, servicio)
  const propState = state.propertyStates[tileId];
  const owner = propState?.ownerId ? getPlayerById(state, propState.ownerId) : null;
  if (!propState?.ownerId || !owner) {
    const buyDrink = applyIntensity(toDrinkAmount(tile.buyCost), state.modoIntensidad, {
      context: 'buy',
      drinkPreset: preset,
    });
    return {
      state,
      modals: [
        withModalId({
          kind: 'buy',
          tileId,
          drink: buyDrink,
          banner,
        }),
      ],
    };
  }

  if (owner.id === currentPlayer.id) {
    if (tile.type === 'calle') {
      const eligibility = getUpgradeEligibility(state, currentPlayer.id, tileId);
      if (eligibility.canUpgrade) {
        return {
          state,
          modals: [
            withModalId({
              kind: 'upgrade',
              tileId,
              currentLevel: eligibility.currentLevel,
              nextLevel: eligibility.nextLevel,
              drink: eligibility.drink,
              banner,
            }),
          ],
        };
      }
      if (eligibility.reason === 'requires_monopoly') {
        return {
          state,
          modals: [
            withModalId({
              kind: 'info',
              tileId,
              title: tile.name,
              description: `Esta calle ya es tuya, pero en modo Coma Etílico necesitas las ${eligibility.totalInGroup} calles del grupo ${eligibility.groupLabel} (${eligibility.ownedInGroup}/${eligibility.totalInGroup}) para edificar Garitos o Discotecas.`,
              accent: 'amber',
              banner,
            }),
          ],
        };
      }
    }
    return {
      state,
      modals: [
        withModalId({
          kind: 'info',
          tileId,
          title: tile.name,
          description:
            tile.type === 'calle'
              ? '¡Ya es tu Discoteca al nivel máximo! Relájate en tu propio reservado.'
              : 'Esta propiedad ya es tuya. Tómate un respiro.',
          accent: 'emerald',
          banner,
        }),
      ],
    };
  }

  // Owned by someone else
  if (owner.enCarcel) {
    return {
      state,
      modals: [
        withModalId({
          kind: 'info',
          tileId,
          title: tile.name,
          description: `Es propiedad de ${owner.nombre}, pero está en el Calabozo ⛓️. ¡No cobra alquileres, te libras de beber!`,
          accent: 'amber',
          banner,
        }),
      ],
    };
  }

  const { drink, details } = calculateTileRent(state, tile, rollValue, extraMultiplier);
  let nextState = state;
  let rentChallenge = null;
  if (state.modoIntensidad === 'suave') {
    const tier = getDrinkAlcoholPoints(drink) >= 3 ? 'picante' : 'suave';
    const drawn = drawRentChallenge(state, tier);
    nextState = drawn.state;
    rentChallenge = drawn.challenge;
  }
  return {
    state: nextState,
    modals: [
      withModalId({
        kind: 'rent',
        tileId,
        ownerId: owner.id,
        drink,
        details,
        rentChallenge,
        banner,
      }),
    ],
  };
}

function isInputLocked(state) {
  return !state || state.phase !== 'playing' || (state.modalQueue && state.modalQueue.length > 0);
}

/**
 * Handles the main dice roll input from physical dice (2-12 + esDobles).
 */
export function submitPhysicalDiceRoll(state, valorTirada, esDobles) {
  if (isInputLocked(state)) return state;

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
        modalQueue: [...built.state.modalQueue, ...built.modals.map(withModalId)],
      };
    }

    // Failed doubles in jail
    const nextAttempts = player.turnosEnCarcel + 1;
    if (nextAttempts >= 3) {
      // 3rd failed turn -> drinks jail fail penalty, freed, advances last roll, ends turn
      const newPos = (10 + valorTirada) % 40;
      const preset = state.drinkPreset || 'clasico';
      const penalty = getJailFailDrink(state.modoIntensidad, preset);
      const penaltyLabel = formatDrink(penalty, preset);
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
        `🥤 ${player.nombre} falló 3 turnos en la Cárcel: bebe ${penaltyLabel}, sale y avanza a ${BOARD_TILES[newPos].name}.`,
        'jail'
      );
      const built = buildTileModal(
        next,
        newPos,
        valorTirada,
        1,
        `🥤 3.er intento fallido: bebes ${penaltyLabel}, sales libre y avanzas`
      );
      return {
        ...built.state,
        modalQueue: [...built.state.modalQueue, ...built.modals.map(withModalId)],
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
    const preset = state.drinkPreset || 'clasico';
    const failPenaltyLabel = formatDrink(
      getJailFailDrink(state.modoIntensidad, preset),
      preset
    );
    next = addLog(
      next,
      `⛓️ ${player.nombre} sacó ${valorTirada} sin dobles y sigue en el Calabozo (intento ${nextAttempts}/3).`,
      'jail'
    );
    return {
      ...next,
      modalQueue: [
        withModalId({
          kind: 'info',
          tileId: 10,
          title: '⛓️ Sigues en el Calabozo',
          description: `Sacaste ${valorTirada} sin dobles (intento ${nextAttempts} de 3). Si fallas el 3.er turno beberás ${failPenaltyLabel} para salir.`,
          accent: 'rose',
        }),
      ],
    };
  }

  // Case 2: Normal turn — check 3 consecutive doubles FIRST
  let nextDobles = 0;
  if (safeDobles) {
    nextDobles = next.doblesConsecutivos + 1;
    if (nextDobles >= 3) {
      next = sendPlayerToJail(next, player.id, '3.er doble seguido');
      return {
        ...next,
        modalQueue: [
          withModalId({
            kind: 'info',
            tileId: 10,
            title: '🚨 ¡3.er DOBLE SEGUIDO!',
            description: `¡Exceso de velocidad alcohólica! Se cancela el avance y ${player.nombre} va directo al Calabozo (casilla 10).`,
            accent: 'rose',
          }),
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
    const passReward = getSalidaRewardTragos(false, state.modoIntensidad, state.drinkPreset);
    next = addLog(next, `🏁 ${player.nombre} pasó por Salida y reparte ${passReward} tragos.`, 'drink');
    modals.push(
      withModalId({
        kind: 'distribute',
        title: '🏁 ¡PASASTE POR SALIDA!',
        subtitle: `Reparte ${passReward} tragos entre quien tú elijas antes de resolver tu casilla.`,
        sourcePlayerId: player.id,
        drinkType: 'trago',
        amount: passReward,
        mode: 'free',
      })
    );
  }

  const built = buildTileModal(next, newPos, valorTirada, 1);
  return {
    ...built.state,
    modalQueue: [...built.state.modalQueue, ...modals, ...built.modals.map(withModalId)],
  };
}

export function payBailBeforeRoll(state) {
  if (isInputLocked(state)) return state;

  const player = state.players[state.currentPlayerIndex];
  if (!player.enCarcel) return state;

  const preset = state.drinkPreset || 'clasico';
  const bailDrink = getJailBailDrink(state.modoIntensidad, preset);
  let next = recordPlayerDrink(state, player.id, bailDrink);
  next = {
    ...next,
    players: next.players.map((p) =>
      p.id === player.id ? { ...p, enCarcel: false, turnosEnCarcel: 0 } : p
    ),
  };
  next = addLog(
    next,
    `🍺 ${player.nombre} pagó la fianza (${formatDrink(bailDrink, preset)}) y salió libre de la Cárcel.`,
    'jail'
  );
  return next;
}

export function useJailFreeCardBeforeRoll(state) {
  if (isInputLocked(state)) return state;

  const player = state.players[state.currentPlayerIndex];
  if (!player.enCarcel || player.cartasSalirCarcel <= 0) return state;

  let next = {
    ...state,
    players: nextPlayersWithClearedJail(state.players, player.id),
  };
  next = addLog(next, `🃏 ${player.nombre} usó su carta "Sales de la Cárcel Gratis" y queda libre.`, 'jail');
  return next;
}

function nextPlayersWithClearedJail(players, playerId) {
  return players.map((p) =>
    p.id === playerId
      ? {
          ...p,
          enCarcel: false,
          turnosEnCarcel: 0,
          cartasSalirCarcel: p.cartasSalirCarcel - 1,
        }
      : p
  );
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

  const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;
  const completedFullRound = nextIndex === 0;

  // Check automatic end-of-game conditions at the end of a full round
  if (completedFullRound) {
    if (state.endMode === 'rondas' && state.currentRound >= state.maxRounds) {
      let ended = {
        ...state,
        phase: 'finished',
        finishReason: 'rondas_completadas',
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
      (state.suddenDeathTriggered || countFreeProperties(state) === 0)
    ) {
      let ended = {
        ...state,
        phase: 'finished',
        finishReason: 'muerte_subita',
        suddenDeathTriggered: true,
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

  const nextRound = completedFullRound ? (state.currentRound || 1) + 1 : state.currentRound || 1;
  const incomingPlayer = state.players[nextIndex];
  const uberEndedForIncoming = (incomingPlayer?.uberRondas || 0) > 0;

  const updatedPlayers = state.players.map((p, idx) =>
    idx === nextIndex && p.uberRondas > 0 ? { ...p, uberRondas: 0 } : p
  );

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

  if (uberEndedForIncoming) {
    nextState = addLog(
      nextState,
      `🚕 Terminó el Modo Uber de ${incomingPlayer.nombre}.`,
      'info'
    );
  }

  const nextPlayer = nextState.players[nextIndex];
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
        withModalId({
          kind: 'info',
          title: '🪪 Turno perdido',
          description: `${nextPlayer.nombre} se olvidó el DNI y pierde este turno. ¡Pasa al siguiente jugador!`,
          accent: 'amber',
        }),
      ],
    };
  }

  return nextState;
}

export function resolveBuyProperty(state, tileId, drink, accept) {
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES[tileId];
  const preset = state.drinkPreset || 'clasico';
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
              propiedadesCompradas: (p.estadisticas?.propiedadesCompradas || 0) + 1,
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
      `🏠 ${player.nombre} compró ${tile.name} bebiendo ${formatDrink(drink, preset)}.`,
      'property'
    );
    if (
      next.endMode === 'muerte_subita' &&
      !next.suddenDeathTriggered &&
      countFreeProperties(next) === 0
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
  const preset = state.drinkPreset || 'clasico';
  const levelName = nextLevel === 1 ? 'Garito' : 'Discoteca';
  let next = state;

  if (accept) {
    const eligibility = getUpgradeEligibility(state, player.id, tileId);
    if (eligibility.canUpgrade) {
      const effectiveLevel = eligibility.nextLevel;
      const effectiveDrink = drink || eligibility.drink;
      next = recordPlayerDrink(next, player.id, effectiveDrink);
      next = {
        ...next,
        propertyStates: {
          ...next.propertyStates,
          [tileId]: { ...next.propertyStates[tileId], level: effectiveLevel },
        },
      };
      next = addLog(
        next,
        `⬆️ ${player.nombre} mejoró ${tile.name} a ${levelName} bebiendo ${formatDrink(effectiveDrink, preset)}.`,
        'property'
      );
    }
  } else {
    next = addLog(next, `🙅 ${player.nombre} no mejoró ${tile.name}.`, 'info');
  }

  return advanceModalOrTurn(next);
}

/**
 * Allows the active player to upgrade one of their own streets during their turn
 * from the Board Inspector without landing on it and without ending the turn.
 */
export function upgradePropertyManually(state, tileId) {
  if (isInputLocked(state)) return state;

  const player = state.players[state.currentPlayerIndex];
  if (!player) return state;

  const eligibility = getUpgradeEligibility(state, player.id, tileId);
  if (!eligibility.canUpgrade) return state;

  const tile = BOARD_TILES[tileId];
  const preset = state.drinkPreset || 'clasico';
  const { nextLevel, drink } = eligibility;
  const levelName = nextLevel === 1 ? 'Garito' : 'Discoteca';

  let next = recordPlayerDrink(state, player.id, drink);
  next = {
    ...next,
    propertyStates: {
      ...next.propertyStates,
      [tileId]: { ...next.propertyStates[tileId], level: nextLevel },
    },
  };
  next = addLog(
    next,
    `⬆️ ${player.nombre} edificó ${levelName} en ${tile.name} bebiendo ${formatDrink(drink, preset)}.`,
    'property'
  );
  return next;
}

export function resolvePayRent(state, tileId, ownerId, drink, { paymentMode = 'drink' } = {}) {
  const player = state.players[state.currentPlayerIndex];
  const owner = getPlayerById(state, ownerId);
  const tile = BOARD_TILES[tileId];
  const preset = state.drinkPreset || 'clasico';
  const activeModal = state.modalQueue?.[0] || null;

  if (
    paymentMode === 'challenge' &&
    state.modoIntensidad === 'suave' &&
    activeModal?.rentChallenge
  ) {
    let next = {
      ...state,
      players: state.players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              estadisticas: {
                ...p.estadisticas,
                retosCompletados: (p.estadisticas?.retosCompletados || 0) + 1,
              },
            }
          : p
      ),
    };
    next = addLog(
      next,
      `🎲 ${player.nombre} pagó el alquiler de ${tile.name} (de ${owner?.nombre}) cumpliendo el reto: "${activeModal.rentChallenge.title}".`,
      'card'
    );
    return advanceModalOrTurn(next);
  }

  let next = recordPlayerDrink(state, player.id, drink);
  next = addLog(
    next,
    `💸 ${player.nombre} pagó alquiler en ${tile.name} (de ${owner?.nombre}) bebiendo ${formatDrink(drink, preset)}.`,
    'drink'
  );
  return advanceModalOrTurn(next);
}

export function resolveTax(state, tileId, drink, potAdd) {
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES[tileId];
  const preset = state.drinkPreset || 'clasico';

  let next = recordPlayerDrink(state, player.id, drink);
  next = {
    ...next,
    boteParking: next.boteParking + potAdd,
  };
  next = addLog(
    next,
    `🧾 ${player.nombre} pagó ${tile.name}: bebió ${formatDrink(drink, preset)} (+${potAdd} tragos al bote del Parking).`,
    'drink'
  );
  return advanceModalOrTurn(next);
}

export function resolveDistributeDrinks(state, modal, allocations) {
  // allocations: { [playerId]: numberOfUnits }
  let next = state;
  const preset = next.drinkPreset || 'clasico';
  const sourcePlayer = getPlayerById(next, modal.sourcePlayerId);
  const summaryParts = [];
  let totalTragosEquiv = 0;

  for (const [targetId, count] of Object.entries(allocations)) {
    if (!count || count <= 0) continue;
    const target = getPlayerById(next, targetId);
    if (!target) continue;

    let drink = emptyDrink();
    if (modal.unitDrink) {
      drink = multiplyDrink(modal.unitDrink, count);
    } else if (modal.alreadyScaled) {
      if (modal.drinkType === 'medio_vaso') {
        drink = { tragos: 0, mediosVasos: count, chupitos: 0 };
      } else if (modal.drinkType === 'chupito') {
        drink = { tragos: 0, mediosVasos: 0, chupitos: count };
      } else {
        drink = { tragos: count, mediosVasos: 0, chupitos: 0 };
      }
    } else if (modal.drinkType === 'medio_vaso') {
      drink = applyIntensity({ tragos: 0, mediosVasos: count, chupitos: 0 }, next.modoIntensidad, {
        isRentOrCard: Boolean(modal.isRentOrCard),
        drinkPreset: preset,
      });
    } else if (modal.drinkType === 'chupito') {
      drink = applyIntensity({ tragos: 0, mediosVasos: 0, chupitos: count }, next.modoIntensidad, {
        isRentOrCard: Boolean(modal.isRentOrCard),
        drinkPreset: preset,
      });
    } else {
      drink = { tragos: count, mediosVasos: 0, chupitos: 0 };
    }

    next = recordPlayerDrink(next, targetId, drink);
    totalTragosEquiv += getDrinkAlcoholPoints(drink);
    summaryParts.push(`${target.nombre} (${formatDrink(drink, preset)})`);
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
 * Sets the target player for a C5 ("Concurso de chupitos") card modal
 * so online rooms can resolve it in 2 interactive steps without breaking local mode.
 */
export function setCardPendingTarget(state, targetId) {
  if (!state || state.phase !== 'playing' || !Array.isArray(state.modalQueue) || state.modalQueue.length === 0) {
    return state;
  }

  const activeModal = state.modalQueue[0];
  if (
    activeModal?.kind !== 'card' ||
    activeModal.card?.id !== 'C5' ||
    activeModal.awaitingTargetPlayerId
  ) {
    return state;
  }

  const actorId = activeModal.playerId ?? state.players[state.currentPlayerIndex]?.id;
  const target = getPlayerById(state, targetId);
  if (!target || target.id === state.abandonedPlayerId || target.id === actorId) {
    return state;
  }

  return {
    ...state,
    modalQueue: [
      {
        ...activeModal,
        awaitingTargetPlayerId: targetId,
      },
      ...state.modalQueue.slice(1),
    ],
  };
}

/**
 * Resolves any Suerte or Caja de Comunidad card action!
 */
export function resolveCardAction(state, modal, payload = {}) {
  const { card, rollValue = 7 } = modal;
  const player = state.players[state.currentPlayerIndex];
  const preset = state.drinkPreset || 'clasico';
  const intensity = state.modoIntensidad;

  let next = addLog(
    state,
    `🃏 ${player.nombre} robó [${card.deck === 'suerte' ? 'Suerte' : 'Comunidad'}] "${card.title}".`,
    'card'
  );

  const enqueueAndAdvance = (newState, extraModals = []) => {
    const remaining = newState.modalQueue.slice(1);
    const combined = [...extraModals.map(withModalId), ...remaining];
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
        const reward = scaleCardTragos(card.rewardDrinks || 4, intensity, preset);
        return enqueueAndAdvance(next, [
          withModalId({
            kind: 'distribute',
            title: '🏁 Avanzas hasta la Salida',
            subtitle: `Reparte ${reward} tragos entre quien quieras.${intensity === 'hardcore' ? ' (Hardcore)' : ''}`,
            sourcePlayerId: player.id,
            drinkType: 'trago',
            amount: reward,
            mode: 'free',
          }),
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
      const total = count > 0 ? scaleCardTragos(count * card.amount, intensity, preset) : 0;
      if (total > 0) {
        const drink = { tragos: total, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🍺 ${player.nombre} bebió ${formatDrink(drink, preset)} por sus ${count} propiedades.`,
          'drink'
        );
      } else {
        next = addLog(next, `✨ ${player.nombre} no tiene propiedades y se libra.`, 'info');
      }
      return advanceModalOrTurn(next);
    }

    case 'DISTRIBUTE_DRINK': {
      const rawDrink =
        card.drinkType === 'medio_vaso'
          ? { tragos: 0, mediosVasos: card.amount || 1, chupitos: 0 }
          : { tragos: card.amount || 1, mediosVasos: 0, chupitos: 0 };
      const effectiveDrink = applyIntensity(rawDrink, intensity, {
        isRentOrCard: true,
        drinkPreset: preset,
      });
      const nonZeroUnits = [
        effectiveDrink.chupitos > 0,
        effectiveDrink.mediosVasos > 0,
        effectiveDrink.tragos > 0,
      ].filter(Boolean).length;
      const formatted = formatDrink(effectiveDrink, preset);

      if (nonZeroUnits > 1) {
        return enqueueAndAdvance(next, [
          withModalId({
            kind: 'distribute',
            title: `🃏 ${card.title}`,
            subtitle: `Elige a quién mandarle ${formatted}.`,
            sourcePlayerId: player.id,
            drinkType: 'medio_vaso',
            amount: 1,
            unitDrink: effectiveDrink,
            alreadyScaled: true,
            mode: 'single_target',
          }),
        ]);
      }

      const drinkType =
        effectiveDrink.chupitos > 0
          ? 'chupito'
          : effectiveDrink.mediosVasos > 0
            ? 'medio_vaso'
            : 'trago';
      const amt =
        drinkType === 'chupito'
          ? effectiveDrink.chupitos
          : drinkType === 'medio_vaso'
            ? effectiveDrink.mediosVasos
            : effectiveDrink.tragos;
      return enqueueAndAdvance(next, [
        withModalId({
          kind: 'distribute',
          title: `🃏 ${card.title}`,
          subtitle: `Elige a quién mandarle ${formatted}.`,
          sourcePlayerId: player.id,
          drinkType,
          amount: amt,
          alreadyScaled: true,
          mode: 'single_target',
        }),
      ]);
    }

    case 'DISTRIBUTE_TRAGOS': {
      const scaledAmt = scaleCardTragos(card.amount || 3, intensity, preset);
      const perTarget = card.splitPairs ? Math.max(1, Math.floor(scaledAmt / 2)) : null;
      const amt = card.splitPairs ? perTarget * 2 : scaledAmt;
      const mode = card.splitPairs ? 'two_targets' : card.singleTarget ? 'single_target' : 'free';
      const subtitle = card.splitPairs
        ? `Elige a 2 jugadores: cada uno bebe ${perTarget} ${perTarget === 1 ? 'trago' : 'tragos'}.`
        : card.singleTarget
          ? `Elige a 1 jugador para beberse ${amt} tragos.`
          : `Reparte ${amt} tragos como quieras.${intensity === 'hardcore' ? ' (Hardcore)' : ''}`;
      return enqueueAndAdvance(next, [
        withModalId({
          kind: 'distribute',
          title: `🃏 ${card.title}`,
          subtitle,
          sourcePlayerId: player.id,
          drinkType: 'trago',
          amount: amt,
          alreadyScaled: true,
          mode,
        }),
      ]);
    }

    case 'DRINK_AND_POT': {
      const drink = applyIntensity(
        { tragos: card.drinkAmount, mediosVasos: 0, chupitos: 0 },
        intensity,
        { isRentOrCard: true, drinkPreset: preset }
      );
      next = recordPlayerDrink(next, player.id, drink);
      next = { ...next, boteParking: next.boteParking + card.potAdd };
      next = addLog(
        next,
        `🍺 ${player.nombre} bebió ${formatDrink(drink, preset)} y sumó +${card.potAdd} al bote del Parking.`,
        'drink'
      );
      return advanceModalOrTurn(next);
    }

    case 'DRINK_MEDIO_VASO_AND_POT': {
      const drink = applyIntensity({ tragos: 0, mediosVasos: 1, chupitos: 0 }, intensity, {
        isRentOrCard: true,
        drinkPreset: preset,
      });
      next = recordPlayerDrink(next, player.id, drink);
      next = { ...next, boteParking: next.boteParking + card.potAdd };
      next = addLog(
        next,
        `🥤 ${player.nombre} bebió ${formatDrink(drink, preset)} y sumó +${card.potAdd} al bote del Parking.`,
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
        const passReward = getSalidaRewardTragos(false, intensity, preset);
        extraModals.push(
          withModalId({
            kind: 'distribute',
            title: '🏁 ¡PASASTE POR SALIDA!',
            subtitle: `De camino a la estación pasaste por Salida: reparte ${passReward} tragos.`,
            sourcePlayerId: player.id,
            drinkType: 'trago',
            amount: passReward,
            mode: 'free',
          })
        );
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
        const drink = applyIntensity(
          { tragos: card.drinkAmount, mediosVasos: 0, chupitos: 0 },
          intensity,
          { isRentOrCard: true, drinkPreset: preset }
        );
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🍺 ${player.nombre} bebió ${formatDrink(drink, preset)} para no perder turno.`,
          'drink'
        );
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
      const drink = applyIntensity(
        { tragos: card.amount, mediosVasos: 0, chupitos: 0 },
        intensity,
        { isRentOrCard: true, drinkPreset: preset }
      );
      for (const p of next.players) {
        if (p.id !== player.id) {
          next = recordPlayerDrink(next, p.id, drink, { triggerUber: false });
        }
      }
      next = recordDistributedStat(
        next,
        player.id,
        getDrinkAlcoholPoints(drink) * (next.players.length - 1)
      );
      next = addLog(
        next,
        `🍻 Todos menos ${player.nombre} bebieron ${formatDrink(drink, preset)}.`,
        'drink'
      );
      return advanceModalOrTurn(next);
    }

    case 'GET_JAIL_FREE_CARD': {
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, cartasSalirCarcel: (p.cartasSalirCarcel || 0) + 1 } : p
        ),
      };
      next = addLog(next, `🃏 ${player.nombre} guardó una carta "Sales de la Cárcel Gratis".`, 'card');
      return advanceModalOrTurn(next);
    }

    case 'INFO_RULE_OR_DRINK': {
      if (payload.choice === 'drink') {
        const drink = applyIntensity(
          { tragos: card.drinkAmount, mediosVasos: 0, chupitos: 0 },
          intensity,
          { isRentOrCard: true, drinkPreset: preset }
        );
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🍺 ${player.nombre} pagó ${formatDrink(drink, preset)} para librarse de hacer de Uber.`,
          'drink'
        );
      } else {
        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === player.id ? { ...p, uberRondas: 1 } : p
          ),
        };
        next = addLog(
          next,
          `🚕 ${player.nombre} activa MODO UBER durante 1 ronda completa (hasta su próximo turno).`,
          'card'
        );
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
        const drink = applyIntensity({ tragos: 0, mediosVasos: 0, chupitos: 1 }, intensity, {
          isRentOrCard: true,
          drinkPreset: preset,
        });
        next = recordPlayerDrink(next, target.id, drink);
        next = recordDistributedStat(next, player.id, getDrinkAlcoholPoints(drink));
        next = addLog(
          next,
          `🥃 ${target.nombre} aceptó el reto de ${player.nombre} y bebió ${formatDrink(drink, preset)}.`,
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
      const baseTotal = garitos * card.garito + discotecas * card.discoteca;
      const total = baseTotal > 0 ? scaleCardTragos(baseTotal, intensity, preset) : 0;
      if (total > 0) {
        const drink = { tragos: total, mediosVasos: 0, chupitos: 0 };
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🏗️ ${player.nombre} pagó derrama (${garitos} Garitos, ${discotecas} Discotecas): bebió ${formatDrink(drink, preset)}.`,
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
        const drink = applyIntensity(
          { tragos: card.amount, mediosVasos: 0, chupitos: 0 },
          intensity,
          { isRentOrCard: true, drinkPreset: preset }
        );
        next = recordPlayerDrink(next, target.id, drink);
        next = addLog(
          next,
          `🚔 Control de alcoholemia: ${target.nombre} (el más sobrio) bebe ${formatDrink(drink, preset)}.`,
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
        const sortedProps = [...player.propiedades].sort(
          (a, b) => getPropertyBuyPoints(BOARD_TILES[a]) - getPropertyBuyPoints(BOARD_TILES[b])
        );
        const cheapestId = sortedProps[0];
        const nextPropStates = {
          ...next.propertyStates,
          [cheapestId]: { ownerId: null, level: 0 },
        };
        const wasSuddenDeath = Boolean(next.suddenDeathTriggered);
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
        if (next.endMode === 'muerte_subita') {
          const noFreeProps = countFreeProperties(next) === 0;
          next = { ...next, suddenDeathTriggered: noFreeProps };
          if (wasSuddenDeath && !noFreeProps) {
            next = addLog(
              next,
              '⚡ Queda una propiedad libre de nuevo: la Muerte Súbita queda desactivada hasta que se ocupen todas.',
              'info'
            );
          }
        }
      } else {
        const drink = applyIntensity({ tragos: 0, mediosVasos: 1, chupitos: 0 }, intensity, {
          isRentOrCard: true,
          drinkPreset: preset,
        });
        next = recordPlayerDrink(next, player.id, drink);
        next = addLog(
          next,
          `🥤 ${player.nombre} bebió ${formatDrink(drink, preset)} para salvar sus locales.`,
          'drink'
        );
      }
      return advanceModalOrTurn(next);
    }

    case 'ALL_DRINK': {
      const drink = applyIntensity(
        { tragos: card.amount, mediosVasos: 0, chupitos: 0 },
        intensity,
        { isRentOrCard: true, drinkPreset: preset }
      );
      for (const p of next.players) {
        next = recordPlayerDrink(next, p.id, drink, { triggerUber: false });
      }
      let extraMsg = '';
      if (payload.lastPlayerId) {
        const lastP = getPlayerById(next, payload.lastPlayerId);
        if (lastP) {
          const extraDrink = applyIntensity(
            { tragos: 1, mediosVasos: 0, chupitos: 0 },
            intensity,
            { isRentOrCard: true, drinkPreset: preset }
          );
          next = recordPlayerDrink(next, lastP.id, extraDrink, { triggerUber: false });
          extraMsg = ` ${lastP.nombre} fue el último y bebe ${formatDrink(extraDrink, preset)} extra.`;
        }
      }
      next = addLog(
        next,
        `🍻 ¡Brindis grupal! Todos beben ${formatDrink(drink, preset)}.${extraMsg}`,
        'drink'
      );
      return advanceModalOrTurn(next);
    }

    case 'PARTY_CHALLENGE': {
      if (payload?.choice === 'drink_fallback') {
        const fallbackDrink = applyIntensity(
          card.fallbackDrink || { tragos: 2, mediosVasos: 0, chupitos: 0 },
          intensity,
          { isRentOrCard: true, drinkPreset: preset }
        );
        next = recordPlayerDrink(next, player.id, fallbackDrink);
        next = addLog(
          next,
          `🍺 ${player.nombre} pasó del reto "${card.title}" y bebió ${formatDrink(fallbackDrink, preset)}.`,
          'drink'
        );
      } else {
        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === player.id
              ? {
                  ...p,
                  estadisticas: {
                    ...p.estadisticas,
                    retosCompletados: (p.estadisticas?.retosCompletados || 0) + 1,
                  },
                }
              : p
          ),
        };
        next = addLog(
          next,
          `⚡ ${player.nombre} completó el reto de previa: "${card.title}".`,
          'card'
        );
      }
      return advanceModalOrTurn(next);
    }

    case 'CLAIM_RANDOM_FREE_PROPERTY': {
      let chosenId;
      if (payload?.propertyId !== undefined) {
        chosenId = payload.propertyId;
      } else if (payload?.chosenPropertyId !== undefined) {
        chosenId = payload.chosenPropertyId;
      } else if (modal && 'chosenPropertyId' in modal) {
        chosenId = modal.chosenPropertyId;
      } else {
        const freeIds = Object.entries(next.propertyStates)
          .filter(([, prop]) => prop.ownerId === null)
          .map(([id]) => Number(id));
        chosenId = freeIds.length > 0 ? freeIds[Math.floor(Math.random() * freeIds.length)] : null;
      }

      if (chosenId != null && next.propertyStates[chosenId]?.ownerId === null) {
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
          countFreeProperties(next) === 0
        ) {
          next = { ...next, suddenDeathTriggered: true };
          next = addLog(
            next,
            '⚡ ¡MUERTE SÚBITA ACTIVADA! No quedan propiedades libres. La partida termina al cerrar esta ronda.',
            'info'
          );
        }
      } else {
        next = addLog(next, '🎁 Herencia del tío lejano: no quedan propiedades libres en el tablero.', 'info');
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

/**
 * Creates a pending property trade proposal between two active players.
 */
export function proposeTrade(state, fromPlayerId, toPlayerId, fromPropIds = [], toPropIds = []) {
  if (!state || state.phase !== 'playing' || state.pendingTrade) return state;
  if (!fromPlayerId || !toPlayerId || fromPlayerId === toPlayerId) return state;

  const fromPlayer = getPlayerById(state, fromPlayerId);
  const toPlayer = getPlayerById(state, toPlayerId);
  if (
    !fromPlayer ||
    !toPlayer ||
    fromPlayer.id === state.abandonedPlayerId ||
    toPlayer.id === state.abandonedPlayerId
  ) {
    return state;
  }

  const cleanFromProps = Array.isArray(fromPropIds)
    ? [...new Set(fromPropIds.map(Number).filter((id) => Number.isInteger(id)))]
    : [];
  const cleanToProps = Array.isArray(toPropIds)
    ? [...new Set(toPropIds.map(Number).filter((id) => Number.isInteger(id)))]
    : [];

  if (cleanFromProps.length + cleanToProps.length === 0) return state;

  const validFrom = cleanFromProps.every(
    (id) => state.propertyStates?.[id]?.ownerId === fromPlayerId
  );
  const validTo = cleanToProps.every((id) => state.propertyStates?.[id]?.ownerId === toPlayerId);
  if (!validFrom || !validTo) return state;

  let next = {
    ...state,
    pendingTrade: {
      id: createModalId(),
      fromPlayerId,
      toPlayerId,
      fromPropIds: cleanFromProps,
      toPropIds: cleanToProps,
      createdAt: Date.now(),
    },
  };
  next = addLog(
    next,
    `📨 ${fromPlayer.nombre} propuso un intercambio a ${toPlayer.nombre}.`,
    'trade'
  );
  return next;
}

/**
 * Accepts or rejects/cancels an active pendingTrade.
 */
export function respondToTrade(state, actorPlayerId, accept) {
  const pending = state?.pendingTrade;
  if (!state || state.phase !== 'playing' || !pending || !actorPlayerId) return state;

  if (accept === true) {
    if (actorPlayerId !== pending.toPlayerId) return state;

    const validFrom = pending.fromPropIds.every(
      (id) => state.propertyStates?.[id]?.ownerId === pending.fromPlayerId
    );
    const validTo = pending.toPropIds.every(
      (id) => state.propertyStates?.[id]?.ownerId === pending.toPlayerId
    );
    if (!validFrom || !validTo) return state;

    const traded = executePropertyTrade(
      state,
      pending.fromPlayerId,
      pending.toPlayerId,
      pending.fromPropIds,
      pending.toPropIds
    );
    return {
      ...traded,
      pendingTrade: null,
    };
  }

  if (accept === false) {
    if (actorPlayerId !== pending.toPlayerId && actorPlayerId !== pending.fromPlayerId) {
      return state;
    }
    const actor = getPlayerById(state, actorPlayerId);
    const verb = actorPlayerId === pending.fromPlayerId ? 'canceló' : 'rechazó';
    let next = {
      ...state,
      pendingTrade: null,
    };
    next = addLog(
      next,
      `❌ ${actor?.nombre || 'Jugador'} ${verb} la propuesta de intercambio.`,
      'trade'
    );
    return next;
  }

  return state;
}

const STAT_KEY_MAP = {
  trago: 'tragos',
  tragos: 'tragos',
  medio_vaso: 'mediosVasos',
  mediosVasos: 'mediosVasos',
  chupito: 'chupitos',
  chupitos: 'chupitos',
};

export function adjustPlayerDrink(state, playerId, drinkType, delta) {
  const statKey = STAT_KEY_MAP[drinkType];
  if (!state || !statKey || !delta) return state;

  const player = getPlayerById(state, playerId);
  if (!player) return state;

  const currentVal = player.estadisticas?.[statKey] || 0;
  const nextVal = Math.max(0, currentVal + delta);
  if (nextVal === currentVal) return state;

  const preset = state.drinkPreset || 'clasico';
  const unitDrink =
    statKey === 'chupitos'
      ? { tragos: 0, mediosVasos: 0, chupitos: Math.abs(delta) }
      : statKey === 'mediosVasos'
        ? { tragos: 0, mediosVasos: Math.abs(delta), chupitos: 0 }
        : { tragos: Math.abs(delta), mediosVasos: 0, chupitos: 0 };

  const nextPlayers = state.players.map((p) => {
    if (p.id !== playerId) return p;
    const nextStats = {
      ...p.estadisticas,
      [statKey]: nextVal,
    };
    nextStats.alcoholPts = getDrinkAlcoholPoints(nextStats);
    return {
      ...p,
      estadisticas: nextStats,
    };
  });

  const sign = delta > 0 ? '+' : '-';
  const icon = delta > 0 ? '➕' : '➖';
  let next = { ...state, players: nextPlayers };
  next = addLog(
    next,
    `${icon} Ajuste manual: ${player.nombre} ${sign}${formatDrink(unitDrink, preset)}.`,
    'drink'
  );
  return next;
}

export function addManualDrink(state, playerId, drinkType) {
  return adjustPlayerDrink(state, playerId, drinkType, 1);
}

export function addManualDrinkStat(state, playerId, type) {
  return addManualDrink(state, playerId, type);
}

export function finishGameByAbandon(state, abandonedPlayerId) {
  const quitter = getPlayerById(state, abandonedPlayerId);
  let next = {
    ...state,
    phase: 'finished',
    finishReason: 'abandono',
    abandonedPlayerId,
    pendingTrade: null,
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
    pendingTrade: null,
    modalQueue: [],
    extraTurnPending: false,
    ultimoAvisoDobles: false,
  };
  next = addLog(next, '🏁 Partida finalizada manualmente. ¡A ver el Podio Final!', 'info');
  return next;
}
