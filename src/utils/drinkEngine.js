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
 * Applies game intensity mode differentiated by drink preset and context.
 *
 * Options:
 * - isRentOrCard: legacy flag mapped to context 'rent' when context is omitted
 * - drinkPreset: 'clasico' (copas/cubatas) | 'cerveza' (birras)
 * - context: 'buy' | 'upgrade' | 'tax' | 'jail' | 'rent' | 'card'
 */
export function applyIntensity(
  drink,
  intensity = 'normal',
  { isRentOrCard = false, drinkPreset = 'clasico', context = null } = {}
) {
  const d = toDrinkAmount(drink);
  if (isDrinkEmpty(d)) return emptyDrink();

  const effectiveContext = context || (isRentOrCard ? 'rent' : 'buy');
  const isRentOrCardEffective =
    isRentOrCard || effectiveContext === 'rent' || effectiveContext === 'card';
  const preset = drinkPreset === 'cerveza' ? 'cerveza' : 'clasico';

  if (intensity === 'suave') {
    if (preset === 'clasico') {
      const units = d.tragos + d.mediosVasos * 4 + d.chupitos * 7;
      let tragos = 1;
      if (!isRentOrCardEffective) {
        if (units <= 2) tragos = 1;
        else if (units <= 4) tragos = 2;
        else tragos = 3;
      } else {
        if (units <= 1) tragos = 1;
        else if (units <= 3) tragos = 2;
        else if (units <= 6) tragos = 3;
        else if (units <= 9) tragos = 4;
        else tragos = 5;
      }
      return { tragos, mediosVasos: 0, chupitos: 0 };
    }

    // suave + cerveza
    if (!isRentOrCardEffective) {
      if (d.chupitos > 0) {
        return { tragos: 0, mediosVasos: d.chupitos, chupitos: 0 };
      }
      if (d.mediosVasos > 0) {
        return {
          tragos: 3 * d.mediosVasos + (d.tragos > 0 ? Math.ceil(d.tragos * 0.5) : 0),
          mediosVasos: 0,
          chupitos: 0,
        };
      }
      return {
        tragos: d.tragos <= 2 ? d.tragos : Math.max(2, Math.round(d.tragos * 0.75)),
        mediosVasos: 0,
        chupitos: 0,
      };
    }

    const totalMV = d.mediosVasos + d.chupitos;
    if (totalMV > 0) {
      const excessMV = Math.max(0, totalMV - 1);
      const softenedTragos = d.tragos > 0 ? Math.max(1, Math.round(d.tragos * 0.7)) : 0;
      return {
        tragos: softenedTragos + excessMV * 2,
        mediosVasos: Math.min(1, totalMV),
        chupitos: 0,
      };
    }
    return {
      tragos: d.tragos <= 2 ? d.tragos : Math.max(2, Math.round(d.tragos * 0.75)),
      mediosVasos: 0,
      chupitos: 0,
    };
  }

  if (intensity === 'hardcore') {
    if (!isRentOrCardEffective) {
      return { tragos: d.tragos, mediosVasos: d.mediosVasos, chupitos: d.chupitos };
    }

    const scaledTragos = d.tragos > 0 ? Math.ceil(d.tragos * 1.5) : 0;

    if (preset === 'clasico') {
      if (d.chupitos > 0) {
        if (d.mediosVasos > 0 || d.tragos >= 2) {
          return {
            tragos: d.mediosVasos > 0 ? 2 : 0,
            mediosVasos: 0,
            chupitos: Math.min(2, d.chupitos + 1),
          };
        }
        return {
          tragos: 2,
          mediosVasos: 0,
          chupitos: d.chupitos,
        };
      }
      if (d.mediosVasos > 0) {
        return {
          tragos: scaledTragos + 2 + Math.max(0, d.mediosVasos - 1) * 3,
          mediosVasos: Math.min(1, d.mediosVasos),
          chupitos: 0,
        };
      }
      return { tragos: scaledTragos, mediosVasos: 0, chupitos: 0 };
    }

    // hardcore + cerveza
    if (d.chupitos > 0) {
      if (d.mediosVasos > 0) {
        return {
          tragos: 0,
          mediosVasos: 0,
          chupitos: Math.min(2, d.chupitos + 1),
        };
      }
      return {
        tragos: scaledTragos + 2,
        mediosVasos: 0,
        chupitos: d.chupitos,
      };
    }
    if (d.mediosVasos > 0) {
      return {
        tragos: d.tragos > 0 ? Math.min(4, scaledTragos) : 0,
        mediosVasos: 0,
        chupitos: Math.min(2, d.mediosVasos),
      };
    }
    return { tragos: scaledTragos, mediosVasos: 0, chupitos: 0 };
  }

  // normal
  if (preset === 'cerveza') {
    return { tragos: d.tragos, mediosVasos: d.mediosVasos, chupitos: d.chupitos };
  }

  // normal + clasico
  if (effectiveContext === 'buy' || effectiveContext === 'upgrade') {
    const baseTragos = d.mediosVasos > 0 && d.tragos > 0 ? Math.ceil(d.tragos * 0.5) : d.tragos;
    return {
      tragos: baseTragos + d.mediosVasos * 4 + d.chupitos * 5,
      mediosVasos: 0,
      chupitos: 0,
    };
  }

  if (effectiveContext === 'tax' || effectiveContext === 'jail') {
    return {
      tragos: d.tragos + d.mediosVasos * 3,
      mediosVasos: 0,
      chupitos: d.chupitos,
    };
  }

  // normal + clasico + rent/card
  if (d.chupitos > 0) {
    return {
      tragos: d.tragos + d.mediosVasos * 3,
      mediosVasos: 0,
      chupitos: d.chupitos,
    };
  }
  if (d.mediosVasos > 0) {
    return {
      tragos: d.mediosVasos * 4 + (d.tragos > 0 ? Math.ceil(d.tragos * 0.5) : 0),
      mediosVasos: 0,
      chupitos: 0,
    };
  }
  return { tragos: d.tragos, mediosVasos: 0, chupitos: 0 };
}

