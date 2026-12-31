import { describe, expect, it } from 'vitest';
import {
  BOARD_TILES,
  COLOR_GROUP_HEX,
  DRINK_PRESETS,
  END_MODES,
  GROUP_TILE_IDS_MAP,
  PLAYER_COLORS,
  TILE_TYPE_LABELS,
  getGroupTileIds,
} from '../../data/boardData.js';
import { CARDS_DATA, getCardById, getCardEffectiveDetails } from '../../data/cardsData.js';
import {
  addDrinks,
  applyIntensity,
  emptyDrink,
  formatDrink,
  formatTileDrink,
  getDrinkAlcoholPoints,
  getJailBailDrink,
  getJailFailDrink,
  getLoserPunishmentDrink,
  getSalidaRewardTragos,
  hasDrink,
  isDrinkEmpty,
  multiplyDrink,
  parseDrinkString,
  scaleCardTragos,
  toDrinkAmount,
} from '../drinkEngine.js';

describe('drinkEngine', () => {
  it('toDrinkAmount normalizes objects, strings, and empty values', () => {
    expect(toDrinkAmount(null)).toEqual({ tragos: 0, mediosVasos: 0, chupitos: 0 });
    expect(toDrinkAmount({ tragos: 2, mediosVasos: 1 })).toEqual({
      tragos: 2,
      mediosVasos: 1,
      chupitos: 0,
    });
    expect(toDrinkAmount('1 Chupito + 2 tragos')).toEqual({
      tragos: 2,
      mediosVasos: 0,
      chupitos: 1,
    });
    expect(parseDrinkString('Medio vaso + 3 tragos')).toEqual({
      tragos: 3,
      mediosVasos: 1,
      chupitos: 0,
    });
  });

  it('supports basic drink arithmetic and state helpers', () => {
    const empty = emptyDrink();
    expect(isDrinkEmpty(empty)).toBe(true);
    expect(hasDrink(empty)).toBe(false);

    const a = { tragos: 2, mediosVasos: 1, chupitos: 0 };
    const b = { tragos: 1, mediosVasos: 0, chupitos: 1 };
    expect(addDrinks(a, b)).toEqual({ tragos: 3, mediosVasos: 1, chupitos: 1 });
    expect(multiplyDrink(a, 2)).toEqual({ tragos: 4, mediosVasos: 2, chupitos: 0 });
    expect(getDrinkAlcoholPoints({ tragos: 2, mediosVasos: 1, chupitos: 1 })).toBe(2 * 1 + 1 * 3 + 1 * 4);
  });

  it('applies intensity modes (suave, normal, hardcore) accurately', () => {
    const base = { tragos: 2, mediosVasos: 1, chupitos: 2 };

    // Suave + clasico converts everything into tragos (capped at 5 for rents/cards)
    expect(applyIntensity(base, 'suave', { isRentOrCard: true, drinkPreset: 'clasico' })).toEqual({
      tragos: 5,
      mediosVasos: 0,
      chupitos: 0,
    });

    // Suave + cerveza removes chupitos and caps mediosVasos at 1
    expect(applyIntensity(base, 'suave', { isRentOrCard: true, drinkPreset: 'cerveza' })).toEqual({
      tragos: 5,
      mediosVasos: 1,
      chupitos: 0,
    });

    // Normal + cerveza keeps exact base amount
    expect(applyIntensity(base, 'normal', { isRentOrCard: true, drinkPreset: 'cerveza' })).toEqual(base);

    // Normal + clasico converts mediosVasos to tragos on rents/cards when chupitos > 0
    expect(applyIntensity(base, 'normal', { isRentOrCard: true, drinkPreset: 'clasico' })).toEqual({
      tragos: 5,
      mediosVasos: 0,
      chupitos: 2,
    });

    // Hardcore reinforces rents/cards without overflowing to 2 mediosVasos + 2 chupitos
    expect(applyIntensity(base, 'hardcore', { isRentOrCard: true, drinkPreset: 'clasico' })).toEqual({
      tragos: 2,
      mediosVasos: 0,
      chupitos: 2,
    });
    expect(applyIntensity(base, 'hardcore', { isRentOrCard: true, drinkPreset: 'cerveza' })).toEqual({
      tragos: 0,
      mediosVasos: 0,
      chupitos: 2,
    });
    expect(applyIntensity(base, 'hardcore', { isRentOrCard: false })).toEqual(base);
  });

  it('formats drinks across presets (clasico, cerveza) and falls back to clasico', () => {
    const single = { tragos: 1, mediosVasos: 1, chupitos: 1 };
    const multi = { tragos: 2, mediosVasos: 2, chupitos: 2 };

    expect(formatDrink(single, 'clasico', { withEmoji: false })).toBe(
      '1 Chupito + 1 Medio vaso + 1 Trago'
    );
    expect(formatDrink(multi, 'clasico', { withEmoji: false })).toBe(
      '2 Chupitos + 2 Medios vasos + 2 Tragos'
    );

    expect(formatDrink(single, 'cerveza', { withEmoji: false })).toBe(
      '1 Hidalgo + 1 Medio vaso + 1 Sorbo'
    );
    expect(formatDrink(multi, 'cerveza', { withEmoji: false })).toBe(
      '2 Hidalgos + 2 Medios vasos + 2 Sorbos'
    );

    expect(formatDrink(emptyDrink(), 'clasico')).toBe('✨ Nada');
    expect(Object.keys(DRINK_PRESETS)).toEqual(['clasico', 'cerveza']);
  });

  it('formatTileDrink combines toDrinkAmount, applyIntensity and formatDrink', () => {
    const tile39 = BOARD_TILES[39]; // rent[2] = { tragos: 0, mediosVasos: 1, chupitos: 1 }
    expect(
      formatTileDrink(tile39.rent[2], 'suave', 'cerveza', { isRentOrCard: true, withEmoji: false })
    ).toBe('1 Medio vaso + 2 Sorbos');
    expect(
      formatTileDrink(tile39.rent[2], 'suave', 'clasico', { isRentOrCard: true, withEmoji: false })
    ).toBe('5 Tragos');
    expect(
      formatTileDrink(tile39.rent[2], 'hardcore', 'clasico', {
        isRentOrCard: true,
        withEmoji: false,
      })
    ).toBe('2 Chupitos + 2 Tragos');
    expect(
      formatTileDrink(tile39.rent[2], 'hardcore', 'cerveza', {
        isRentOrCard: true,
        withEmoji: false,
      })
    ).toBe('2 Hidalgos');
  });

  it('satisfies invariants across all 6 (intensity × preset) combinations and all 40 BOARD_TILES', () => {
    const intensities = ['suave', 'normal', 'hardcore'];
    const presets = ['clasico', 'cerveza'];
    const contexts = ['buy', 'upgrade', 'tax', 'jail', 'rent', 'card'];

    const sampleAmounts = [
      { tragos: 1, mediosVasos: 0, chupitos: 0 },
      { tragos: 3, mediosVasos: 0, chupitos: 0 },
      { tragos: 2, mediosVasos: 1, chupitos: 0 },
      { tragos: 0, mediosVasos: 2, chupitos: 0 },
      { tragos: 0, mediosVasos: 0, chupitos: 1 },
      { tragos: 0, mediosVasos: 1, chupitos: 1 },
      { tragos: 2, mediosVasos: 1, chupitos: 2 },
    ];

    // Check matrix of 6 combinations × 6 contexts
    for (const intensity of intensities) {
      for (const drinkPreset of presets) {
        for (const context of contexts) {
          for (const raw of sampleAmounts) {
            const res = applyIntensity(raw, intensity, { drinkPreset, context });
            expect(res.tragos).toBeGreaterThanOrEqual(0);
            expect(res.mediosVasos).toBeGreaterThanOrEqual(0);
            expect(res.chupitos).toBeGreaterThanOrEqual(0);

            if (intensity === 'suave' && drinkPreset === 'clasico') {
              expect(res.mediosVasos).toBe(0);
              expect(res.chupitos).toBe(0);
            }
            if (intensity === 'suave' && drinkPreset === 'cerveza') {
              expect(res.chupitos).toBe(0);
            }
            if (
              intensity === 'normal' &&
              drinkPreset === 'clasico' &&
              (context === 'buy' || context === 'upgrade')
            ) {
              expect(res.mediosVasos).toBe(0);
              expect(res.chupitos).toBe(0);
            }
            if (intensity === 'normal' && drinkPreset === 'cerveza') {
              expect(res).toEqual(raw);
            }
            if (
              intensity === 'hardcore' &&
              (context === 'rent' || context === 'card')
            ) {
              expect(res.mediosVasos >= 2 && res.chupitos >= 2).toBe(false);
            }
          }
        }
      }
    }

    // Invariant sweep over all 40 BOARD_TILES
    expect(BOARD_TILES).toHaveLength(40);
    for (const tile of BOARD_TILES) {
      const checks = [];
      if (tile.buyCost) checks.push({ context: 'buy', raw: tile.buyCost });
      if (tile.upgradeCost) checks.push({ context: 'upgrade', raw: tile.upgradeCost });
      if (tile.drinkPenalty) checks.push({ context: 'tax', raw: tile.drinkPenalty });
      if (Array.isArray(tile.rent)) {
        for (const r of tile.rent) {
          checks.push({ context: 'rent', raw: r });
        }
      }

      for (const { context, raw } of checks) {
        // suave + clasico: no mediosVasos, no chupitos; buy between 1 and 3 tragos
        const sc = applyIntensity(raw, 'suave', { drinkPreset: 'clasico', context });
        expect(sc.mediosVasos).toBe(0);
        expect(sc.chupitos).toBe(0);
        if (context === 'buy') {
          expect(sc.tragos).toBeGreaterThanOrEqual(1);
          expect(sc.tragos).toBeLessThanOrEqual(3);
        }

        // suave + cerveza: no chupitos (hidalgos)
        const sb = applyIntensity(raw, 'suave', { drinkPreset: 'cerveza', context });
        expect(sb.chupitos).toBe(0);

        // normal + clasico
        const nc = applyIntensity(raw, 'normal', { drinkPreset: 'clasico', context });
        if (context === 'buy' || context === 'upgrade') {
          expect(nc.mediosVasos).toBe(0);
          expect(nc.chupitos).toBe(0);
        }
        if (context === 'rent') {
          expect(nc.mediosVasos).toBe(0);
          const rawNormalized = toDrinkAmount(raw);
          if (rawNormalized.chupitos === 0) {
            expect(nc.chupitos).toBe(0);
          } else {
            expect(nc.chupitos).toBe(rawNormalized.chupitos);
          }
        }
        if (context === 'tax') {
          expect(nc.mediosVasos).toBe(0);
          expect(nc.chupitos).toBe(toDrinkAmount(raw).chupitos);
        }

        // normal + cerveza preserves base values exactly
        const nb = applyIntensity(raw, 'normal', { drinkPreset: 'cerveza', context });
        expect(nb).toEqual(toDrinkAmount(raw));

        // hardcore (clasico & cerveza): rents never overflow to 2 medios vasos + 2 chupitos
        if (context === 'rent') {
          const hc = applyIntensity(raw, 'hardcore', { drinkPreset: 'clasico', context });
          const hb = applyIntensity(raw, 'hardcore', { drinkPreset: 'cerveza', context });
          expect(hc.mediosVasos >= 2 && hc.chupitos >= 2).toBe(false);
          expect(hb.mediosVasos >= 2 && hb.chupitos >= 2).toBe(false);
        }
      }
    }
  });

  it('scales jail, salida, loser punishment and card tragos helpers accurately', () => {
    // getJailBailDrink
    expect(getJailBailDrink('suave', 'clasico')).toEqual({ tragos: 2, mediosVasos: 0, chupitos: 0 });
    expect(getJailBailDrink('normal', 'clasico')).toEqual({ tragos: 3, mediosVasos: 0, chupitos: 0 });
    expect(getJailBailDrink('hardcore', 'cerveza')).toEqual({ tragos: 4, mediosVasos: 0, chupitos: 0 });

    // getJailFailDrink
    expect(getJailFailDrink('suave', 'clasico')).toEqual({ tragos: 2, mediosVasos: 0, chupitos: 0 });
    expect(getJailFailDrink('suave', 'cerveza')).toEqual({ tragos: 3, mediosVasos: 0, chupitos: 0 });
    expect(getJailFailDrink('normal', 'clasico')).toEqual({ tragos: 3, mediosVasos: 0, chupitos: 0 });
    expect(getJailFailDrink('normal', 'cerveza')).toEqual({ tragos: 0, mediosVasos: 1, chupitos: 0 });
    expect(getJailFailDrink('hardcore', 'cerveza')).toEqual({ tragos: 0, mediosVasos: 1, chupitos: 0 });

    // getSalidaRewardTragos
    expect(getSalidaRewardTragos(false, 'suave')).toBe(2);
    expect(getSalidaRewardTragos(true, 'suave')).toBe(3);
    expect(getSalidaRewardTragos(false, 'normal')).toBe(3);
    expect(getSalidaRewardTragos(true, 'normal')).toBe(4);
    expect(getSalidaRewardTragos(false, 'hardcore')).toBe(4);
    expect(getSalidaRewardTragos(true, 'hardcore')).toBe(5);

    // getLoserPunishmentDrink
    expect(getLoserPunishmentDrink('suave', 'clasico')).toEqual({
      tragos: 3,
      mediosVasos: 0,
      chupitos: 0,
    });
    expect(getLoserPunishmentDrink('suave', 'cerveza')).toEqual({
      tragos: 0,
      mediosVasos: 1,
      chupitos: 0,
    });
    expect(getLoserPunishmentDrink('normal', 'clasico')).toEqual({
      tragos: 0,
      mediosVasos: 0,
      chupitos: 1,
    });
    expect(getLoserPunishmentDrink('hardcore', 'cerveza')).toEqual({
      tragos: 0,
      mediosVasos: 0,
      chupitos: 2,
    });

    // scaleCardTragos
    expect(scaleCardTragos(5, 'suave', 'clasico')).toBe(3);
    expect(scaleCardTragos(5, 'suave', 'cerveza')).toBe(4);
    expect(scaleCardTragos(5, 'normal', 'clasico')).toBe(5);
    expect(scaleCardTragos(5, 'hardcore', 'clasico')).toBe(8);
    expect(scaleCardTragos(5, 'hardcore', 'cerveza')).toBe(8);
  });
});

