import { describe, expect, it } from 'vitest';
import { PLAYER_COLORS } from '../../data/boardData.js';
import { getCardById } from '../../data/cardsData.js';
import { applyGameAction } from '../gameActions.js';
import {
  createNewGame,
  sendPlayerToJail,
  validateGameState,
} from '../gameEngine.js';

function makePlayers(count = 3) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p_${idx + 1}`,
    nombre: `Jugador ${idx + 1}`,
    colorFicha: PLAYER_COLORS[idx].hex,
  }));
}

function giveProps(state, playerIndex, tileIds) {
  const playerId = state.players[playerIndex].id;
  const nextProps = { ...state.propertyStates };
  for (const id of tileIds) {
    nextProps[id] = { ownerId: playerId, level: 0 };
  }
  const nextPlayers = state.players.map((p, i) =>
    i === playerIndex ? { ...p, propiedades: [...new Set([...p.propiedades, ...tileIds])] } : p
  );
  return { ...state, propertyStates: nextProps, players: nextPlayers };
}

describe('gameActions & Phase 2 engine extensions', () => {
  it('initializes diceMode, lastDiceRoll, pendingTrade and preserves backwards compatibility in validateGameState', () => {
    const physical = createNewGame(makePlayers(2));
    expect(physical.diceMode).toBe('physical');
    expect(physical.lastDiceRoll).toBeNull();
    expect(physical.pendingTrade).toBeNull();
    expect(physical.players.map((p) => p.id)).toEqual(['p_1', 'p_2']);

    const digital = createNewGame(makePlayers(2), 'normal', { mode: 'rondas', maxRounds: 10 }, 'clasico', 'digital');
    expect(digital.diceMode).toBe('digital');

    const legacyState = { ...physical };
    delete legacyState.diceMode;
    delete legacyState.lastDiceRoll;
    delete legacyState.pendingTrade;
    const validated = validateGameState(legacyState);
    expect(validated.diceMode).toBe('physical');
    expect(validated.lastDiceRoll).toBeNull();
    expect(validated.pendingTrade).toBeNull();
  });

  it('strictly enforces turn ownership and forbids host referee overrides', () => {
    const state = createNewGame(makePlayers(3));
    const [p1, p2] = state.players;

    // P2 (even with isHost: true) cannot roll on P1's turn
    const resSubmit = applyGameAction(
      state,
      { type: 'SUBMIT_DICE', total: 7, esDobles: false, diceValues: [3, 4] },
      p2.id,
      { isHost: true }
    );
    expect(resSubmit.ok).toBe(false);

    // Digital dice also blocked for non-turn player even if isHost: true
    const digitalState = createNewGame(makePlayers(3), 'normal', { mode: 'rondas', maxRounds: 10 }, 'clasico', 'digital');
    const resDigital = applyGameAction(
      digitalState,
      { type: 'ROLL_DIGITAL_DICE', d1: 2, d2: 4 },
      p2.id,
      { isHost: true }
    );
    expect(resDigital.ok).toBe(false);

    // PAY_BAIL blocked for non-turn player even if isHost: true
    const jailed = sendPlayerToJail(state, p1.id, 'test');
    const resBail = applyGameAction(jailed, { type: 'PAY_BAIL' }, p2.id, { isHost: true });
    expect(resBail.ok).toBe(false);

    // Modal resolution blocked for non-owner even if isHost: true
    const rolled = applyGameAction(
      state,
      { type: 'SUBMIT_DICE', total: 1, esDobles: false },
      p1.id
    );
    expect(rolled.ok).toBe(false); // total=1 invalid
    const validRoll = applyGameAction(
      state,
      { type: 'SUBMIT_DICE', total: 3, esDobles: false, diceValues: [1, 2] },
      p1.id
    );
    expect(validRoll.ok).toBe(true);
    expect(validRoll.state.modalQueue[0].kind).toBe('buy');

    const stealBuy = applyGameAction(
      validRoll.state,
      { type: 'RESOLVE_BUY', accept: true },
      p2.id,
      { isHost: true }
    );
    expect(stealBuy.ok).toBe(false);
  });

  it('ROLL_DIGITAL_DICE only works when diceMode === "digital", updates lastDiceRoll, and moves token', () => {
    const physical = createNewGame(makePlayers(2));
    const p1 = physical.players[0];
    expect(
      applyGameAction(physical, { type: 'ROLL_DIGITAL_DICE', d1: 3, d2: 4 }, p1.id).ok
    ).toBe(false);

    const digital = createNewGame(
      makePlayers(2),
      'normal',
      { mode: 'rondas', maxRounds: 10 },
      'clasico',
      'digital'
    );
    // Physical submit blocked in digital mode
    expect(
      applyGameAction(digital, { type: 'SUBMIT_DICE', total: 6, esDobles: false }, p1.id).ok
    ).toBe(false);

    const rolled = applyGameAction(
      digital,
      { type: 'ROLL_DIGITAL_DICE', d1: 4, d2: 4 },
      p1.id,
      { now: 123456 }
    );
    expect(rolled.ok).toBe(true);
    expect(rolled.state.players[0].posicion).toBe(8);
    expect(rolled.state.lastDiceRoll).toEqual({
      d1: 4,
      d2: 4,
      total: 8,
      esDobles: true,
      playerId: p1.id,
      rolledAt: 123456,
    });
  });

  it('supports interactive 2-step C5 resolution where only the target can answer', () => {
    let state = createNewGame(makePlayers(3));
    const [p1, p2, p3] = state.players;
    const c5 = getCardById('comunidad', 'C5');
    state = giveProps(state, 1, [1]);
    state = {
      ...state,
      modalQueue: [
        { id: 'm_c5', kind: 'card', tileId: 2, deck: 'comunidad', card: c5, rollValue: 2 },
      ],
    };

    // P2 cannot choose target
    expect(
      applyGameAction(state, { type: 'CHOOSE_C5_TARGET', targetId: p3.id }, p2.id).ok
    ).toBe(false);

    // P1 cannot choose self
    expect(
      applyGameAction(state, { type: 'CHOOSE_C5_TARGET', targetId: p1.id }, p1.id).ok
    ).toBe(false);

    // P1 chooses P2
    const step1 = applyGameAction(
      state,
      { type: 'CHOOSE_C5_TARGET', targetId: p2.id },
      p1.id
    );
    expect(step1.ok).toBe(true);
    expect(step1.state.modalQueue[0].awaitingTargetPlayerId).toBe(p2.id);

    // P1 (even with isHost: true) CANNOT resolve C5 once awaitingTargetPlayerId is set
    expect(
      applyGameAction(
        step1.state,
        { type: 'RESOLVE_CARD', payload: { refusalPropertyId: 1 } },
        p1.id,
        { isHost: true }
      ).ok
    ).toBe(false);

    // P3 cannot resolve either
    expect(
      applyGameAction(step1.state, { type: 'RESOLVE_CARD', payload: {} }, p3.id).ok
    ).toBe(false);

    // P2 resolves by ceding property 1 (targetId is enforced by dispatcher)
    const step2 = applyGameAction(
      step1.state,
      { type: 'RESOLVE_CARD', payload: { targetId: p3.id, refusalPropertyId: 1 } },
      p2.id
    );
    expect(step2.ok).toBe(true);
    expect(step2.state.propertyStates[1].ownerId).toBe(p1.id);
    expect(step2.state.modalQueue).toHaveLength(0);
    expect(step2.state.currentPlayerIndex).toBe(1);
  });

  it('handles PROPOSE_TRADE and RESPOND_TRADE permissions and atomic transfer', () => {
    let state = createNewGame(makePlayers(3));
    const [p1, p2, p3] = state.players;
    state = giveProps(state, 0, [1]);
    state = giveProps(state, 1, [3]);

    // Non-owner property fails
    expect(
      applyGameAction(
        state,
        { type: 'PROPOSE_TRADE', toPlayerId: p2.id, fromPropIds: [3], toPropIds: [1] },
        p1.id
      ).ok
    ).toBe(false);

    // P1 proposes valid trade to P2
    const proposed = applyGameAction(
      state,
      { type: 'PROPOSE_TRADE', toPlayerId: p2.id, fromPropIds: [1], toPropIds: [3] },
      p1.id
    );
    expect(proposed.ok).toBe(true);
    expect(proposed.state.pendingTrade).toMatchObject({
      fromPlayerId: p1.id,
      toPlayerId: p2.id,
      fromPropIds: [1],
      toPropIds: [3],
    });

    // P1 cannot accept own proposal
    expect(
      applyGameAction(proposed.state, { type: 'RESPOND_TRADE', accept: true }, p1.id).ok
    ).toBe(false);

    // P3 cannot reject or accept
    expect(
      applyGameAction(proposed.state, { type: 'RESPOND_TRADE', accept: false }, p3.id).ok
    ).toBe(false);

    // P1 can cancel (accept: false)
    const cancelled = applyGameAction(
      proposed.state,
      { type: 'RESPOND_TRADE', accept: false },
      p1.id
    );
    expect(cancelled.ok).toBe(true);
    expect(cancelled.state.pendingTrade).toBeNull();
    expect(cancelled.state.propertyStates[1].ownerId).toBe(p1.id);

    // Propose again and P2 accepts -> atomic swap
    const proposed2 = applyGameAction(
      cancelled.state,
      { type: 'PROPOSE_TRADE', toPlayerId: p2.id, fromPropIds: [1], toPropIds: [3] },
      p1.id
    );
    const accepted = applyGameAction(
      proposed2.state,
      { type: 'RESPOND_TRADE', accept: true },
      p2.id
    );
    expect(accepted.ok).toBe(true);
    expect(accepted.state.pendingTrade).toBeNull();
    expect(accepted.state.propertyStates[1].ownerId).toBe(p2.id);
    expect(accepted.state.propertyStates[3].ownerId).toBe(p1.id);
  });

  it('restricts ADJUST_DRINK and ABANDON_SELF strictly to own actorPlayerId', () => {
    const state = createNewGame(makePlayers(2));
    const [p1, p2] = state.players;

    expect(
      applyGameAction(
        state,
        { type: 'ADJUST_DRINK', playerId: p2.id, drinkType: 'trago', delta: 1 },
        p1.id,
        { isHost: true }
      ).ok
    ).toBe(false);

    const ownDrink = applyGameAction(
      state,
      { type: 'ADJUST_DRINK', playerId: p1.id, drinkType: 'trago', delta: 1 },
      p1.id
    );
    expect(ownDrink.ok).toBe(true);
    expect(ownDrink.state.players[0].estadisticas.tragos).toBe(1);

    expect(
      applyGameAction(state, { type: 'ABANDON_SELF', playerId: p2.id }, p1.id, {
        isHost: true,
      }).ok
    ).toBe(false);

    const selfAbandon = applyGameAction(
      state,
      { type: 'ABANDON_SELF', playerId: p1.id },
      p1.id
    );
    expect(selfAbandon.ok).toBe(true);
    expect(selfAbandon.state.phase).toBe('finished');
    expect(selfAbandon.state.finishReason).toBe('abandono');
    expect(selfAbandon.state.abandonedPlayerId).toBe(p1.id);
  });

  it('enforces UPGRADE_OWNED_PROPERTY ownership, turn lock, and Coma Etílico monopoly rule', () => {
    let normal = createNewGame(makePlayers(2), 'normal', { mode: 'rondas', maxRounds: 10 });
    normal = giveProps(normal, 0, [1]);
    normal = giveProps(normal, 1, [3]);
    const [p1, p2] = normal.players;

    // P2 cannot upgrade their own street during P1's turn (matching upgradePropertyManually)
    expect(
      applyGameAction(normal, { type: 'UPGRADE_OWNED_PROPERTY', tileId: 3 }, p2.id).ok
    ).toBe(false);

    // P1 cannot upgrade P2's street
    expect(
      applyGameAction(normal, { type: 'UPGRADE_OWNED_PROPERTY', tileId: 3 }, p1.id).ok
    ).toBe(false);

    // P1 upgrades own street 1 in normal mode without monopoly
    const upgraded = applyGameAction(
      normal,
      { type: 'UPGRADE_OWNED_PROPERTY', tileId: 1 },
      p1.id
    );
    expect(upgraded.ok).toBe(true);
    expect(upgraded.state.propertyStates[1].level).toBe(1);

    // Coma Etílico requires full color group monopoly
    let coma = createNewGame(makePlayers(2), 'normal', { mode: 'infinita' });
    coma = giveProps(coma, 0, [1]);
    const blocked = applyGameAction(
      coma,
      { type: 'UPGRADE_OWNED_PROPERTY', tileId: 1 },
      coma.players[0].id
    );
    expect(blocked.ok).toBe(false);

    coma = giveProps(coma, 0, [3]);
    const allowed = applyGameAction(
      coma,
      { type: 'UPGRADE_OWNED_PROPERTY', tileId: 1 },
      coma.players[0].id
    );
    expect(allowed.ok).toBe(true);
    expect(allowed.state.propertyStates[1].level).toBe(1);
  });

  it('allows FINISH_GAME only when options.isHost === true', () => {
    const state = createNewGame(makePlayers(2));
    const [p1, p2] = state.players;

    expect(applyGameAction(state, { type: 'FINISH_GAME' }, p2.id).ok).toBe(false);
    expect(
      applyGameAction(state, { type: 'FINISH_GAME' }, p2.id, { isHost: false }).ok
    ).toBe(false);

    const finished = applyGameAction(state, { type: 'FINISH_GAME' }, p1.id, {
      isHost: true,
    });
    expect(finished.ok).toBe(true);
    expect(finished.state.phase).toBe('finished');
    expect(finished.state.finishReason).toBe('manual');
  });

  it('RESOLVE_RENT allows paymentMode challenge only in suave when rentChallenge exists', () => {
    const [p1, p2] = makePlayers(2);

    // suave: allowed when rentChallenge exists
    let suave = createNewGame([p1, p2], 'suave');
    suave = {
      ...suave,
      modalQueue: [
        {
          id: 'm_rent_suave',
          kind: 'rent',
          tileId: 1,
          ownerId: p2.id,
          drink: { tragos: 1, mediosVasos: 0, chupitos: 0 },
          details: [],
          rentChallenge: { id: 'RC1', title: 'Brindis', text: 'Haz un brindis', tier: 'suave' },
        },
      ],
    };
    const okRes = applyGameAction(
      suave,
      { type: 'RESOLVE_RENT', paymentMode: 'challenge' },
      p1.id
    );
    expect(okRes.ok).toBe(true);
    expect(okRes.state.players[0].estadisticas.retosCompletados).toBe(1);
    expect(okRes.state.players[0].estadisticas.alcoholPts).toBe(0);

    // normal: rejected
    let normal = createNewGame([p1, p2], 'normal');
    normal = {
      ...normal,
      modalQueue: [
        {
          id: 'm_rent_normal',
          kind: 'rent',
          tileId: 1,
          ownerId: p2.id,
          drink: { tragos: 1, mediosVasos: 0, chupitos: 0 },
          details: [],
          rentChallenge: null,
        },
      ],
    };
    expect(
      applyGameAction(normal, { type: 'RESOLVE_RENT', paymentMode: 'challenge' }, p1.id).ok
    ).toBe(false);

    // hardcore: rejected
    let hardcore = createNewGame([p1, p2], 'hardcore');
    hardcore = {
      ...hardcore,
      modalQueue: [
        {
          id: 'm_rent_hardcore',
          kind: 'rent',
          tileId: 1,
          ownerId: p2.id,
          drink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
          details: [],
          rentChallenge: null,
        },
      ],
    };
    expect(
      applyGameAction(hardcore, { type: 'RESOLVE_RENT', paymentMode: 'challenge' }, p1.id).ok
    ).toBe(false);
  });

  it('RESOLVE_CARD for PARTY_CHALLENGE accepts complete_challenge/drink_fallback and rejects invalid choice', () => {
    const sr1 = getCardById('suerte', 'SR1');
    const base = createNewGame(makePlayers(2), 'suave');
    const p1 = base.players[0];
    const withChallenge = {
      ...base,
      modalQueue: [{ id: 'm_sr1', kind: 'card', tileId: 7, deck: 'suerte', card: sr1, rollValue: 7 }],
    };

    const invalid = applyGameAction(
      withChallenge,
      { type: 'RESOLVE_CARD', payload: { choice: 'hack_choice' } },
      p1.id
    );
    expect(invalid.ok).toBe(false);

    const completed = applyGameAction(
      withChallenge,
      { type: 'RESOLVE_CARD', payload: { choice: 'complete_challenge' } },
      p1.id
    );
    expect(completed.ok).toBe(true);
    expect(completed.state.players[0].estadisticas.retosCompletados).toBe(1);
    expect(completed.state.players[0].estadisticas.alcoholPts).toBe(0);

    const fallback = applyGameAction(
      withChallenge,
      { type: 'RESOLVE_CARD', payload: { choice: 'drink_fallback' } },
      p1.id
    );
    expect(fallback.ok).toBe(true);
    expect(fallback.state.players[0].estadisticas.retosCompletados).toBe(0);
    expect(fallback.state.players[0].estadisticas.tragos).toBe(2);
  });

  it('RESOLVE_DISTRIBUTE validates and applies S8 splitPairs in suave (clasico & cerveza)', () => {
    const s8 = getCardById('suerte', 'S8');
    for (const preset of ['clasico', 'cerveza']) {
      const base = createNewGame(makePlayers(3), 'suave', { mode: 'rondas', maxRounds: 10 }, preset);
      const [p1, p2] = base.players;
      const withCard = {
        ...base,
        modalQueue: [{ id: 'm_s8', kind: 'card', tileId: 7, deck: 'suerte', card: s8, rollValue: 7 }],
      };

      const afterCard = applyGameAction(withCard, { type: 'RESOLVE_CARD', payload: {} }, p1.id);
      expect(afterCard.ok).toBe(true);
      expect(afterCard.state.modalQueue[0].amount).toBe(2);

      const resolved = applyGameAction(
        afterCard.state,
        { type: 'RESOLVE_DISTRIBUTE', distribution: { [p1.id]: 1, [p2.id]: 1 } },
        p1.id
      );
      expect(resolved.ok).toBe(true);
      expect(resolved.state.players[0].estadisticas.tragos).toBe(1);
      expect(resolved.state.players[1].estadisticas.tragos).toBe(1);
    }
  });

  it('RESOLVE_DISTRIBUTE applies full unitDrink for S4 and C7 in hardcore + clasico', () => {
    for (const [deck, cardId] of [
      ['suerte', 'S4'],
      ['comunidad', 'C7'],
    ]) {
      const card = getCardById(deck, cardId);
      const base = createNewGame(makePlayers(2), 'hardcore', { mode: 'rondas', maxRounds: 10 }, 'clasico');
      const [p1, p2] = base.players;
      const withCard = {
        ...base,
        modalQueue: [{ id: `m_${cardId}`, kind: 'card', tileId: 2, deck, card, rollValue: 4 }],
      };

      const afterCard = applyGameAction(withCard, { type: 'RESOLVE_CARD', payload: {} }, p1.id);
      expect(afterCard.ok).toBe(true);
      expect(afterCard.state.modalQueue[0].unitDrink).toEqual({
        tragos: 2,
        mediosVasos: 1,
        chupitos: 0,
      });

      const resolved = applyGameAction(
        afterCard.state,
        { type: 'RESOLVE_DISTRIBUTE', distribution: { [p2.id]: 1 } },
        p1.id
      );
      expect(resolved.ok).toBe(true);
      expect(resolved.state.players[1].estadisticas.tragos).toBe(2);
      expect(resolved.state.players[1].estadisticas.mediosVasos).toBe(1);
      expect(resolved.state.players[1].estadisticas.chupitos).toBe(0);
    }
  });

  it('supports screen-host FINISH_GAME with actorPlayerId=null only when isHost===true and blocks gameplay actions', () => {
    const state = createNewGame(makePlayers(2));

    // Screen host can finish game with actorPlayerId = null and isHost: true
    const finished = applyGameAction(state, { type: 'FINISH_GAME' }, null, { isHost: true });
    expect(finished.ok).toBe(true);
    expect(finished.state.phase).toBe('finished');
    expect(finished.state.finishReason).toBe('manual');

    // Rejected when isHost is false
    expect(applyGameAction(state, { type: 'FINISH_GAME' }, null, { isHost: false }).ok).toBe(false);

    // Gameplay actions with actorPlayerId = null are rejected even with isHost: true
    expect(
      applyGameAction(
        state,
        { type: 'SUBMIT_DICE', total: 6, esDobles: false, diceValues: [2, 4] },
        null,
        { isHost: true }
      ).ok
    ).toBe(false);

    const rolled = applyGameAction(
      state,
      { type: 'SUBMIT_DICE', total: 3, esDobles: false, diceValues: [1, 2] },
      state.players[0].id
    );
    expect(rolled.ok).toBe(true);
    expect(rolled.state.modalQueue[0].kind).toBe('buy');
    expect(
      applyGameAction(rolled.state, { type: 'RESOLVE_BUY', accept: true }, null, {
        isHost: true,
      }).ok
    ).toBe(false);
    expect(
      applyGameAction(rolled.state, { type: 'PAY_BAIL' }, null, { isHost: true }).ok
    ).toBe(false);
  });
});
