import { beforeEach, describe, expect, it } from 'vitest';
import { PLAYER_COLORS } from '../../data/boardData.js';
import { getCardById, getCardEffectiveDetails, getDeckCardsForMode } from '../../data/cardsData.js';
import {
  DELETED_BACKUP_KEY,
  SCHEMA_VERSION,
  STORAGE_KEY,
  addLog,
  addManualDrink,
  adjustPlayerDrink,
  advanceModalOrTurn,
  buildTileModal,
  clearDeletedBackup,
  computeFinalPodium,
  countFreeProperties,
  createNewGame,
  drawCard,
  finishGameByAbandon,
  finishGameManually,
  getUpgradeEligibility,
  loadDeletedBackup,
  loadGameState,
  payBailBeforeRoll,
  recordPlayerDrink,
  resolveCardAction,
  resolveDistributeDrinks,
  resolvePayRent,
  saveDeletedBackup,
  saveGameState,
  sendPlayerToJail,
  submitPhysicalDiceRoll,
  upgradePropertyManually,
  useJailFreeCardBeforeRoll,
  validateGameState,
} from '../gameEngine.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

function makePlayers(count = 3) {
  return Array.from({ length: count }, (_, idx) => ({
    nombre: `Jugador ${idx + 1}`,
    colorFicha: PLAYER_COLORS[idx].hex,
  }));
}

