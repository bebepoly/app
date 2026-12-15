import { applyIntensity, formatDrink } from '../utils/drinkEngine.js';

export const CARDS_DATA = {
  suerte: [
    {
      id: 'S1',
      deck: 'suerte',
      title: 'Avanza hasta la Salida',
      text: 'Ve directo a la casilla 0 y reparte 4 tragos.',
      effect: 'MOVE_TO',
      target: 0,
      rewardDrinks: 4,
      scalesWithIntensity: true,
    },
    {
      id: 'S2',
      deck: 'suerte',
      title: '¡Redada policial!',
      text: 'Ve directo a la Cárcel (casilla 10) sin pasar por la Salida.',
      effect: 'GO_TO_JAIL',
      scalesWithIntensity: false,
    },
    {
      id: 'S3',
      deck: 'suerte',
      title: 'Invitas a la ronda',
      text: 'Bebe 1 trago por cada propiedad que tengas en tu poder.',
      effect: 'DRINK_PER_PROPERTY',
      amount: 1,
      scalesWithIntensity: true,
    },
    {
      id: 'S4',
      deck: 'suerte',
      title: 'Error del camarero a tu favor',
      text: 'Te ponen doble copa gratis. Reparte medio vaso entre quien elijas.',
      effect: 'DISTRIBUTE_DRINK',
      drinkType: 'medio_vaso',
      amount: 1,
      scalesWithIntensity: true,
    },
    {
      id: 'S5',
      deck: 'suerte',
      title: 'Te saltas la cola del VIP',
      text: 'Avanza hasta Paseo del Coma Etílico (casilla 39).',
      effect: 'MOVE_TO',
      target: 39,
      scalesWithIntensity: false,
    },
    {
      id: 'S6',
      deck: 'suerte',
      title: 'Multa por tirar el vaso',
      text: 'Bebes 2 tragos y se suman 2 tragos al bote del Parking.',
      effect: 'DRINK_AND_POT',
      drinkAmount: 2,
      potAdd: 2,
      scalesWithIntensity: true,
    },
    {
      id: 'S7',
      deck: 'suerte',
      title: 'Viaje exprés',
      text: 'Avanza hasta la estación más cercana. Si tiene dueño, bebes el doble.',
      effect: 'MOVE_NEAREST_STATION',
      multiplier: 2,
      scalesWithIntensity: true,
    },
    {
      id: 'S8',
      deck: 'suerte',
      title: 'Rey de la pista',
      text: 'Elige a dos jugadores; ambos beben 2 tragos cada uno.',
      effect: 'DISTRIBUTE_TRAGOS',
      amount: 4,
      splitPairs: true,
      scalesWithIntensity: true,
    },
    {
      id: 'S9',
      deck: 'suerte',
      title: 'Retrocede 3 casillas',
      text: 'Vuelve 3 casillas hacia atrás y ejecuta la casilla.',
      effect: 'MOVE_RELATIVE',
      steps: -3,
      scalesWithIntensity: false,
    },
    {
      id: 'S10',
      deck: 'suerte',
      title: 'Te has olvidado el DNI',
      text: 'Pierdes tu próximo turno o bebes 3 tragos para librarte.',
      effect: 'CHOICE_SKIP_OR_DRINK',
      drinkAmount: 3,
      scalesWithIntensity: true,
    },
    {
      id: 'S11',
      deck: 'suerte',
      title: 'Patrocinio de la casa',
      text: 'Todos los jugadores menos tú beben 1 trago.',
      effect: 'ALL_OTHERS_DRINK',
      amount: 1,
      scalesWithIntensity: true,
    },
    {
      id: 'S12',
      deck: 'suerte',
      title: 'Sales de la Cárcel Gratis',
      text: 'Guárdala en tu inventario para evitar la cárcel una vez.',
      effect: 'GET_JAIL_FREE_CARD',
      scalesWithIntensity: false,
    },
  ],
  comunidad: [
    {
      id: 'C1',
      deck: 'comunidad',
      title: 'Es tu cumpleaños',
      text: 'Todos brindan por ti. Reparte un total de 5 tragos como quieras.',
      effect: 'DISTRIBUTE_TRAGOS',
      amount: 5,
      scalesWithIntensity: true,
    },
    {
      id: 'C2',
      deck: 'comunidad',
      title: 'Gastos médicos por la resaca',
      text: 'Bebes medio vaso y se suman 3 tragos al bote del Parking.',
      effect: 'DRINK_MEDIO_VASO_AND_POT',
      potAdd: 3,
      scalesWithIntensity: true,
    },
    {
      id: 'C3',
      deck: 'comunidad',
      title: 'Hacienda te devuelve',
      text: 'Cobras de la banca: reparte 3 tragos a un solo jugador.',
      effect: 'DISTRIBUTE_TRAGOS',
      amount: 3,
      singleTarget: true,
      scalesWithIntensity: true,
    },
    {
      id: 'C4',
      deck: 'comunidad',
      title: 'Te toca hacer de Uber',
      text: 'Durante 1 ronda (hasta tu próximo turno), cada vez que otro jugador beba individualmente tú bebes 1 trago (o paga 4 tragos ahora).',
      effect: 'INFO_RULE_OR_DRINK',
      drinkAmount: 4,
      scalesWithIntensity: true,
    },
    {
      id: 'C5',
      deck: 'comunidad',
      title: 'Concurso de chupitos',
      text: 'Manda a un jugador a beberse 1 chupito (si se niega, te cede una propiedad).',
      effect: 'TARGET_CHUPITO_OR_PROPERTY',
      scalesWithIntensity: true,
    },
    {
      id: 'C6',
      deck: 'comunidad',
      title: 'Derrama en la comunidad',
      text: 'Bebe 2 tragos por cada Garito y 4 por cada Discoteca que tengas.',
      effect: 'DRINK_PER_UPGRADE',
      garito: 2,
      discoteca: 4,
      scalesWithIntensity: true,
    },
    {
      id: 'C7',
      deck: 'comunidad',
      title: 'Billete de 50€ en el suelo',
      text: 'Elige a un jugador para que se beba medio vaso.',
      effect: 'DISTRIBUTE_DRINK',
      drinkType: 'medio_vaso',
      amount: 1,
      scalesWithIntensity: true,
    },
    {
      id: 'C8',
      deck: 'comunidad',
      title: 'Control de alcoholemia',
      text: 'El jugador que menos haya bebido en la partida bebe 3 tragos.',
      effect: 'LEAST_DRUNK_PLAYER_DRINKS',
      amount: 3,
      scalesWithIntensity: true,
    },
    {
      id: 'C9',
      deck: 'comunidad',
      title: 'Bote de propinas',
      text: 'Suma 4 tragos al bote del Parking Gratuito.',
      effect: 'ADD_POT',
      potAdd: 4,
      scalesWithIntensity: false,
    },
    {
      id: 'C10',
      deck: 'comunidad',
      title: 'Inspección de Sanidad',
      text: 'Pierdes tu propiedad más barata a menos que te bebas medio vaso.',
      effect: 'CHOICE_LOSE_PROP_OR_MEDIO_VASO',
      scalesWithIntensity: true,
    },
    {
      id: 'C11',
      deck: 'comunidad',
      title: 'Brindis grupal',
      text: 'Todos beben 1 trago. El último en apoyar el vaso bebe otro más.',
      effect: 'ALL_DRINK',
      amount: 1,
      scalesWithIntensity: true,
    },
    {
      id: 'C12',
      deck: 'comunidad',
      title: 'Herencia del tío lejano',
      text: 'Te llevas una propiedad libre aleatoria del tablero gratis.',
      effect: 'CLAIM_RANDOM_FREE_PROPERTY',
      scalesWithIntensity: false,
    },
  ],
};