export function getJailBailDrink(intensity = 'normal', drinkPreset = 'clasico') {
  void drinkPreset;
  if (intensity === 'suave') return { tragos: 2, mediosVasos: 0, chupitos: 0 };
  if (intensity === 'hardcore') return { tragos: 4, mediosVasos: 0, chupitos: 0 };
  return { tragos: 3, mediosVasos: 0, chupitos: 0 };
}

export function getJailFailDrink(intensity = 'normal', drinkPreset = 'clasico') {
  return applyIntensity({ tragos: 0, mediosVasos: 1, chupitos: 0 }, intensity, {
    context: 'jail',
    drinkPreset,
  });
}

export function getSalidaRewardTragos(exact = false, intensity = 'normal', drinkPreset = 'clasico') {
  void drinkPreset;
  if (intensity === 'suave') return exact ? 3 : 2;
  if (intensity === 'hardcore') return exact ? 5 : 4;
  return exact ? 4 : 3;
}

export function getLoserPunishmentDrink(intensity = 'normal', drinkPreset = 'clasico') {
  if (intensity === 'suave') {
    return drinkPreset === 'cerveza'
      ? { tragos: 0, mediosVasos: 1, chupitos: 0 }
      : { tragos: 3, mediosVasos: 0, chupitos: 0 };
  }
  if (intensity === 'hardcore') return { tragos: 0, mediosVasos: 0, chupitos: 2 };
  return { tragos: 0, mediosVasos: 0, chupitos: 1 };
}

export function scaleCardTragos(baseTragos, intensity = 'normal', drinkPreset = 'clasico') {
  return applyIntensity({ tragos: baseTragos, mediosVasos: 0, chupitos: 0 }, intensity, {
    isRentOrCard: true,
    drinkPreset,
  }).tragos;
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
  { isRentOrCard = false, context = null, withEmoji = true } = {}
) {
  const scaled = applyIntensity(toDrinkAmount(rawAmount), intensity, {
    isRentOrCard,
    drinkPreset,
    context,
  });
  return formatDrink(scaled, drinkPreset, { withEmoji });
}

export function getPropertyBuyPoints(tile) {
  return getDrinkAlcoholPoints(toDrinkAmount(tile?.buyCost));
}
