import { applyIntensity, formatDrink, scaleCardTragos } from '../utils/drinkEngine.js';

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
    {
      id: 'SR1',
      deck: 'suerte',
      title: 'Categorías al ritmo',
      text: 'Elige un tema (marcas de cerveza, barrios, discotecas...) y dad una vuelta rápida sin repetir ni dudar 3 segundos.',
      isChallenge: true,
      category: 'Minijuego',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'SR2',
      deck: 'suerte',
      title: 'Mirada fija',
      text: 'Duelo de aguantar la mirada sin reírte contra el jugador de tu derecha durante 20 segundos.',
      isChallenge: true,
      category: 'Duelo',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'SR3',
      deck: 'suerte',
      title: 'El DJ de la mesa',
      text: 'Pon 15 segundos del último temazo que escuchaste. Si la mayoría no lo aprueba, te toca beber.',
      isChallenge: true,
      category: 'Votación',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'SR4',
      deck: 'suerte',
      title: 'Piropo improvisado',
      text: 'Dedícale un brindis épico y un piropo sincero al jugador que tengas enfrente sin reírte.',
      isChallenge: true,
      category: 'Verdad o Reto',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'SR5',
      deck: 'suerte',
      title: 'Sin decir nombres',
      text: 'Hasta tu próximo turno llama a los demás solo por apodos o color de ficha. Si fallas, bebes.',
      isChallenge: true,
      category: 'Regla Temporal',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 1, mediosVasos: 0, chupitos: 0 },
      modes: ['suave'],
    },
    {
      id: 'SR6',
      deck: 'suerte',
      title: 'Completa la letra',
      text: 'El jugador de tu izquierda dice un clásico de fiesta y tú cantas el estribillo durante 10 segundos.',
      isChallenge: true,
      category: 'Reto Musical',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave'],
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
    {
      id: 'CR1',
      deck: 'comunidad',
      title: 'Yo nunca clásico',
      text: 'Di un "Yo nunca..." de fiesta. Todo el que lo haya hecho levanta el vaso y cumple.',
      isChallenge: true,
      category: 'Yo Nunca',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'CR2',
      deck: 'comunidad',
      title: 'Señalad al más probable',
      text: 'A la de 3 señalad a quién se lía antes esta noche o pierde el móvil. Si no señalas a tiempo, bebes.',
      isChallenge: true,
      category: 'Votación',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'CR3',
      deck: 'comunidad',
      title: 'Confesión en 10 segundos',
      text: 'Cuenta sin rodeos cuál ha sido tu peor excusa para no salir (o el grupo te elige pregunta).',
      isChallenge: true,
      category: 'Verdad o Reto',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'CR4',
      deck: 'comunidad',
      title: 'Palabra prohibida',
      text: 'Elige una palabra común ("sí", "copa", "tío"...). Si la dices antes de tu próximo turno, bebes.',
      isChallenge: true,
      category: 'Minijuego',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'CR5',
      deck: 'comunidad',
      title: 'Piedra, papel o tijera',
      text: 'Reta al mejor de 1 a quien elijas de la mesa. Si pierdes, te toca el castigo.',
      isChallenge: true,
      category: 'Duelo',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'CR6',
      deck: 'comunidad',
      title: 'Tararea el temazo',
      text: 'Tararea 15 segundos una canción conocida sin decir la letra. Si nadie la acierta, bebes.',
      isChallenge: true,
      category: 'Reto Musical',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave', 'normal'],
    },
    {
      id: 'CR7',
      deck: 'comunidad',
      title: 'Mano cambiada',
      text: 'Hasta tu próximo turno, cada vez que bebas tienes que hacerlo con la mano no dominante.',
      isChallenge: true,
      category: 'Regla Temporal',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 1, mediosVasos: 0, chupitos: 0 },
      modes: ['suave'],
    },
    {
      id: 'CR8',
      deck: 'comunidad',
      title: 'Último mensaje',
      text: 'Lee en voz alta el último mensaje apto para todos que enviaste hoy por WhatsApp y explica el contexto.',
      isChallenge: true,
      category: 'Confesión',
      effect: 'PARTY_CHALLENGE',
      scalesWithIntensity: false,
      fallbackDrink: { tragos: 2, mediosVasos: 0, chupitos: 0 },
      modes: ['suave'],
    },
  ],
};