describe('gameEngine', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
  });

  describe('storage & validation', () => {
    it('creates v2 game state with drinkPreset and validates on load', () => {
      const state = createNewGame(makePlayers(3), 'normal', { mode: 'rondas', maxRounds: 10 }, 'cerveza');
      expect(state.schemaVersion).toBe(SCHEMA_VERSION);
      expect(state.drinkPreset).toBe('cerveza');

      saveGameState(state);
      const loaded = loadGameState();
      expect(loaded).not.toBeNull();
      expect(loaded.players).toHaveLength(3);
      expect(loaded.drinkPreset).toBe('cerveza');

      // Fills drinkPreset default when loading legacy-shaped valid state without drinkPreset
      const withoutPreset = { ...state };
      delete withoutPreset.drinkPreset;
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutPreset));
      expect(loadGameState().drinkPreset).toBe('clasico');
    });

    it('returns null safely for broken JSON or corrupted state', () => {
      globalThis.localStorage.setItem(STORAGE_KEY, '{broken json');
      expect(loadGameState()).toBeNull();

      const valid = createNewGame(makePlayers(2));

      // currentPlayerIndex out of bounds
      globalThis.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...valid, currentPlayerIndex: 99 })
      );
      expect(loadGameState()).toBeNull();

      // Invalid player position
      const badPosPlayers = valid.players.map((p, i) => (i === 0 ? { ...p, posicion: 42 } : p));
      globalThis.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...valid, players: badPosPlayers })
      );
      expect(loadGameState()).toBeNull();

      // Missing decks
      globalThis.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...valid, suerteDeck: null })
      );
      expect(loadGameState()).toBeNull();
    });

    it('supports deleted game backup lifecycle in a separate key', () => {
      const state = createNewGame(makePlayers(2));
      saveDeletedBackup(state);
      expect(globalThis.localStorage.getItem(DELETED_BACKUP_KEY)).toBeTruthy();
      expect(loadDeletedBackup().players).toHaveLength(2);
      clearDeletedBackup();
      expect(loadDeletedBackup()).toBeNull();
    });
  });

  describe('Modo Uber (C4)', () => {
    it('lasts exactly 1 full round until the player starts their next turn', () => {
      let state = createNewGame(makePlayers(3));
      const p1 = state.players[0];
      const p2 = state.players[1];
      const p3 = state.players[2];
      const c4 = getCardById('comunidad', 'C4');

      // P1 activates Modo Uber on Turn 1
      state = {
        ...state,
        modalQueue: [{ id: 'm_c4', kind: 'card', tileId: 2, deck: 'comunidad', card: c4, rollValue: 2 }],
      };
      state = resolveCardAction(state, state.modalQueue[0], { choice: 'uber' });

      // Turn advanced to P2; P1 has uberRondas = 1
      expect(state.currentPlayerIndex).toBe(1);
      expect(state.players[0].uberRondas).toBe(1);

      // P2 drinks -> P1 drinks +1 trago
      state = recordPlayerDrink(state, p2.id, { tragos: 2, mediosVasos: 0, chupitos: 0 });
      expect(state.players[0].estadisticas.tragos).toBe(1);

      // Advance to P3
      state = advanceModalOrTurn({ ...state, modalQueue: [] });
      expect(state.currentPlayerIndex).toBe(2);
      expect(state.players[0].uberRondas).toBe(1);

      // P3 drinks -> P1 drinks +1 trago again
      state = recordPlayerDrink(state, p3.id, { tragos: 1, mediosVasos: 0, chupitos: 0 });
      expect(state.players[0].estadisticas.tragos).toBe(2);

      // Advance back to P1 -> P1's Modo Uber clears to 0 at start of their next turn
      state = advanceModalOrTurn({ ...state, modalQueue: [] });
      expect(state.currentPlayerIndex).toBe(0);
      expect(state.players[0].uberRondas).toBe(0);

      // P1 drinks on their own turn -> no self/uber extra penalty
      state = recordPlayerDrink(state, p1.id, { tragos: 1, mediosVasos: 0, chupitos: 0 });
      expect(state.players[0].estadisticas.tragos).toBe(3);
    });
  });

  describe('Podio Final (computeFinalPodium)', () => {
    it('never shows loser punishment when finishReason is manual', () => {
      const state = createNewGame(makePlayers(3), 'normal', { mode: 'rondas', maxRounds: 10 });
      const manualFinished = finishGameManually(state);
      expect(manualFinished.finishReason).toBe('manual');
      expect(computeFinalPodium(manualFinished).showLoserPunishment).toBe(false);

      const roundFinished = { ...state, phase: 'finished', finishReason: 'rondas_completadas' };
      expect(computeFinalPodium(roundFinished).showLoserPunishment).toBe(true);

      const suddenFinished = { ...state, phase: 'finished', finishReason: 'muerte_subita' };
      expect(computeFinalPodium(suddenFinished).showLoserPunishment).toBe(true);

      const abandoned = finishGameByAbandon(state, state.players[0].id);
      expect(computeFinalPodium(abandoned).showLoserPunishment).toBe(false);
    });

    it('detects tie-break reasons accurately (repartidos, alcohol, empate_total)', () => {
      const base = createNewGame(makePlayers(3));
      const [p1, p2, p3] = base.players;
      const propertyStates = {
        ...base.propertyStates,
        1: { ownerId: p1.id, level: 0 },
        3: { ownerId: p2.id, level: 0 },
      };

      // Case 1: Tie broken strictly by tragosRepartidos
      let state = {
        ...base,
        propertyStates,
        players: [
          { ...p1, propiedades: [1], estadisticas: { ...p1.estadisticas, tragosRepartidos: 5, tragos: 1 } },
          { ...p2, propiedades: [3], estadisticas: { ...p2.estadisticas, tragosRepartidos: 2, tragos: 4 } },
          { ...p3, propiedades: [], estadisticas: { ...p3.estadisticas, tragosRepartidos: 0, tragos: 0 } },
        ],
      };
      let podium = computeFinalPodium(state);
      expect(podium.tieBreakReason).toBe('repartidos');
      expect(podium.isAbsoluteTie).toBe(false);
      expect(podium.winners.map((w) => w.player.id)).toEqual([p1.id]);

      // Case 2: Tied on patrimony & repartidos, broken by alcoholPts
      state = {
        ...state,
        players: [
          { ...p1, propiedades: [1], estadisticas: { ...p1.estadisticas, tragosRepartidos: 3, tragos: 2 } },
          { ...p2, propiedades: [3], estadisticas: { ...p2.estadisticas, tragosRepartidos: 3, tragos: 6 } },
          { ...p3, propiedades: [], estadisticas: { ...p3.estadisticas, tragosRepartidos: 0, tragos: 0 } },
        ],
      };
      podium = computeFinalPodium(state);
      expect(podium.tieBreakReason).toBe('alcohol');
      expect(podium.isAbsoluteTie).toBe(false);
      expect(podium.winner.player.id).toBe(p2.id);

      // Case 3: Absolute tie (winners.length > 1)
      state = {
        ...state,
        players: [
          { ...p1, propiedades: [1], estadisticas: { ...p1.estadisticas, tragosRepartidos: 3, tragos: 4 } },
          { ...p2, propiedades: [3], estadisticas: { ...p2.estadisticas, tragosRepartidos: 3, tragos: 4 } },
          { ...p3, propiedades: [], estadisticas: { ...p3.estadisticas, tragosRepartidos: 0, tragos: 0 } },
        ],
      };
      podium = computeFinalPodium(state);
      expect(podium.tieBreakReason).toBe('empate_total');
      expect(podium.isAbsoluteTie).toBe(true);
      expect(podium.winners).toHaveLength(2);
    });
  });

  describe('C12 determinism, double submit guard, S12 reshuffle & C10 sudden death', () => {
    it('C12 freezes chosenPropertyId when modal is created', () => {
      let state = createNewGame(makePlayers(2));
      state = { ...state, comunidadDeck: ['C12'] };
      const built = buildTileModal(state, 2, 2);
      const modal = built.modals[0];
      expect(modal.id).toBeTruthy();
      expect(typeof modal.chosenPropertyId).toBe('number');

      const resolved = resolveCardAction(built.state, modal);
      expect(resolved.propertyStates[modal.chosenPropertyId].ownerId).toBe(state.players[0].id);

      // When no free properties exist, chosenPropertyId is null
      const fullProps = Object.fromEntries(
        Object.keys(state.propertyStates).map((id) => [id, { ownerId: state.players[1].id, level: 0 }])
      );
      const fullBuilt = buildTileModal({ ...state, propertyStates: fullProps }, 2, 2);
      expect(fullBuilt.modals[0].chosenPropertyId).toBeNull();
    });

    it('blocks dice roll, payBail and useJailFreeCard when modalQueue is non-empty or game not playing', () => {
      const base = createNewGame(makePlayers(2));
      const jailed = sendPlayerToJail(base, base.players[0].id, 'test');
      const withCard = {
        ...jailed,
        players: jailed.players.map((p, i) => (i === 0 ? { ...p, cartasSalirCarcel: 1 } : p)),
        modalQueue: [{ id: 'blocking', kind: 'info', title: 'Bloqueo', description: 'Wait' }],
      };

      expect(submitPhysicalDiceRoll(withCard, 6, true)).toBe(withCard);
      expect(payBailBeforeRoll(withCard)).toBe(withCard);
      expect(useJailFreeCardBeforeRoll(withCard)).toBe(withCard);

      const finished = { ...base, phase: 'finished' };
      expect(submitPhysicalDiceRoll(finished, 5, false)).toBe(finished);
    });

    it('does not reshuffle S12 into suerteDeck while an active player holds it', () => {
      const base = createNewGame(makePlayers(2));
      const holding = {
        ...base,
        suerteDeck: [],
        players: base.players.map((p, i) => (i === 0 ? { ...p, cartasSalirCarcel: 1 } : p)),
      };
      const drawn = drawCard(holding, 'suerte');
      expect(drawn.card.id).not.toBe('S12');
      expect(drawn.state.suerteDeck).not.toContain('S12');
    });

    it('C10 losing a property reverts suddenDeathTriggered if a free property opens up', () => {
      const base = createNewGame(makePlayers(2), 'normal', { mode: 'muerte_subita' });
      const p1 = base.players[0];
      const p2 = base.players[1];

      // Occupy every property so suddenDeathTriggered is true
      const allOwned = {};
      const propIds = Object.keys(base.propertyStates).map(Number);
      for (const id of propIds) {
        allOwned[id] = { ownerId: id === 1 ? p1.id : p2.id, level: 0 };
      }

      const c10 = getCardById('comunidad', 'C10');
      let state = {
        ...base,
        propertyStates: allOwned,
        players: base.players.map((p, i) =>
          i === 0 ? { ...p, propiedades: [1] } : { ...p, propiedades: propIds.filter((id) => id !== 1) }
        ),
        suddenDeathTriggered: true,
        modalQueue: [{ id: 'm_c10', kind: 'card', tileId: 2, deck: 'comunidad', card: c10, rollValue: 2 }],
      };

      expect(countFreeProperties(state)).toBe(0);
      state = resolveCardAction(state, state.modalQueue[0], { choice: 'lose_property' });
      expect(countFreeProperties(state)).toBe(1);
      expect(state.suddenDeathTriggered).toBe(false);
    });

    it('treats property with missing owner as free in buildTileModal', () => {
      const base = createNewGame(makePlayers(2));
      const orphanState = {
        ...base,
        propertyStates: {
          ...base.propertyStates,
          1: { ownerId: 'non_existent_player', level: 0 },
        },
      };
      const built = buildTileModal(orphanState, 1, 4);
      expect(built.modals[0].kind).toBe('buy');
    });
  });

  describe('adjustPlayerDrink, logs & Spanish spelling', () => {
    it('supports +1 and -1 manual drink adjustments clamped >= 0 with accurate alcoholPts', () => {
      let state = createNewGame(makePlayers(2));
      const p1Id = state.players[0].id;

      state = adjustPlayerDrink(state, p1Id, 'chupito', 1);
      expect(state.players[0].estadisticas.chupitos).toBe(1);
      expect(state.players[0].estadisticas.alcoholPts).toBe(4);

      state = addManualDrink(state, p1Id, 'medio_vaso');
      expect(state.players[0].estadisticas.mediosVasos).toBe(1);
      expect(state.players[0].estadisticas.alcoholPts).toBe(7);

      state = adjustPlayerDrink(state, p1Id, 'chupito', -1);
      expect(state.players[0].estadisticas.chupitos).toBe(0);
      expect(state.players[0].estadisticas.alcoholPts).toBe(3);

      // Cannot drop below 0
      const beforeClamp = state;
      state = adjustPlayerDrink(state, p1Id, 'chupito', -1);
      expect(state).toBe(beforeClamp);
      expect(state.players[0].estadisticas.chupitos).toBe(0);
    });

    it('keeps up to 200 logs and uses 3.er ordinal in jail/doubles messages', () => {
      let state = createNewGame(makePlayers(2));
      for (let i = 0; i < 210; i += 1) {
        state = addLog(state, `Log #${i}`);
      }
      expect(state.logs).toHaveLength(200);

      // 3rd consecutive double uses 3.er
      const doublesState = {
        ...createNewGame(makePlayers(2)),
        doblesConsecutivos: 2,
      };
      const jailed = submitPhysicalDiceRoll(doublesState, 4, true);
      expect(jailed.modalQueue[0].title).toContain('3.er');
      expect(jailed.modalQueue[0].id).toBeTruthy();
    });
  });

  describe('manual upgrades & Coma Etílico monopoly building rule', () => {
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

    it('allows active player to upgrade own street manually without landing or ending turn', () => {
      let state = createNewGame(makePlayers(2), 'normal', { mode: 'rondas', maxRounds: 10 });
      state = giveProps(state, 0, [1]);

      const afterGarito = upgradePropertyManually(state, 1);
      expect(afterGarito.propertyStates[1].level).toBe(1);
      expect(afterGarito.currentPlayerIndex).toBe(0);
      expect(afterGarito.turnCount).toBe(1);
      expect(afterGarito.players[0].estadisticas.tragos).toBe(1);

      const afterDiscoteca = upgradePropertyManually(afterGarito, 1);
      expect(afterDiscoteca.propertyStates[1].level).toBe(2);
      expect(afterDiscoteca.currentPlayerIndex).toBe(0);
      expect(afterDiscoteca.players[0].estadisticas.tragos).toBe(2);

      // Already max level -> no-op
      expect(upgradePropertyManually(afterDiscoteca, 1)).toBe(afterDiscoteca);

      // Cannot upgrade another player's street
      const withOtherProp = giveProps(state, 1, [3]);
      expect(upgradePropertyManually(withOtherProp, 3)).toBe(withOtherProp);
    });

    it('requires full color group monopoly (2 or 3 streets) to build in Coma Etílico mode', () => {
      let state = createNewGame(makePlayers(2), 'normal', { mode: 'infinita' });
      state = giveProps(state, 0, [1]); // 1/2 brown
      const p1Id = state.players[0].id;

      // Blocked manually and on landing with 1/2
      const brownPartial = getUpgradeEligibility(state, p1Id, 1);
      expect(brownPartial.canUpgrade).toBe(false);
      expect(brownPartial.reason).toBe('requires_monopoly');
      expect(brownPartial.ownedInGroup).toBe(1);
      expect(brownPartial.totalInGroup).toBe(2);
      expect(upgradePropertyManually(state, 1)).toBe(state);

      const landingBlocked = buildTileModal(state, 1, 4);
      expect(landingBlocked.modals[0].kind).toBe('info');
      expect(landingBlocked.modals[0].description).toContain('Coma Etílico');

      // Allowed once 2/2 brown owned
      state = giveProps(state, 0, [3]);
      expect(getUpgradeEligibility(state, p1Id, 1).canUpgrade).toBe(true);
      expect(buildTileModal(state, 1, 4).modals[0].kind).toBe('upgrade');
      state = upgradePropertyManually(state, 1);
      expect(state.propertyStates[1].level).toBe(1);

      // 3-street group (celeste: 6, 8, 9)
      state = giveProps(state, 0, [6, 8]);
      const celestePartial = getUpgradeEligibility(state, p1Id, 6);
      expect(celestePartial.canUpgrade).toBe(false);
      expect(celestePartial.ownedInGroup).toBe(2);
      expect(celestePartial.totalInGroup).toBe(3);

      state = giveProps(state, 0, [9]);
      expect(getUpgradeEligibility(state, p1Id, 6).canUpgrade).toBe(true);
      state = upgradePropertyManually(state, 6);
      expect(state.propertyStates[6].level).toBe(1);
    });
  });

  describe('decks by mode, challenges, rentChallenge, DISTRIBUTE_DRINK & podium retos', () => {
    it('builds suerteDeck and comunidadDeck according to modoIntensidad and keeps rules on reshuffle', () => {
      // hardcore: 0 challenge cards
      const hc = createNewGame(makePlayers(2), 'hardcore');
      expect(hc.suerteDeck.some((id) => getCardById('suerte', id)?.isChallenge)).toBe(false);
      expect(hc.comunidadDeck.some((id) => getCardById('comunidad', id)?.isChallenge)).toBe(false);
      expect(getDeckCardsForMode('suerte', 'hardcore')).toHaveLength(12);
      expect(getDeckCardsForMode('comunidad', 'hardcore')).toHaveLength(12);

      // normal: includes classic + normal-allowed challenge cards, excludes suave-only
      const nm = createNewGame(makePlayers(2), 'normal');
      expect(nm.suerteDeck.some((id) => getCardById('suerte', id)?.isChallenge)).toBe(true);
      expect(nm.comunidadDeck.some((id) => getCardById('comunidad', id)?.isChallenge)).toBe(true);
      expect(nm.suerteDeck).not.toContain('SR5');
      expect(nm.suerteDeck).not.toContain('SR6');
      expect(nm.comunidadDeck).not.toContain('CR7');
      expect(nm.comunidadDeck).not.toContain('CR8');
      expect(nm.comunidadDeck).toContain('C5');

      // suave: includes suave challenge cards and excludes C5
      const sv = createNewGame(makePlayers(2), 'suave');
      expect(sv.suerteDeck).toContain('SR5');
      expect(sv.suerteDeck).toContain('SR6');
      expect(sv.comunidadDeck).toContain('CR7');
      expect(sv.comunidadDeck).toContain('CR8');
      expect(sv.comunidadDeck).not.toContain('C5');

      // Reshuffling after emptying keeps mode rules
      const hcEmpty = { ...hc, suerteDeck: [], comunidadDeck: [] };
      const hcDrawnS = drawCard(hcEmpty, 'suerte');
      expect(hcDrawnS.card.isChallenge).toBeFalsy();
      expect(hcDrawnS.state.suerteDeck.some((id) => getCardById('suerte', id)?.isChallenge)).toBe(false);

      const svEmpty = { ...sv, comunidadDeck: [] };
      const svDrawnC = drawCard(svEmpty, 'comunidad');
      expect(svDrawnC.card.id).not.toBe('C5');
      expect(svDrawnC.state.comunidadDeck).not.toContain('C5');
    });

    it('attaches rentChallenge in suave only and resolves paymentMode challenge without alcohol or uber', () => {
      const setupOwned = (intensity) => {
        const base = createNewGame(makePlayers(3), intensity);
        const ownerId = base.players[1].id;
        return {
          ...base,
          propertyStates: {
            ...base.propertyStates,
            1: { ownerId, level: 0 },
          },
          players: base.players.map((p, i) => {
            if (i === 1) return { ...p, propiedades: [1] };
            if (i === 2) return { ...p, uberRondas: 1 };
            return p;
          }),
        };
      };

      // normal & hardcore: rentChallenge is null
      const nmBuilt = buildTileModal(setupOwned('normal'), 1, 5);
      expect(nmBuilt.modals[0].kind).toBe('rent');
      expect(nmBuilt.modals[0].rentChallenge).toBeNull();

      const hcBuilt = buildTileModal(setupOwned('hardcore'), 1, 5);
      expect(hcBuilt.modals[0].kind).toBe('rent');
      expect(hcBuilt.modals[0].rentChallenge).toBeNull();

      // suave: attaches rentChallenge and challenge payment avoids alcohol & uber
      const svBuilt = buildTileModal(setupOwned('suave'), 1, 5);
      const rentModal = svBuilt.modals[0];
      expect(rentModal.kind).toBe('rent');
      expect(rentModal.rentChallenge).toBeTruthy();

      const stateWithModal = { ...svBuilt.state, modalQueue: [rentModal] };
      const resolved = resolvePayRent(
        stateWithModal,
        rentModal.tileId,
        rentModal.ownerId,
        rentModal.drink,
        { paymentMode: 'challenge' }
      );
      expect(resolved.players[0].estadisticas.retosCompletados).toBe(1);
      expect(resolved.players[0].estadisticas.alcoholPts).toBe(0);
      expect(resolved.players[0].estadisticas.tragos).toBe(0);
      // P3 had uberRondas: 1 -> must NOT have drunk
      expect(resolved.players[2].estadisticas.tragos).toBe(0);
      expect(resolved.players[2].estadisticas.alcoholPts).toBe(0);
      // Turn advanced
      expect(resolved.currentPlayerIndex).toBe(1);
      expect(resolved.modalQueue).toHaveLength(0);
    });

    it('resolves PARTY_CHALLENGE for both complete_challenge and drink_fallback', () => {
      const sr1 = getCardById('suerte', 'SR1'); // fallbackDrink: 2 tragos
      const base = createNewGame(makePlayers(2), 'suave', { mode: 'rondas', maxRounds: 10 }, 'clasico');
      const modal = { id: 'm_sr1', kind: 'card', tileId: 7, deck: 'suerte', card: sr1, rollValue: 7 };
      const withModal = { ...base, modalQueue: [modal] };

      const completed = resolveCardAction(withModal, modal, { choice: 'complete_challenge' });
      expect(completed.players[0].estadisticas.retosCompletados).toBe(1);
      expect(completed.players[0].estadisticas.alcoholPts).toBe(0);

      const fallback = resolveCardAction(withModal, modal, { choice: 'drink_fallback' });
      expect(fallback.players[0].estadisticas.retosCompletados).toBe(0);
      expect(fallback.players[0].estadisticas.tragos).toBe(2);
      expect(fallback.players[0].estadisticas.alcoholPts).toBe(2);
    });

    it('opens DISTRIBUTE_DRINK (S4/C7) in tragos with alreadyScaled: true in suave + clasico without re-scaling', () => {
      for (const [deck, cardId] of [
        ['suerte', 'S4'],
        ['comunidad', 'C7'],
      ]) {
        const card = getCardById(deck, cardId);
        const base = createNewGame(
          makePlayers(2),
          'suave',
          { mode: 'rondas', maxRounds: 10 },
          'clasico'
        );
        const p2Id = base.players[1].id;
        const cardModal = { id: `m_${cardId}`, kind: 'card', tileId: 2, deck, card, rollValue: 4 };
        const afterCard = resolveCardAction({ ...base, modalQueue: [cardModal] }, cardModal);

        const distModal = afterCard.modalQueue[0];
        expect(distModal.kind).toBe('distribute');
        expect(distModal.drinkType).toBe('trago');
        expect(distModal.alreadyScaled).toBe(true);
        expect(distModal.amount).toBe(3);

        const afterDist = resolveDistributeDrinks(afterCard, distModal, { [p2Id]: distModal.amount });
        expect(afterDist.players[1].estadisticas.tragos).toBe(3);
        expect(afterDist.players[1].estadisticas.mediosVasos).toBe(0);
        expect(afterDist.players[1].estadisticas.chupitos).toBe(0);
      }
    });

    it('preserves multi-unit unitDrink for S4 and C7 in hardcore + clasico', () => {
      for (const [deck, cardId] of [
        ['suerte', 'S4'],
        ['comunidad', 'C7'],
      ]) {
        const card = getCardById(deck, cardId);
        const details = getCardEffectiveDetails(card, 'hardcore', 'clasico');
        expect(details.effectiveSummary).toContain('1 Medio vaso + 2 Tragos');

        const base = createNewGame(
          makePlayers(2),
          'hardcore',
          { mode: 'rondas', maxRounds: 10 },
          'clasico'
        );
        const p2Id = base.players[1].id;
        const cardModal = { id: `m_${cardId}`, kind: 'card', tileId: 2, deck, card, rollValue: 4 };
        const afterCard = resolveCardAction({ ...base, modalQueue: [cardModal] }, cardModal);

        const distModal = afterCard.modalQueue[0];
        expect(distModal.kind).toBe('distribute');
        expect(distModal.mode).toBe('single_target');
        expect(distModal.amount).toBe(1);
        expect(distModal.alreadyScaled).toBe(true);
        expect(distModal.unitDrink).toEqual({ tragos: 2, mediosVasos: 1, chupitos: 0 });
        expect(distModal.subtitle).toContain('1 Medio vaso');
        expect(distModal.subtitle).toContain('2 Tragos');

        const afterDist = resolveDistributeDrinks(afterCard, distModal, { [p2Id]: 1 });
        expect(afterDist.players[1].estadisticas.tragos).toBe(2);
        expect(afterDist.players[1].estadisticas.mediosVasos).toBe(1);
        expect(afterDist.players[1].estadisticas.chupitos).toBe(0);
        expect(afterDist.players[1].estadisticas.alcoholPts).toBe(5);
      }
    });

    it('keeps S8 (splitPairs) always even in suave for clasico and cerveza', () => {
      const s8 = getCardById('suerte', 'S8');
      for (const preset of ['clasico', 'cerveza']) {
        const details = getCardEffectiveDetails(s8, 'suave', preset);
        const expectedUnit = preset === 'cerveza' ? '1 Sorbo' : '1 Trago';
        expect(details.effectiveSummary).toBe(`Eliges a 2 jugadores: cada uno bebe ${expectedUnit}.`);

        const base = createNewGame(makePlayers(3), 'suave', { mode: 'rondas', maxRounds: 10 }, preset);
        const cardModal = { id: 'm_s8', kind: 'card', tileId: 7, deck: 'suerte', card: s8, rollValue: 7 };
        const afterCard = resolveCardAction({ ...base, modalQueue: [cardModal] }, cardModal);

        const distModal = afterCard.modalQueue[0];
        expect(distModal.kind).toBe('distribute');
        expect(distModal.mode).toBe('two_targets');
        expect(distModal.amount).toBe(2);
        expect(distModal.subtitle).toBe('Elige a 2 jugadores: cada uno bebe 1 trago.');
      }
    });

    it('remains backwards compatible with legacy states missing rentChallengeDeck and retosCompletados', () => {
      const state = createNewGame(makePlayers(2), 'suave');
      const legacy = {
        ...state,
        players: state.players.map((p) => {
          const stats = { ...p.estadisticas };
          delete stats.retosCompletados;
          return { ...p, estadisticas: stats };
        }),
      };
      delete legacy.rentChallengeDeck;

      const validated = validateGameState(legacy);
      expect(validated).not.toBeNull();

      // Should still draw a valid rentChallenge and compute podium without NaN
      const built = buildTileModal(
        {
          ...validated,
          propertyStates: {
            ...validated.propertyStates,
            1: { ownerId: validated.players[1].id, level: 0 },
          },
        },
        1,
        4
      );
      expect(built.modals[0].rentChallenge).toBeTruthy();

      const podium = computeFinalPodium(validated);
      expect(podium.rankedPlayers[0].retosCompletados).toBe(0);
      expect(Number.isNaN(podium.rankedPlayers[0].totalInteraction)).toBe(false);
    });

    it('computeFinalPodium exposes retosCompletados and adds retosCompletados * 2 to totalInteraction', () => {
      const base = createNewGame(makePlayers(2));
      const [p1, p2] = base.players;
      const state = {
        ...base,
        players: [
          {
            ...p1,
            estadisticas: {
              ...p1.estadisticas,
              tragos: 1,
              alcoholPts: 1,
              retosCompletados: 3,
            },
          },
          {
            ...p2,
            estadisticas: {
              ...p2.estadisticas,
              tragos: 1,
              alcoholPts: 1,
              retosCompletados: 0,
            },
          },
        ],
      };

      const podium = computeFinalPodium(state);
      const entryP1 = podium.rankedPlayers.find((e) => e.player.id === p1.id);
      const entryP2 = podium.rankedPlayers.find((e) => e.player.id === p2.id);

      expect(entryP1.retosCompletados).toBe(3);
      expect(entryP2.retosCompletados).toBe(0);
      expect(entryP1.totalInteraction).toBe(1 + 3 * 2);
      expect(entryP2.totalInteraction).toBe(1);
    });
  });
});
