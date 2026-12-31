import { BOARD_TILES, PLAYER_COLORS, UPGRADE_NAMES } from '../data/boardData.js';
import { getCardEffectiveDetails } from '../data/cardsData.js';
import { formatDrink, multiplyDrink } from './drinkEngine.js';
import {
  getPatrimonialScore,
  getPlayerAlcoholPoints,
  getPlayerUpgradeBreakdown,
} from './podiumCalculator.js';

const SHORT_TILE_LABELS = {
  0: 'SALIDA',
  1: 'Botellón',
  2: 'Comunidad',
  3: 'Pl. Banco',
  4: 'Imp. Hielo',
  5: 'Línea Noct.',
  6: 'Tapas',
  7: 'Suerte',
  8: 'Caña y Tapa',
  9: 'Terraza',
  10: 'CÁRCEL',
  11: 'Chupito',
  12: 'DJ',
  13: 'Previa',
  14: 'Cóctel',
  15: 'Taxi Madr.',
  16: 'Garito',
  17: 'Comunidad',
  18: 'Pub',
  19: 'Jarra',
  20: 'PARKING',
  21: 'Karaoke',
  22: 'Suerte',
  23: 'Pelea Gallos',
  24: 'Fiesta',
  25: 'Último Bus',
  26: 'Resaca',
  27: 'Reservados',
  28: 'Hielo',
  29: 'After',
  30: '¡CÁRCEL!',
  31: 'Sala VIP',
  32: 'Res. Oro',
  33: 'Comunidad',
  34: 'Discoteca',
  35: 'Uber Black',
  36: 'Suerte',
  37: 'Champagne',
  38: 'Imp. Lujo',
  39: 'Coma Etílico',
};

const EVENT_STYLES = {
  dice: {
    label: 'Tirada',
    tone: 'emerald',
    borderClass: 'border-l-[#2D8A56]',
    badgeClass: 'bg-[#2D8A56]/18 text-[#6EE7A0] border-[#2D8A56]/40',
  },
  card: {
    label: 'Carta',
    tone: 'chance',
    borderClass: 'border-l-[#D97736]',
    badgeClass: 'bg-[#D97736]/18 text-[#FDBA74] border-[#D97736]/40',
  },
  rent: {
    label: 'Alquiler',
    tone: 'danger',
    borderClass: 'border-l-[#E05252]',
    badgeClass: 'bg-[#E05252]/18 text-[#FCA5A5] border-[#E05252]/40',
  },
  buy: {
    label: 'Compra',
    tone: 'emerald',
    borderClass: 'border-l-[#2D8A56]',
    badgeClass: 'bg-[#2D8A56]/18 text-[#6EE7A0] border-[#2D8A56]/40',
  },
  upgrade: {
    label: 'Mejora',
    tone: 'brass',
    borderClass: 'border-l-[#E5A93C]',
    badgeClass: 'bg-[#E5A93C]/18 text-[#F5C76A] border-[#E5A93C]/40',
  },
  jail: {
    label: 'Calabozo',
    tone: 'danger',
    borderClass: 'border-l-[#E05252]',
    badgeClass: 'bg-[#E05252]/18 text-[#FCA5A5] border-[#E05252]/40',
  },
  tax: {
    label: 'Impuesto',
    tone: 'danger',
    borderClass: 'border-l-[#E05252]',
    badgeClass: 'bg-[#E05252]/18 text-[#FCA5A5] border-[#E05252]/40',
  },
  trade: {
    label: 'Trato',
    tone: 'brass',
    borderClass: 'border-l-[#E5A93C]',
    badgeClass: 'bg-[#E5A93C]/18 text-[#F5C76A] border-[#E5A93C]/40',
  },
  distribute: {
    label: 'Reparto',
    tone: 'chest',
    borderClass: 'border-l-[#3E8EDE]',
    badgeClass: 'bg-[#3E8EDE]/18 text-[#93C5FD] border-[#3E8EDE]/40',
  },
  challenge: {
    label: 'Reto',
    tone: 'brass',
    borderClass: 'border-l-[#E5A93C]',
    badgeClass: 'bg-[#E5A93C]/18 text-[#F5C76A] border-[#E5A93C]/40',
  },
  system: {
    label: 'Mesa',
    tone: 'neutral',
    borderClass: 'border-l-[rgba(236,231,218,0.28)]',
    badgeClass: 'bg-[#1E2621] text-[#B5B1A4] border-[rgba(236,231,218,0.14)]',
  },
};

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function buildDrinkFromType(drinkType, amount = 1) {
  const safeAmount = Math.max(0, Number(amount) || 0);
  if (drinkType === 'medio_vaso' || drinkType === 'mediosVasos') {
    return { tragos: 0, mediosVasos: safeAmount, chupitos: 0 };
  }
  if (drinkType === 'chupito' || drinkType === 'chupitos') {
    return { tragos: 0, mediosVasos: 0, chupitos: safeAmount };
  }
  return { tragos: safeAmount, mediosVasos: 0, chupitos: 0 };
}

