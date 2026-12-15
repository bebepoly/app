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
  hasDrink,
  isDrinkEmpty,
  multiplyDrink,
  parseDrinkString,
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

    // Suave converts chupitos into mediosVasos
    expect(applyIntensity(base, 'suave', { isRentOrCard: true })).toEqual({
      tragos: 2,
      mediosVasos: 3,
      chupitos: 0,
    });

    // Normal keeps exact amount
    expect(applyIntensity(base, 'normal', { isRentOrCard: true })).toEqual(base);

    // Hardcore doubles rents and cards, does not double non-rents
    expect(applyIntensity(base, 'hardcore', { isRentOrCard: true })).toEqual({
      tragos: 4,
      mediosVasos: 2,
      chupitos: 4,
    });
    expect(applyIntensity(base, 'hardcore', { isRentOrCard: false })).toEqual(base);
  });

  it('formats drinks across all 3 presets (clasico, cerveza, sin_alcohol)', () => {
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

    expect(formatDrink(single, 'sin_alcohol', { withEmoji: false })).toBe(
      '1 Gran prueba + 1 Reto + 1 Mini-reto'
    );
    expect(formatDrink(multi, 'sin_alcohol', { withEmoji: false })).toBe(
      '2 Grandes pruebas + 2 Retos + 2 Mini-retos'
    );

    expect(formatDrink(emptyDrink(), 'clasico')).toBe('✨ Nada');
    expect(DRINK_PRESETS.clasico && DRINK_PRESETS.cerveza && DRINK_PRESETS.sin_alcohol).toBeTruthy();
  });

  it('formatTileDrink combines toDrinkAmount, applyIntensity and formatDrink', () => {
    const tile39 = BOARD_TILES[39]; // rent[2] = { tragos: 0, mediosVasos: 1, chupitos: 1 }
    expect(
      formatTileDrink(tile39.rent[2], 'suave', 'cerveza', { isRentOrCard: true, withEmoji: false })
    ).toBe('2 Medios vasos');
    expect(
      formatTileDrink(tile39.rent[2], 'hardcore', 'sin_alcohol', {
        isRentOrCard: true,
        withEmoji: false,
      })
    ).toBe('2 Grandes pruebas + 2 Retos');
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
    expect(c1Hardcore.badgeText).toContain('x2');
    expect(c1Hardcore.effectiveSummary).toContain('10 Sorbos');

    const c5Suave = getCardEffectiveDetails(c5, 'suave', 'sin_alcohol');
    expect(c5Suave.effectiveSummary).toContain('1 Reto');

    expect(c4.text).toContain('hasta tu próximo turno');
    expect(CARDS_DATA.suerte).toHaveLength(12);
    expect(CARDS_DATA.comunidad).toHaveLength(12);
  });
});
