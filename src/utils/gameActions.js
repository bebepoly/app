import {
  adjustPlayerDrink,
  advanceModalOrTurn,
  finishGameByAbandon,
  finishGameManually,
  getPlayerById,
  getUpgradeEligibility,
  payBailBeforeRoll,
  proposeTrade,
  resolveBuyProperty,
  resolveCardAction,
  resolveDistributeDrinks,
  resolvePayRent,
  resolveTax,
  resolveUpgradeProperty,
  respondToTrade,
  setCardPendingTarget,
  submitPhysicalDiceRoll,
  upgradePropertyManually,
  useJailFreeCardBeforeRoll,
} from './gameEngine.js';

function ok(state) {
  return { ok: true, state };
}

function fail(error) {
  return { ok: false, error };
}

const VALID_DRINK_TYPES = new Set([
  'trago',
  'tragos',
  'medio_vaso',
  'mediosVasos',
  'chupito',
  'chupitos',
]);

function isActivePlayer(state, playerId) {
  if (!playerId || !state) return false;
  const player = getPlayerById(state, playerId);
  return Boolean(player && player.id !== state.abandonedPlayerId);
}

function validateTurnActionPreconditions(state, actorPlayerId) {
  const currentPlayer = state.players?.[state.currentPlayerIndex];
  if (!currentPlayer || actorPlayerId !== currentPlayer.id) {
    return 'No es tu turno.';
  }
  if (Array.isArray(state.modalQueue) && state.modalQueue.length > 0) {
    return 'Hay una acción pendiente por resolver antes de continuar.';
  }
  return null;
}

function validateDistribution(state, modal, distribution) {
  if (!distribution || typeof distribution !== 'object' || Array.isArray(distribution)) {
    return 'Debes indicar cómo repartir los tragos.';
  }

  let total = 0;
  let nonZeroTargets = 0;
  for (const [targetId, rawAmount] of Object.entries(distribution)) {
    if (!Number.isInteger(rawAmount) || rawAmount < 0) {
      return 'Las cantidades a repartir deben ser enteros positivos.';
    }
    if (rawAmount === 0) continue;
    if (!isActivePlayer(state, targetId)) {
      return 'Uno de los jugadores seleccionados no es válido.';
    }
    total += rawAmount;
    nonZeroTargets += 1;
  }

  if (total !== modal.amount) {
    return `Debes repartir exactamente ${modal.amount} unidades.`;
  }
  if (modal.mode === 'single_target' && nonZeroTargets !== 1) {
    return 'Debes elegir exactamente a 1 jugador.';
  }
  if (modal.mode === 'two_targets' && modal.amount >= 2 && nonZeroTargets !== 2) {
    return 'Debes elegir exactamente a 2 jugadores.';
  }
  return null;
}

/**
 * Pure, authoritative game action dispatcher.
 * Enforces strict turn and modal ownership without any host referee override.
 */