function findPlayerById(gameState, playerId) {
  if (!playerId || !Array.isArray(gameState?.players)) return null;
  return gameState.players.find((p) => p.id === playerId) || null;
}

function mapInfoAccent(accent) {
  switch (accent) {
    case 'rose':
    case 'danger':
      return 'danger';
    case 'amber':
    case 'brass':
      return 'brass';
    case 'emerald':
      return 'emerald';
    case 'orange':
    case 'chance':
      return 'chance';
    case 'blue':
    case 'sky':
    case 'chest':
      return 'chest';
    default:
      return 'neutral';
  }
}

export function getShortTileLabel(tile) {
  if (!tile) return '';
  if (Object.prototype.hasOwnProperty.call(SHORT_TILE_LABELS, tile.id)) {
    return SHORT_TILE_LABELS[tile.id];
  }
  return tile.name || '';
}

export function classifyLogEvent(text) {
  const raw = typeof text === 'string' ? text : '';
  const lower = raw.toLowerCase();

  let category = 'system';

  if (/(reto|desaf[ií]o|duelo|super[oó] el reto|cumpli[oó] el reto|🎯|🎤)/i.test(raw)) {
    category = 'challenge';
  } else if (/(intercambio|intercambi[oó]|trato|📨|🤝)/i.test(raw)) {
    category = 'trade';
  } else if (
    /(c[aá]rcel|calabozo|fianza|detenid|redada|libre del calabozo|🔒|⛓|🚨)/i.test(raw)
  ) {
    category = 'jail';
  } else if (/(edific[oó]|mejor[oó]|garito|discoteca|sube a|🏗)/i.test(raw)) {
    category = 'upgrade';
  } else if (/(compr[oó]|adquiri[oó]|compra|herencia|se queda con|🏷)/i.test(raw)) {
    category = 'buy';
  } else if (/(alquiler|cobra|cobr[oó]|le toca pagar|paga a|debe beber)/i.test(lower)) {
    category = 'rent';
  } else if (/(impuesto|hacienda|multa|bote del parking|🧾)/i.test(raw)) {
    category = 'tax';
  } else if (/(reparte|reparti[oó]|repartir|parking gratuito|barra libre|brindis|🅿|🎁)/i.test(raw)) {
    category = 'distribute';
  } else if (/(suerte|comunidad|carta|tarjeta|rob[oó]|mazo|🃏|📦)/i.test(raw)) {
    category = 'card';
  } else if (/(dado|dados|tirada|sac[oó] un|dobles|avanz[oó]|retrocedi[oó]|🎲)/i.test(raw)) {
    category = 'dice';
  }

  return {
    category,
    ...EVENT_STYLES[category],
  };
}