export const RENT_CHALLENGES = [
  {
    id: 'RC1',
    title: 'Brindis de campeón',
    text: 'Inventa un brindis épico de 5 segundos dedicado al dueño de la casilla.',
    category: 'Verdad o Reto',
    tier: 'suave',
  },
  {
    id: 'RC2',
    title: 'Imitación express',
    text: 'Imita la frase típica o el gesto característico de alguien de la mesa durante 10 segundos.',
    category: 'Minijuego',
    tier: 'suave',
  },
  {
    id: 'RC3',
    title: 'Mano izquierda',
    text: 'Comprométete a dar tu próximo sorbo con la mano no dominante y sin apoyar los codos.',
    category: 'Regla Temporal',
    tier: 'suave',
  },
  {
    id: 'RC4',
    title: 'Rima de taberna',
    text: 'Saca una rima rápida de dos versos usando el nombre de esta calle.',
    category: 'Reto Musical',
    tier: 'suave',
  },
  {
    id: 'RC5',
    title: 'Recomendación relámpago',
    text: 'Recomienda una peli, serie o temazo en 15 segundos y convence al dueño de la casilla.',
    category: 'Confesión',
    tier: 'suave',
  },
  {
    id: 'RC6',
    title: 'Pulso rápido',
    text: 'Gánale una partida al mejor de 1 de piedra, papel o tijera al dueño de la propiedad.',
    category: 'Duelo',
    tier: 'suave',
  },
  {
    id: 'RC7',
    title: 'Top 3 de previa',
    text: 'Di 3 cosas imprescindibles para tu previa ideal en menos de 10 segundos.',
    category: 'Minijuego',
    tier: 'suave',
  },
  {
    id: 'RC8',
    title: 'Votación express',
    text: 'La mesa vota en 5 segundos si tu excusa para escaquearte de beber cuela. Necesitas mayoría.',
    category: 'Votación',
    tier: 'suave',
  },
  {
    id: 'RC9',
    title: 'Confesión sin filtro',
    text: 'Cuenta tu anécdota más tierra trágame de fiesta en menos de 30 segundos.',
    category: 'Confesión',
    tier: 'picante',
  },
  {
    id: 'RC10',
    title: 'Verdad del dueño',
    text: 'El dueño de la casilla te hace una pregunta atrevida (sin pasarse) y respondes con total sinceridad.',
    category: 'Verdad o Reto',
    tier: 'picante',
  },
  {
    id: 'RC11',
    title: 'Yo nunca con riesgo',
    text: 'Lanza un "Yo nunca..." comprometido. Si nadie más lo ha hecho, te toca pagar el alquiler.',
    category: 'Yo Nunca',
    tier: 'picante',
  },
  {
    id: 'RC12',
    title: 'Foto de galería',
    text: 'Enseña la 5.ª foto más reciente de tu galería (solo si es apta) y cuenta su historia.',
    category: 'Verdad o Reto',
    tier: 'picante',
  },
  {
    id: 'RC13',
    title: 'Imita al casero',
    text: 'Representa durante 20 segundos cómo liga el dueño de la casilla cuando sale de noche.',
    category: 'Minijuego',
    tier: 'picante',
  },
  {
    id: 'RC14',
    title: 'Duelo de rimas',
    text: 'Tira un freestyle de 15 segundos mencionando al dueño y a otro colega de la mesa.',
    category: 'Reto Musical',
    tier: 'picante',
  },
  {
    id: 'RC15',
    title: 'Ranking en voz alta',
    text: 'Ordena a los que tienes a derecha e izquierda según quién aguanta más horas de after.',
    category: 'Votación',
    tier: 'picante',
  },
  {
    id: 'RC16',
    title: 'Desafío de aguante',
    text: '20 segundos de mirada fija o 15 segundos de sentadillas: elige el dueño de la casilla.',
    category: 'Duelo',
    tier: 'picante',
  },
];