describe('boardData & cardsData integrity', () => {
  it('precomputes GROUP_TILE_IDS_MAP for O(1) lookup and exports UI metadata', () => {
    expect(GROUP_TILE_IDS_MAP instanceof Map).toBe(true);
    expect(getGroupTileIds('azul_marino')).toEqual([37, 39]);
    expect(getGroupTileIds('verde')).toEqual([31, 32, 34]);
    expect(getGroupTileIds('inexistente')).toEqual([]);

    expect(COLOR_GROUP_HEX.azul_marino).toBe('#2563EB');
    expect(COLOR_GROUP_HEX.estacion).toBe('#6B7280');
    expect(TILE_TYPE_LABELS.comunidad).toBe('Caja de Comunidad');
    expect(PLAYER_COLORS).toHaveLength(8);
    for (const pc of PLAYER_COLORS) {
      expect(pc).toHaveProperty('hex');
      expect(pc).toHaveProperty('name');
      expect(pc).toHaveProperty('textColor');
      expect(pc).not.toHaveProperty('ring');
      expect(pc).not.toHaveProperty('bg');
    }
    expect(END_MODES.rondas).toBeTruthy();
    expect(END_MODES.muerte_subita).toBeTruthy();
    expect(END_MODES.infinita).toBeTruthy();
  });

  it('getCardEffectiveDetails never shows x2 on non-scaling cards and scales cards accurately', () => {
    const c9 = getCardById('comunidad', 'C9');
    const s12 = getCardById('suerte', 'S12');
    const c1 = getCardById('comunidad', 'C1');
    const c5 = getCardById('comunidad', 'C5');
    const c4 = getCardById('comunidad', 'C4');

    expect(c9.scalesWithIntensity).toBe(false);
    expect(s12.scalesWithIntensity).toBe(false);
    expect(getCardEffectiveDetails(c9, 'hardcore', 'clasico').scales).toBe(false);
    expect(getCardEffectiveDetails(c9, 'hardcore', 'clasico').badgeText).not.toContain('x2');
    expect(getCardEffectiveDetails(s12, 'hardcore', 'clasico').badgeText).not.toContain('x2');

    const c1Hardcore = getCardEffectiveDetails(c1, 'hardcore', 'cerveza');
    expect(c1Hardcore.scales).toBe(true);
    expect(c1Hardcore.badgeText).toBe('🔥 Hardcore');
    expect(c1Hardcore.effectiveSummary).toContain('8 Sorbos');

    const c5SuaveCerveza = getCardEffectiveDetails(c5, 'suave', 'cerveza');
    expect(c5SuaveCerveza.effectiveSummary).toContain('1 Medio vaso');
    expect(c5SuaveCerveza.badgeText).toContain('Hidalgo');

    const c5SuaveClasico = getCardEffectiveDetails(c5, 'suave', 'clasico');
    expect(c5SuaveClasico.effectiveSummary).toContain('4 Tragos');

    const sr1 = getCardById('suerte', 'SR1');
    const sr1Details = getCardEffectiveDetails(sr1, 'suave', 'clasico');
    expect(sr1Details.isChallenge).toBe(true);
    expect(sr1Details.scales).toBe(false);
    expect(sr1Details.badgeText).toContain('RETO DE PREVIA');
    expect(sr1Details.fallbackDrink).toEqual({ tragos: 2, mediosVasos: 0, chupitos: 0 });
    expect(sr1Details.effectiveSummary).toContain('2 Tragos');

    const sr1Hardcore = getCardEffectiveDetails(sr1, 'hardcore', 'cerveza');
    expect(sr1Hardcore.fallbackDrink).toEqual({ tragos: 3, mediosVasos: 0, chupitos: 0 });
    expect(sr1Hardcore.effectiveSummary).toContain('3 Sorbos');

    expect(c4.text).toContain('hasta tu próximo turno');
    expect(CARDS_DATA.suerte.filter((c) => !c.isChallenge)).toHaveLength(12);
    expect(CARDS_DATA.comunidad.filter((c) => !c.isChallenge)).toHaveLength(12);
    expect(CARDS_DATA.suerte.filter((c) => c.isChallenge)).toHaveLength(6);
    expect(CARDS_DATA.comunidad.filter((c) => c.isChallenge)).toHaveLength(8);
  });
});