export function getPlayerBoardSummary(gameState) {
  const players = gameState?.players;
  if (!Array.isArray(players) || players.length === 0) return [];

  const propertyStates = gameState.propertyStates || {};
  const currentIndex = gameState.currentPlayerIndex ?? 0;
  const abandonedPlayerId = gameState.abandonedPlayerId || null;

  const summaries = players.map((player, idx) => {
    const upgrades = getPlayerUpgradeBreakdown(player, propertyStates);
    const tile = BOARD_TILES[player.posicion] || null;
    const patrimonialScore = getPatrimonialScore(player, propertyStates);
    const alcoholPts = getPlayerAlcoholPoints(player);
    const tragosRepartidos = player.estadisticas?.tragosRepartidos || 0;
    const abandoned = Boolean(abandonedPlayerId && player.id === abandonedPlayerId);

    return {
      id: player.id,
      nombre: player.nombre,
      colorFicha: player.colorFicha,
      textColor: getTokenTextColor(player.colorFicha),
      posicion: player.posicion ?? 0,
      tileName: tile?.name || '',
      shortTileName: getShortTileLabel(tile),
      propertiesCount: player.propiedades?.length || 0,
      garitos: upgrades.garitos,
      discotecas: upgrades.discotecas,
      patrimonialScore,
      alcoholPts,
      tragosRepartidos,
      retosCompletados: player.estadisticas?.retosCompletados || 0,
      enCarcel: Boolean(player.enCarcel),
      turnosEnCarcel: player.turnosEnCarcel || 0,
      uberRondas: player.uberRondas || 0,
      saltarTurno: Boolean(player.saltarTurno),
      cartasSalirCarcel: player.cartasSalirCarcel || 0,
      abandoned,
      isCurrentTurn: idx === currentIndex,
      rank: 1,
    };
  });

  const ranked = [...summaries].sort((a, b) => {
    if (a.abandoned !== b.abandoned) return a.abandoned ? 1 : -1;
    if (b.patrimonialScore !== a.patrimonialScore) {
      return b.patrimonialScore - a.patrimonialScore;
    }
    if (b.tragosRepartidos !== a.tragosRepartidos) {
      return b.tragosRepartidos - a.tragosRepartidos;
    }
    return b.alcoholPts - a.alcoholPts;
  });

  const rankById = new Map();
  ranked.forEach((entry, index) => {
    rankById.set(entry.id, index + 1);
  });

  return summaries.map((entry) => ({
    ...entry,
    rank: rankById.get(entry.id) || 1,
  }));
}