function fmtScaled(rawDrink, intensity, drinkPreset) {
  const scaled = applyIntensity(rawDrink, intensity, { isRentOrCard: true });
  return formatDrink(scaled, drinkPreset, { withEmoji: false });
}

/**
 * Devuelve textos y badges efectivos de una carta ya escalados según intensidad y preset.
 */
export function getCardEffectiveDetails(card, intensity = 'normal', drinkPreset = 'clasico') {
  if (!card) {
    return { badgeText: '', effectiveSummary: '', scales: false };
  }

  const scales = Boolean(card.scalesWithIntensity);
  let badgeText = '';
  if (scales) {
    if (intensity === 'hardcore') {
      badgeText = card.effect === 'MOVE_NEAREST_STATION' ? '🔥 x2 Hardcore (estación x4)' : '🔥 x2 Hardcore';
    } else if (intensity === 'suave') {
      badgeText = card.effect === 'TARGET_CHUPITO_OR_PROPERTY' ? '🍃 Chupito → Medio vaso' : '🍃 Modo Suave';
    }
  }

  let effectiveSummary = card.text;

  switch (card.effect) {
    case 'MOVE_TO':
      if (card.target === 0) {
        effectiveSummary = `Vas directo a la Salida y repartes ${fmtScaled(
          { tragos: card.rewardDrinks || 4, mediosVasos: 0, chupitos: 0 },
          intensity,
          drinkPreset
        )}.`;
      }
      break;
    case 'DRINK_PER_PROPERTY':
      effectiveSummary = `Bebes ${fmtScaled(
        { tragos: card.amount || 1, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )} por cada propiedad que tengas.`;
      break;
    case 'DISTRIBUTE_DRINK': {
      const raw =
        card.drinkType === 'medio_vaso'
          ? { tragos: 0, mediosVasos: card.amount || 1, chupitos: 0 }
          : { tragos: card.amount || 1, mediosVasos: 0, chupitos: 0 };
      effectiveSummary = `Eliges a un jugador para que reciba ${fmtScaled(raw, intensity, drinkPreset)}.`;
      break;
    }
    case 'DISTRIBUTE_TRAGOS': {
      const total = { tragos: card.amount || 3, mediosVasos: 0, chupitos: 0 };
      if (card.splitPairs) {
        const each = { tragos: (card.amount || 4) / 2, mediosVasos: 0, chupitos: 0 };
        effectiveSummary = `Eliges a 2 jugadores: cada uno bebe ${fmtScaled(each, intensity, drinkPreset)}.`;
      } else if (card.singleTarget) {
        effectiveSummary = `Mandar ${fmtScaled(total, intensity, drinkPreset)} a un solo jugador.`;
      } else {
        effectiveSummary = `Repartes un total de ${fmtScaled(total, intensity, drinkPreset)} como quieras.`;
      }
      break;
    }
    case 'DRINK_AND_POT':
      effectiveSummary = `Bebes ${fmtScaled(
        { tragos: card.drinkAmount || 2, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )} y se suman +${card.potAdd} al bote del Parking.`;
      break;
    case 'DRINK_MEDIO_VASO_AND_POT':
      effectiveSummary = `Bebes ${fmtScaled(
        { tragos: 0, mediosVasos: 1, chupitos: 0 },
        intensity,
        drinkPreset
      )} y se suman +${card.potAdd} al bote del Parking.`;
      break;
    case 'MOVE_NEAREST_STATION':
      effectiveSummary =
        intensity === 'hardcore'
          ? 'Avanzas a la estación más cercana; si tiene dueño, bebes el doble del alquiler (x4 con Hardcore).'
          : 'Avanzas a la estación más cercana; si tiene dueño, bebes el doble del alquiler.';
      break;
    case 'CHOICE_SKIP_OR_DRINK':
      effectiveSummary = `Pierdes tu próximo turno o bebes ${fmtScaled(
        { tragos: card.drinkAmount || 3, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )} para librarte.`;
      break;
    case 'ALL_OTHERS_DRINK':
      effectiveSummary = `Todos los demás jugadores beben ${fmtScaled(
        { tragos: card.amount || 1, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )}.`;
      break;
    case 'INFO_RULE_OR_DRINK':
      effectiveSummary = `Modo Uber durante 1 ronda (hasta tu próximo turno: +1 cada vez que otro beba individualmente) o pagas ${fmtScaled(
        { tragos: card.drinkAmount || 4, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )} ahora.`;
      break;
    case 'TARGET_CHUPITO_OR_PROPERTY':
      effectiveSummary = `Mandas ${fmtScaled(
        { tragos: 0, mediosVasos: 0, chupitos: 1 },
        intensity,
        drinkPreset
      )} a un jugador (si se niega, te cede una propiedad).`;
      break;
    case 'DRINK_PER_UPGRADE':
      effectiveSummary = `Bebes ${fmtScaled(
        { tragos: card.garito || 2, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )} por cada Garito y ${fmtScaled(
        { tragos: card.discoteca || 4, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )} por cada Discoteca.`;
      break;
    case 'LEAST_DRUNK_PLAYER_DRINKS':
      effectiveSummary = `El jugador que menos haya bebido recibe ${fmtScaled(
        { tragos: card.amount || 3, mediosVasos: 0, chupitos: 0 },
        intensity,
        drinkPreset
      )}.`;
      break;
    case 'CHOICE_LOSE_PROP_OR_MEDIO_VASO':
      effectiveSummary = `Pierdes tu propiedad más barata o bebes ${fmtScaled(
        { tragos: 0, mediosVasos: 1, chupitos: 0 },
        intensity,
        drinkPreset
      )}.`;
      break;
    case 'ALL_DRINK': {
      const base = fmtScaled({ tragos: card.amount || 1, mediosVasos: 0, chupitos: 0 }, intensity, drinkPreset);
      const extra = fmtScaled({ tragos: 1, mediosVasos: 0, chupitos: 0 }, intensity, drinkPreset);
      effectiveSummary = `Todos beben ${base}. El último en apoyar el vaso bebe ${extra} más.`;
      break;
    }
    case 'ADD_POT':
      effectiveSummary = `Suma +${card.potAdd} tragos al bote del Parking Gratuito (no se duplica en Hardcore).`;
      break;
    default:
      effectiveSummary = card.text;
      break;
  }

  return { badgeText, effectiveSummary, scales };
}

export function shuffleIds(cards) {
  const ids = cards.map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export function getCardById(deck, id) {
  return CARDS_DATA[deck].find((card) => card.id === id) || null;
}
