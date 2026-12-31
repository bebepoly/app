import { getDrinkAlcoholPoints } from './drinkEngine.js';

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
 * tragos * 1 + mediosVasos * 3 + chupitos * 4
 */
export function getPlayerAlcoholPoints(player) {
  return getDrinkAlcoholPoints(player?.estadisticas);
}

/**
 * Interacción total ("El Tibio"):
 * propiedades.length + totalMejoras + totalAlcoholBebidoPts + tragosRepartidos + retosCompletados * 2
 */
export function getPlayerTotalInteraction(player, propertyStates) {
  return (
    getPatrimonialScore(player, propertyStates) +
    getPlayerAlcoholPoints(player) +
    (player.estadisticas?.tragosRepartidos || 0) +
    (player.estadisticas?.retosCompletados || 0) * 2
  );
}

export function computeFinalPodium(state) {
  const enriched = state.players.map((player) => {
    const upgrades = getPlayerUpgradeBreakdown(player, state.propertyStates);
    const patrimonialScore = getPatrimonialScore(player, state.propertyStates);
    const alcoholPts = getPlayerAlcoholPoints(player);
    const tragosRepartidos = player.estadisticas?.tragosRepartidos || 0;
    const retosCompletados = player.estadisticas?.retosCompletados || 0;
    const totalInteraction = getPlayerTotalInteraction(player, state.propertyStates);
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
      retosCompletados,
      totalInteraction,
      isAbandoned,
    };
  });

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

  const activePlayers = rankedPlayers.filter((e) => !e.isAbandoned);
  let winners = [];
  let tieBreakReason = 'none';

  if (activePlayers.length > 0) {
    const top = activePlayers[0];
    const tiedOnPatrimony = activePlayers.filter(
      (e) => e.patrimonialScore === top.patrimonialScore
    );

    if (tiedOnPatrimony.length === 1) {
      winners = [top];
      tieBreakReason = 'none';
    } else {
      const tiedOnRepartidos = tiedOnPatrimony.filter(
        (e) => e.tragosRepartidos === top.tragosRepartidos
      );
      if (tiedOnRepartidos.length === 1) {
        winners = [top];
        tieBreakReason = 'repartidos';
      } else {
        const tiedOnAlcohol = tiedOnRepartidos.filter((e) => e.alcoholPts === top.alcoholPts);
        if (tiedOnAlcohol.length === 1) {
          winners = [top];
          tieBreakReason = 'alcohol';
        } else {
          winners = tiedOnAlcohol;
          tieBreakReason = 'empate_total';
        }
      }
    }
  }

  const winner = winners[0] || rankedPlayers[0] || null;
  const isAbsoluteTie = winners.length > 1;
  const wonByTieBreaker = tieBreakReason === 'repartidos' || tieBreakReason === 'alcohol';
  const abandonedEntry = enriched.find((e) => e.isAbandoned) || null;

  // 1. El Perdido: max alcoholPts (tie-break: more chupitos, then mediosVasos)
  const elPerdido = [...enriched].sort((a, b) => {
    if (b.alcoholPts !== a.alcoholPts) return b.alcoholPts - a.alcoholPts;
    if ((b.player.estadisticas?.chupitos || 0) !== (a.player.estadisticas?.chupitos || 0)) {
      return (b.player.estadisticas?.chupitos || 0) - (a.player.estadisticas?.chupitos || 0);
    }
    return (b.player.estadisticas?.mediosVasos || 0) - (a.player.estadisticas?.mediosVasos || 0);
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
    state.finishReason === 'rondas_completadas' || state.finishReason === 'muerte_subita';

  return {
    rankedPlayers,
    winners,
    winner,
    isAbsoluteTie,
    tieBreakReason,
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
