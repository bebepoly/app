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

export function multiplyDrink(drink, factor = 1) {
  return {
    tragos: (drink.tragos || 0) * factor,
    mediosVasos: (drink.mediosVasos || 0) * factor,
    chupitos: (drink.chupitos || 0) * factor,
  };
}

export function addDrinks(a, b) {
  return {
    tragos: (a.tragos || 0) + (b.tragos || 0),
    mediosVasos: (a.mediosVasos || 0) + (b.mediosVasos || 0),
    chupitos: (a.chupitos || 0) + (b.chupitos || 0),
  };
}

/**
 * Applies game intensity mode:
 * - suave: converts every Chupito into Medio vaso
 * - normal: keeps exact drink
 * - hardcore: doubles rents and card drinks (when isRentOrCard === true)
 */
export function applyIntensity(drink, intensity = 'normal', { isRentOrCard = false } = {}) {
  let next = {
    tragos: drink.tragos || 0,
    mediosVasos: drink.mediosVasos || 0,
    chupitos: drink.chupitos || 0,
  };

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

export function getDrinkPoints(drink) {
  if (!drink) return 0;
  return (
    (drink.tragos || 0) * DRINK_WEIGHTS.tragos +
    (drink.mediosVasos || 0) * DRINK_WEIGHTS.mediosVasos +
    (drink.chupitos || 0) * DRINK_WEIGHTS.chupitos
  );
}

export function isDrinkEmpty(drink) {
  return !drink || ((drink.tragos || 0) === 0 && (drink.mediosVasos || 0) === 0 && (drink.chupitos || 0) === 0);
}

export function formatDrink(drink, { withEmoji = true } = {}) {
  if (!drink) return '0 tragos';
  const parts = [];

  if (drink.chupitos > 0) {
    const label = drink.chupitos === 1 ? '1 Chupito' : `${drink.chupitos} Chupitos`;
    parts.push(withEmoji ? `🥃 ${label}` : label);
  }
  if (drink.mediosVasos > 0) {
    const label = drink.mediosVasos === 1 ? 'Medio vaso' : `${drink.mediosVasos} Medios vasos`;
    parts.push(withEmoji ? `🥤 ${label}` : label);
  }
  if (drink.tragos > 0) {
    const label = drink.tragos === 1 ? '1 trago' : `${drink.tragos} tragos`;
    parts.push(withEmoji ? `🍺 ${label}` : label);
  }

  return parts.length > 0 ? parts.join(' + ') : (withEmoji ? '✨ Nada' : 'Nada');
}

export function getPropertyBuyPoints(tile) {
  return getDrinkPoints(parseDrinkString(tile.buyCost));
}