export function getScreenSpotlight(gameState) {
  if (!gameState) {
    return {
      key: 'empty',
      type: 'idle',
      badge: 'En espera',
      accent: 'neutral',
      title: 'Esperando partida…',
      subtitle: '',
      detail: '',
      amountText: '',
      actorName: '',
      actorColor: '#E5A93C',
      dice: null,
      challenge: null,
    };
  }

  const players = gameState.players || [];
  const currentPlayer = players[gameState.currentPlayerIndex] || players[0] || null;
  const intensity = gameState.modoIntensidad || 'normal';
  const drinkPreset = gameState.drinkPreset || 'clasico';
  const modal = gameState.modalQueue?.[0] || null;

  // Priority 1: Active modal in resolution
  if (modal) {
    const baseKey = modal.id || `${modal.kind}_${modal.tileId ?? ''}_${modal.card?.id ?? ''}`;
    const tile = modal.tileId !== undefined && modal.tileId !== null ? BOARD_TILES[modal.tileId] : null;
    const actorName = currentPlayer?.nombre || '';
    const actorColor = currentPlayer?.colorFicha || '#E5A93C';

    if (modal.kind === 'card') {
      const card = modal.card || null;
      const isChallenge = card?.effect === 'PARTY_CHALLENGE';
      const deck = modal.deck || card?.deck || 'suerte';
      const details = getCardEffectiveDetails(card, intensity, drinkPreset);
      const badge = isChallenge
        ? 'Reto de previa'
        : deck === 'suerte'
          ? 'Suerte'
          : 'Caja de Comunidad';
      const accent = isChallenge ? 'brass' : deck === 'suerte' ? 'chance' : 'chest';

      return {
        key: `modal_card_${baseKey}`,
        type: 'card',
        badge,
        accent,
        title: card?.title || badge,
        subtitle: card?.text || '',
        detail:
          details.effectiveSummary && details.effectiveSummary !== card?.text
            ? details.effectiveSummary
            : details.badgeText || '',
        amountText: details.badgeText || '',
        actorName,
        actorColor,
        dice: null,
        challenge: isChallenge ? { title: card.title, text: card.text } : null,
      };
    }

    if (modal.kind === 'rent') {
      const owner = findPlayerById(gameState, modal.ownerId);
      const amountText = modal.drink
        ? formatDrink(modal.drink, drinkPreset, { withEmoji: false })
        : '';

      return {
        key: `modal_rent_${baseKey}`,
        type: 'rent',
        badge: 'Alquiler',
        accent: 'danger',
        title: tile?.name || 'Alquiler',
        subtitle: owner
          ? `${actorName} → ${owner.nombre}`
          : `${actorName} paga alquiler`,
        detail: Array.isArray(modal.details)
          ? modal.details.filter(Boolean).join(' · ')
          : (modal.details || ''),
        amountText,
        actorName,
        actorColor,
        dice: null,
        challenge: modal.rentChallenge || null,
      };
    }

    if (modal.kind === 'buy') {
      const amountText = modal.drink
        ? formatDrink(modal.drink, drinkPreset, { withEmoji: false })
        : '';

      return {
        key: `modal_buy_${baseKey}`,
        type: 'buy',
        badge: 'Propiedad libre',
        accent: 'emerald',
        title: tile?.name || 'Compra',
        subtitle: `${actorName} decide si se la queda`,
        detail: tile?.actionText || 'Compra bebiendo o deja la casilla libre.',
        amountText,
        actorName,
        actorColor,
        dice: null,
        challenge: null,
      };
    }

    if (modal.kind === 'upgrade') {
      const nextLevelName = UPGRADE_NAMES[modal.nextLevel] || 'Mejora';
      const amountText = modal.drink
        ? formatDrink(modal.drink, drinkPreset, { withEmoji: false })
        : '';

      return {
        key: `modal_upgrade_${baseKey}`,
        type: 'upgrade',
        badge: `Mejora · ${nextLevelName}`,
        accent: 'brass',
        title: tile?.name || 'Mejorar propiedad',
        subtitle: `${actorName} puede edificar ${nextLevelName}`,
        detail: 'Sube el alquiler de esta calle para el resto de la noche.',
        amountText,
        actorName,
        actorColor,
        dice: null,
        challenge: null,
      };
    }

    if (modal.kind === 'tax') {
      const amountText = modal.drink
        ? formatDrink(modal.drink, drinkPreset, { withEmoji: false })
        : '';

      return {
        key: `modal_tax_${baseKey}`,
        type: 'tax',
        badge: 'Impuesto',
        accent: 'danger',
        title: modal.title || tile?.name || 'Impuesto',
        subtitle: modal.description || `${actorName} paga impuesto a la banca`,
        detail: modal.potAdd ? `+${modal.potAdd} tragos al bote del Parking` : '',
        amountText,
        actorName,
        actorColor,
        dice: null,
        challenge: null,
      };
    }

    if (modal.kind === 'distribute') {
      const sourcePlayer = findPlayerById(gameState, modal.sourcePlayerId) || currentPlayer;
      const drinkObj = modal.unitDrink
        ? multiplyDrink(modal.unitDrink, modal.amount || 1)
        : buildDrinkFromType(modal.drinkType, modal.amount);
      const amountText = formatDrink(drinkObj, drinkPreset, { withEmoji: false });

      return {
        key: `modal_distribute_${baseKey}`,
        type: 'distribute',
        badge: modal.clearsParkingPot ? 'Bote Parking' : 'Reparto',
        accent: 'emerald',
        title: modal.title || 'Reparte tragos',
        subtitle: modal.subtitle || `${sourcePlayer?.nombre || 'Jugador'} elige quién bebe`,
        detail: '',
        amountText,
        actorName: sourcePlayer?.nombre || actorName,
        actorColor: sourcePlayer?.colorFicha || actorColor,
        dice: null,
        challenge: null,
      };
    }

    return {
      key: `modal_info_${baseKey}`,
      type: 'info',
      badge: tile ? `Casilla #${tile.id}` : 'Evento',
      accent: mapInfoAccent(modal.accent),
      title: modal.title || tile?.name || 'Aviso',
      subtitle: modal.message || modal.description || '',
      detail: modal.banner || '',
      amountText: '',
      actorName,
      actorColor,
      dice: null,
      challenge: null,
    };
  }

  // Priority 2: Pending trade proposal
  if (gameState.pendingTrade) {
    const trade = gameState.pendingTrade;
    const fromPlayer = findPlayerById(gameState, trade.fromPlayerId);
    const toPlayer = findPlayerById(gameState, trade.toPlayerId);
    const fromNames = (trade.fromPropIds || [])
      .map((id) => BOARD_TILES[id]?.name || `#${id}`)
      .join(', ');
    const toNames = (trade.toPropIds || [])
      .map((id) => BOARD_TILES[id]?.name || `#${id}`)
      .join(', ');
    const fromLabel = fromPlayer?.nombre || 'Jugador';
    const toLabel = toPlayer?.nombre || 'Jugador';

    return {
      key: `trade_${trade.id || trade.createdAt || 'active'}`,
      type: 'trade',
      badge: 'Intercambio',
      accent: 'brass',
      title: `${fromLabel} ↔ ${toLabel}`,
      subtitle: `${fromLabel} ofrece: ${fromNames || 'Nada'}`,
      detail: `Pide a cambio: ${toNames || 'Nada'}`,
      amountText: '',
      actorName: fromLabel,
      actorColor: fromPlayer?.colorFicha || '#E5A93C',
      dice: null,
      challenge: null,
    };
  }

  // Priority 3: Latest dice roll
  if (gameState.lastDiceRoll) {
    const roll = gameState.lastDiceRoll;
    const roller = findPlayerById(gameState, roll.playerId) || currentPlayer;
    const tile = roller ? BOARD_TILES[roller.posicion] : null;
    const esDobles = Boolean(roll.esDobles);

    return {
      key: `roll_${roll.rolledAt || `${roll.playerId}_${roll.total}_${gameState.turnCount}`}`,
      type: 'dice',
      badge: esDobles ? '¡DOBLES!' : 'Última tirada',
      accent: esDobles ? 'brass' : 'emerald',
      title: `${roller?.nombre || 'Jugador'} sacó un ${roll.total}`,
      subtitle: tile ? `Casilla #${tile.id}: ${tile.name}` : '',
      detail: esDobles ? 'Repite turno por sacar dobles.' : '',
      amountText: '',
      actorName: roller?.nombre || '',
      actorColor: roller?.colorFicha || '#E5A93C',
      dice: {
        d1: Number.isInteger(roll.d1) && roll.d1 >= 1 && roll.d1 <= 6 ? roll.d1 : null,
        d2: Number.isInteger(roll.d2) && roll.d2 >= 1 && roll.d2 <= 6 ? roll.d2 : null,
        total: roll.total,
        esDobles,
      },
      challenge: null,
    };
  }

  // Fallback: Waiting for next action
  const currentTile = currentPlayer ? BOARD_TILES[currentPlayer.posicion] : null;
  const latestLog = gameState.logs?.[0] || null;

  return {
    key: `idle_${gameState.turnCount}_${currentPlayer?.id || 'none'}`,
    type: 'idle',
    badge: 'En espera',
    accent: 'neutral',
    title: currentPlayer ? `Turno de ${currentPlayer.nombre}` : 'En espera',
    subtitle: currentTile ? `Casilla #${currentTile.id}: ${currentTile.name}` : '',
    detail: latestLog?.text || 'Esperando la próxima tirada…',
    amountText: '',
    actorName: currentPlayer?.nombre || '',
    actorColor: currentPlayer?.colorFicha || '#E5A93C',
    dice: null,
    challenge: null,
  };
}