export function getDeckCardsForMode(deckName, intensity = 'normal') {
  const deck = CARDS_DATA[deckName] || [];
  if (intensity === 'hardcore') {
    return deck.filter((c) => !c.isChallenge);
  }
  if (intensity === 'suave') {
    return deck.filter((c) => c.id !== 'C5');
  }
  return deck.filter((c) => !c.isChallenge || (Array.isArray(c.modes) && c.modes.includes('normal')));
}

export function getRentChallengeById(id) {
  return RENT_CHALLENGES.find((challenge) => challenge.id === id) || null;
}

export function shuffleRentChallengeIds(tier = null) {
  const pool = tier ? RENT_CHALLENGES.filter((c) => c.tier === tier) : RENT_CHALLENGES;
  return shuffleIds(pool);
}

function fmtScaled(rawDrink, intensity, drinkPreset) {
  const scaled = applyIntensity(rawDrink, intensity, { isRentOrCard: true, drinkPreset });
  return formatDrink(scaled, drinkPreset, { withEmoji: false });
}

/**
 * Devuelve textos y badges efectivos de una carta ya escalados según intensidad y preset.
 */
export function getCardEffectiveDetails(card, intensity = 'normal', drinkPreset = 'clasico') {
  if (!card) {
    return { badgeText: '', effectiveSummary: '', scales: false };
  }

  if (card.effect === 'PARTY_CHALLENGE') {
    const fallbackDrink = applyIntensity(
      card.fallbackDrink || { tragos: 2, mediosVasos: 0, chupitos: 0 },
      intensity,
      { isRentOrCard: true, drinkPreset }
    );
    const fallbackText = formatDrink(fallbackDrink, drinkPreset, { withEmoji: false });
    return {
      badgeText: '⚡ RETO DE PREVIA',
      effectiveSummary: `Cumple el reto o bebe ${fallbackText}`,
      scales: false,
      isChallenge: true,
      fallbackDrink,
      fallbackText,
    };
  }

  const scales = Boolean(card.scalesWithIntensity);
  let badgeText = '';
  if (scales) {
    if (intensity === 'hardcore') {
      badgeText =
        card.effect === 'MOVE_NEAREST_STATION' ? '🔥 Hardcore (alquiler reforzado)' : '🔥 Hardcore';
    } else if (intensity === 'suave') {
      badgeText =
        card.effect === 'TARGET_CHUPITO_OR_PROPERTY'
          ? drinkPreset === 'cerveza'
            ? '🍃 Hidalgo → Medio vaso'
            : '🍃 Modo Suave'
          : '🍃 Modo Suave';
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
      const scaledAmt = scaleCardTragos(card.amount || 3, intensity, drinkPreset);
      if (card.splitPairs) {
        const perTarget = Math.max(1, Math.floor(scaledAmt / 2));
        const eachText = formatDrink(
          { tragos: perTarget, mediosVasos: 0, chupitos: 0 },
          drinkPreset,
          { withEmoji: false }
        );
        effectiveSummary = `Eliges a 2 jugadores: cada uno bebe ${eachText}.`;
      } else {
        const totalText = formatDrink({ tragos: scaledAmt, mediosVasos: 0, chupitos: 0 }, drinkPreset, {
          withEmoji: false,
        });
        if (card.singleTarget) {
          effectiveSummary = `Mandar ${totalText} a un solo jugador.`;
        } else {
          effectiveSummary = `Repartes un total de ${totalText} como quieras.`;
        }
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
          ? 'Avanzas a la estación más cercana; si tiene dueño, bebes el doble del alquiler (reforzado por Hardcore).'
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
      effectiveSummary = `Suma +${card.potAdd} tragos al bote del Parking Gratuito (no escala con la intensidad).`;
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
