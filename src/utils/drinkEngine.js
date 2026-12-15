import { DRINK_PRESETS } from '../data/boardData.js';

/**
 * Drink representation:
 * { tragos: number, mediosVasos: number, chupitos: number }
 *
 * Weights for "Ranking de Borrachera" & "El Perdido":
 * - 1 trago = 1 pt
 * - 1 medio vaso = 3 pts
 * - 1 chupito = 4 pts
 */
export const DRINK_WEIGHTS = {
  tragos: 1,
  mediosVasos: 3,
  chupitos: 4,
};

export function emptyDrink() {
  return { tragos: 0, mediosVasos: 0, chupitos: 0 };
}

export function parseDrinkString(str) {
  const result = emptyDrink();
  if (!str || typeof str !== 'string') return result;

  const parts = str.split('+').map((p) => p.trim().toLowerCase());
  for (const part of parts) {
    if (part.includes('chupito')) {
      const match = part.match(/(\d+)/);
      result.chupitos += match ? parseInt(match[1], 10) : 1;
    } else if (part.includes('medio vaso')) {
      const match = part.match(/(\d+)/);
      result.mediosVasos += match ? parseInt(match[1], 10) : 1;
    } else if (part.includes('trago')) {
      const match = part.match(/(\d+)/);
      result.tragos += match ? parseInt(match[1], 10) : 1;
    }
  }
  return result;
}

export function toDrinkAmount(input) {
  if (!input) return emptyDrink();
  if (typeof input === 'string') return parseDrinkString(input);
  if (typeof input === 'object') {
    return {
      tragos: Math.max(0, Number(input.tragos) || 0),
      mediosVasos: Math.max(0, Number(input.mediosVasos) || 0),
      chupitos: Math.max(0, Number(input.chupitos) || 0),
    };
  }
  return emptyDrink();
}

export function isDrinkEmpty(drink) {
  const normalized = toDrinkAmount(drink);
  return normalized.tragos === 0 && normalized.mediosVasos === 0 && normalized.chupitos === 0;
}

export function hasDrink(drink) {
  return !isDrinkEmpty(drink);
}

export function multiplyDrink(drink, factor = 1) {
  const normalized = toDrinkAmount(drink);
  return {
    tragos: normalized.tragos * factor,
    mediosVasos: normalized.mediosVasos * factor,
    chupitos: normalized.chupitos * factor,
  };
}

export function addDrinks(a, b) {
  const normA = toDrinkAmount(a);
  const normB = toDrinkAmount(b);
  return {
    tragos: normA.tragos + normB.tragos,
    mediosVasos: normA.mediosVasos + normB.mediosVasos,
    chupitos: normA.chupitos + normB.chupitos,
  };
}

/**
 * Applies game intensity mode:
 * - suave: converts every Chupito into Medio vaso
 * - normal: keeps exact drink
 * - hardcore: doubles rents and card drinks (when isRentOrCard === true)
 */
export function applyIntensity(drink, intensity = 'normal', { isRentOrCard = false } = {}) {
  let next = toDrinkAmount(drink);

  if (intensity === 'hardcore' && isRentOrCard) {
    next = multiplyDrink(next, 2);
  }

  if (intensity === 'suave' && next.chupitos > 0) {
    next = {
      ...next,
      mediosVasos: next.mediosVasos + next.chupitos,
      chupitos: 0,
    };
  }

  return next;
}

export function getDrinkAlcoholPoints(drink) {
  if (!drink) return 0;
  return (
    (drink.tragos || 0) * DRINK_WEIGHTS.tragos +
    (drink.mediosVasos || 0) * DRINK_WEIGHTS.mediosVasos +
    (drink.chupitos || 0) * DRINK_WEIGHTS.chupitos
  );
}

export function getDrinkPoints(drink) {
  return getDrinkAlcoholPoints(drink);
}

export function formatDrink(amount, presetOrOptions = 'clasico', maybeOptions = {}) {
  let drinkPreset = 'clasico';
  let options = maybeOptions;

  if (typeof presetOrOptions === 'object' && presetOrOptions !== null) {
    options = presetOrOptions;
    drinkPreset = options.drinkPreset || 'clasico';
  } else if (typeof presetOrOptions === 'string') {
    drinkPreset = presetOrOptions;
  }

  const { withEmoji = true } = options;
  const preset = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;
  const drink = toDrinkAmount(amount);
  const parts = [];

  for (const key of ['chupitos', 'mediosVasos', 'tragos']) {
    const count = drink[key];
    if (count > 0) {
      const unit = preset.units[key];
      const text = count === 1 ? `1 ${unit.singular}` : `${count} ${unit.plural}`;
      parts.push(withEmoji ? `${unit.emoji} ${text}` : text);
    }
  }

  if (parts.length > 0) return parts.join(' + ');
  return withEmoji ? '✨ Nada' : 'Nada';
}

export function formatTileDrink(
  rawAmount,
  intensity = 'normal',
  drinkPreset = 'clasico',
  { isRentOrCard = false, withEmoji = true } = {}
) {
  const scaled = applyIntensity(toDrinkAmount(rawAmount), intensity, { isRentOrCard });
  return formatDrink(scaled, drinkPreset, { withEmoji });
}

export function getPropertyBuyPoints(tile) {
  return getDrinkAlcoholPoints(toDrinkAmount(tile?.buyCost));
}