export function applyGameAction(state, action, actorPlayerId, options = {}) {
  if (!state || typeof state !== 'object') {
    return fail('Estado de partida inválido.');
  }
  if (!action || typeof action.type !== 'string') {
    return fail('Acción inválida.');
  }
  const canFinishAsHost =
    action.type === 'FINISH_GAME' && options.isHost === true && actorPlayerId == null;
  if (!canFinishAsHost && !isActivePlayer(state, actorPlayerId)) {
    return fail('El jugador no pertenece o no está activo en la partida.');
  }
  if (state.phase !== 'playing') {
    return fail('La partida ya ha finalizado.');
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  const activeModal = state.modalQueue?.[0] || null;
  const now = typeof options.now === 'number' ? options.now : Date.now();

  switch (action.type) {
    case 'SUBMIT_DICE': {
      const turnErr = validateTurnActionPreconditions(state, actorPlayerId);
      if (turnErr) return fail(turnErr);
      if (state.diceMode === 'digital') {
        return fail('Esta sala usa dados digitales del servidor.');
      }

      const { total, esDobles, diceValues } = action;
      if (!Number.isInteger(total) || total < 2 || total > 12) {
        return fail('La tirada debe estar entre 2 y 12.');
      }

      const safeDobles = total % 2 === 0 ? Boolean(esDobles) : false;
      const d1 = Number.isInteger(diceValues?.[0]) ? diceValues[0] : null;
      const d2 = Number.isInteger(diceValues?.[1]) ? diceValues[1] : null;
      const next = submitPhysicalDiceRoll(state, total, safeDobles);

      return ok({
        ...next,
        lastDiceRoll: {
          d1,
          d2,
          total,
          esDobles: safeDobles,
          playerId: currentPlayer.id,
          rolledAt: now,
        },
      });
    }

    case 'ROLL_DIGITAL_DICE': {
      const turnErr = validateTurnActionPreconditions(state, actorPlayerId);
      if (turnErr) return fail(turnErr);
      if (state.diceMode !== 'digital') {
        return fail('Los dados digitales no están habilitados en esta partida.');
      }

      const { d1, d2 } = action;
      if (
        !Number.isInteger(d1) ||
        d1 < 1 ||
        d1 > 6 ||
        !Number.isInteger(d2) ||
        d2 < 1 ||
        d2 > 6
      ) {
        return fail('Valores de dados digitales inválidos.');
      }

      const total = d1 + d2;
      const esDobles = d1 === d2;
      const next = submitPhysicalDiceRoll(state, total, esDobles);

      return ok({
        ...next,
        lastDiceRoll: {
          d1,
          d2,
          total,
          esDobles,
          playerId: currentPlayer.id,
          rolledAt: now,
        },
      });
    }

    case 'PAY_BAIL': {
      const turnErr = validateTurnActionPreconditions(state, actorPlayerId);
      if (turnErr) return fail(turnErr);
      if (!currentPlayer.enCarcel) {
        return fail('No estás en la cárcel.');
      }
      return ok(payBailBeforeRoll(state));
    }

    case 'USE_JAIL_FREE_CARD': {
      const turnErr = validateTurnActionPreconditions(state, actorPlayerId);
      if (turnErr) return fail(turnErr);
      if (!currentPlayer.enCarcel || (currentPlayer.cartasSalirCarcel || 0) <= 0) {
        return fail('No puedes usar la carta para salir de la cárcel ahora.');
      }
      return ok(useJailFreeCardBeforeRoll(state));
    }

    case 'RESOLVE_BUY': {
      if (!activeModal || activeModal.kind !== 'buy') {
        return fail('No hay compra pendiente por resolver.');
      }
      const ownerActor = activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== ownerActor) {
        return fail('Solo el jugador de la casilla puede decidir la compra.');
      }
      return ok(
        resolveBuyProperty(state, activeModal.tileId, activeModal.drink, Boolean(action.accept))
      );
    }

    case 'RESOLVE_UPGRADE': {
      if (!activeModal || activeModal.kind !== 'upgrade') {
        return fail('No hay mejora pendiente por resolver.');
      }
      const ownerActor = activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== ownerActor) {
        return fail('Solo el jugador de la casilla puede decidir la mejora.');
      }
      return ok(
        resolveUpgradeProperty(
          state,
          activeModal.tileId,
          activeModal.nextLevel,
          activeModal.drink,
          Boolean(action.accept)
        )
      );
    }

    case 'RESOLVE_RENT': {
      if (!activeModal || activeModal.kind !== 'rent') {
        return fail('No hay alquiler pendiente por resolver.');
      }
      const ownerActor = activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== ownerActor) {
        return fail('Solo el jugador afectado puede confirmar el alquiler.');
      }
      const paymentMode = action.paymentMode === undefined ? 'drink' : action.paymentMode;
      if (paymentMode !== 'drink' && paymentMode !== 'challenge') {
        return fail('Modo de pago de alquiler inválido.');
      }
      if (
        paymentMode === 'challenge' &&
        (state.modoIntensidad !== 'suave' || !activeModal.rentChallenge)
      ) {
        return fail('Solo puedes pagar el alquiler con reto en modo Suave.');
      }
      return ok(
        resolvePayRent(state, activeModal.tileId, activeModal.ownerId, activeModal.drink, {
          paymentMode,
        })
      );
    }

    case 'RESOLVE_TAX': {
      if (!activeModal || activeModal.kind !== 'tax') {
        return fail('No hay impuesto pendiente por resolver.');
      }
      const ownerActor = activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== ownerActor) {
        return fail('Solo el jugador afectado puede confirmar el impuesto.');
      }
      return ok(resolveTax(state, activeModal.tileId, activeModal.drink, activeModal.potAdd));
    }

    case 'RESOLVE_INFO': {
      if (!activeModal || activeModal.kind !== 'info') {
        return fail('No hay aviso pendiente por cerrar.');
      }
      const ownerActor = activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== ownerActor) {
        return fail('Solo el jugador correspondiente puede cerrar este aviso.');
      }
      return ok(advanceModalOrTurn(state));
    }

    case 'RESOLVE_DISTRIBUTE': {
      if (!activeModal || activeModal.kind !== 'distribute') {
        return fail('No hay reparto de tragos pendiente.');
      }
      const distributorId =
        activeModal.sourcePlayerId ?? activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== distributorId) {
        return fail('Solo quien reparte los tragos puede confirmar esta acción.');
      }

      const distribution = action.distribution ?? action.allocations;
      const distErr = validateDistribution(state, activeModal, distribution);
      if (distErr) return fail(distErr);

      return ok(resolveDistributeDrinks(state, activeModal, distribution));
    }

    case 'CHOOSE_C5_TARGET': {
      if (
        !activeModal ||
        activeModal.kind !== 'card' ||
        activeModal.card?.id !== 'C5' ||
        activeModal.awaitingTargetPlayerId
      ) {
        return fail('No hay selección de objetivo pendiente para Concurso de chupitos.');
      }

      const modalOwnerId = activeModal.playerId ?? currentPlayer?.id;
      if (actorPlayerId !== modalOwnerId) {
        return fail('Solo el jugador de turno puede elegir el objetivo.');
      }

      const { targetId } = action;
      if (!isActivePlayer(state, targetId) || targetId === actorPlayerId) {
        return fail('Debes elegir a otro jugador activo válido.');
      }

      return ok(setCardPendingTarget(state, targetId));
    }

    case 'RESOLVE_CARD': {
      if (!activeModal || activeModal.kind !== 'card') {
        return fail('No hay carta pendiente por resolver.');
      }

      const modalOwnerId = activeModal.playerId ?? currentPlayer?.id;
      const incomingPayload =
        action.payload && typeof action.payload === 'object' ? action.payload : {};

      if (activeModal.card?.id === 'C5' && activeModal.awaitingTargetPlayerId) {
        if (actorPlayerId !== activeModal.awaitingTargetPlayerId) {
          return fail('Solo el jugador retado puede responder al concurso de chupitos.');
        }
        const safePayload = {
          ...incomingPayload,
          targetId: activeModal.awaitingTargetPlayerId,
        };
        if (safePayload.refusalPropertyId != null) {
          if (
            state.propertyStates?.[safePayload.refusalPropertyId]?.ownerId !== actorPlayerId
          ) {
            return fail('La propiedad cedida no te pertenece.');
          }
        }
        return ok(resolveCardAction(state, activeModal, safePayload));
      }

      if (actorPlayerId !== modalOwnerId) {
        return fail('Solo el jugador que robó la carta puede resolverla.');
      }

      if (
        activeModal.card?.effect === 'PARTY_CHALLENGE' &&
        incomingPayload.choice !== undefined &&
        incomingPayload.choice !== 'complete_challenge' &&
        incomingPayload.choice !== 'drink_fallback'
      ) {
        return fail('Opción inválida para reto de previa.');
      }

      if (
        activeModal.card?.id === 'C5' &&
        incomingPayload.refusalPropertyId != null &&
        state.propertyStates?.[incomingPayload.refusalPropertyId]?.ownerId !==
          incomingPayload.targetId
      ) {
        return fail('La propiedad cedida no pertenece al jugador objetivo.');
      }

      return ok(resolveCardAction(state, activeModal, incomingPayload));
    }

    case 'UPGRADE_OWNED_PROPERTY': {
      const turnErr = validateTurnActionPreconditions(state, actorPlayerId);
      if (turnErr) return fail(turnErr);

      const { tileId } = action;
      if (!Number.isInteger(tileId)) {
        return fail('Casilla inválida.');
      }
      if (state.propertyStates?.[tileId]?.ownerId !== actorPlayerId) {
        return fail('Solo el dueño de la calle puede mejorarla.');
      }

      const eligibility = getUpgradeEligibility(state, actorPlayerId, tileId);
      if (!eligibility.canUpgrade) {
        if (eligibility.reason === 'requires_monopoly') {
          return fail(
            `En Coma Etílico necesitas todas las calles del grupo ${eligibility.groupLabel} para edificar.`
          );
        }
        if (eligibility.reason === 'max_level') {
          return fail('Esta calle ya está al nivel máximo (Discoteca).');
        }
        return fail('Esta propiedad no se puede mejorar.');
      }

      return ok(upgradePropertyManually(state, tileId));
    }

    case 'PROPOSE_TRADE': {
      if (state.pendingTrade) {
        return fail('Ya hay un intercambio pendiente en curso.');
      }

      const { toPlayerId, fromPropIds = [], toPropIds = [] } = action;
      if (!isActivePlayer(state, toPlayerId) || toPlayerId === actorPlayerId) {
        return fail('Destinatario de intercambio inválido.');
      }

      const cleanFrom = Array.isArray(fromPropIds)
        ? [...new Set(fromPropIds.map(Number).filter(Number.isInteger))]
        : [];
      const cleanTo = Array.isArray(toPropIds)
        ? [...new Set(toPropIds.map(Number).filter(Number.isInteger))]
        : [];

      if (cleanFrom.length + cleanTo.length === 0) {
        return fail('El intercambio debe incluir al menos una propiedad.');
      }

      const allFromOwned = cleanFrom.every(
        (id) => state.propertyStates?.[id]?.ownerId === actorPlayerId
      );
      const allToOwned = cleanTo.every(
        (id) => state.propertyStates?.[id]?.ownerId === toPlayerId
      );
      if (!allFromOwned || !allToOwned) {
        return fail('Alguna propiedad ya no pertenece a su supuesto dueño.');
      }

      return ok(proposeTrade(state, actorPlayerId, toPlayerId, cleanFrom, cleanTo));
    }

    case 'RESPOND_TRADE': {
      const pending = state.pendingTrade;
      if (!pending) {
        return fail('No hay ninguna propuesta de intercambio activa.');
      }
      if (typeof action.accept !== 'boolean') {
        return fail('Debes indicar si aceptas o rechazas el intercambio.');
      }

      if (action.accept) {
        if (actorPlayerId !== pending.toPlayerId) {
          return fail('Solo el destinatario puede aceptar el intercambio.');
        }
        const allFromOwned = pending.fromPropIds.every(
          (id) => state.propertyStates?.[id]?.ownerId === pending.fromPlayerId
        );
        const allToOwned = pending.toPropIds.every(
          (id) => state.propertyStates?.[id]?.ownerId === pending.toPlayerId
        );
        if (!allFromOwned || !allToOwned) {
          return fail('Las propiedades del intercambio han cambiado de dueño.');
        }
        return ok(respondToTrade(state, actorPlayerId, true));
      }

      if (actorPlayerId !== pending.toPlayerId && actorPlayerId !== pending.fromPlayerId) {
        return fail('No tienes permiso para cancelar o rechazar este intercambio.');
      }
      return ok(respondToTrade(state, actorPlayerId, false));
    }

    case 'ADJUST_DRINK': {
      if (actorPlayerId !== action.playerId) {
        return fail('Solo puedes ajustar tu propio contador de bebidas.');
      }
      if (!VALID_DRINK_TYPES.has(action.drinkType)) {
        return fail('Tipo de bebida inválido.');
      }
      if (!Number.isInteger(action.delta) || action.delta === 0) {
        return fail('Delta inválido.');
      }
      const next = adjustPlayerDrink(state, action.playerId, action.drinkType, action.delta);
      if (next === state) {
        return fail('El contador no puede bajar de 0.');
      }
      return ok(next);
    }

    case 'ABANDON_SELF': {
      if (actorPlayerId !== action.playerId) {
        return fail('Solo puedes abandonar por ti mismo.');
      }
      return ok(finishGameByAbandon(state, actorPlayerId));
    }

    case 'FINISH_GAME': {
      if (options.isHost !== true) {
        return fail('Solo el anfitrión de la sala puede finalizar la partida manualmente.');
      }
      return ok(finishGameManually(state));
    }

    default:
      return fail(`Acción desconocida: ${action.type}`);
  }
}
