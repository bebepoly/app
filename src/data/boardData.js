/**
 * Helper conciso para definir cantidades de bebida estructuradas.
 * @param {number} tragos
 * @param {number} [mediosVasos=0]
 * @param {number} [chupitos=0]
 */
export function drink(tragos, mediosVasos = 0, chupitos = 0) {
  return { tragos, mediosVasos, chupitos };
}

export const COLOR_GROUP_HEX = {
  marron: '#B45309',
  celeste: '#38BDF8',
  rosa: '#EC4899',
  naranja: '#F97316',
  rojo: '#EF4444',
  amarillo: '#EAB308',
  verde: '#22C55E',
  azul_marino: '#2563EB',
  estacion: '#6B7280',
  servicio: '#14B8A6',
};

export const BOARD_TILES = [
  { id: 0, name: 'SALIDA: Barra Libre', type: 'salida', color: '#F5F1E6', actionText: 'Pasar: Repartes 3 tragos | Caer exacto: Repartes 4 tragos' },
  { id: 1, name: 'Calle Botellón', type: 'calle', group: 'marron', color: COLOR_GROUP_HEX.marron, buyCost: drink(1), upgradeCost: drink(1), rent: [drink(1), drink(2), drink(3)] },
  { id: 2, name: 'Caja de Comunidad', type: 'comunidad', color: '#38BDF8', actionText: 'Roba una tarjeta de Caja de Comunidad' },
  { id: 3, name: 'Plaza del Banco', type: 'calle', group: 'marron', color: COLOR_GROUP_HEX.marron, buyCost: drink(1), upgradeCost: drink(1), rent: [drink(1), drink(2), drink(3)] },
  { id: 4, name: 'Impuesto: Hielo y Vasos', type: 'impuesto', color: '#9CA3AF', drinkPenalty: drink(0, 1), potAdd: 3, actionText: 'Bebes 1 Medio vaso (+3 tragos al bote del Parking)' },
  { id: 5, name: 'Estación Línea Nocturna', type: 'estacion', group: 'estacion', color: COLOR_GROUP_HEX.estacion, buyCost: drink(2), rent: [drink(1), drink(2), drink(4), drink(0, 0, 1)] },
  { id: 6, name: 'Calle de las Tapas', type: 'calle', group: 'celeste', color: COLOR_GROUP_HEX.celeste, buyCost: drink(1), upgradeCost: drink(1), rent: [drink(1), drink(2), drink(3)] },
  { id: 7, name: 'Suerte', type: 'suerte', color: '#F59E0B', actionText: 'Roba una tarjeta de Suerte' },
  { id: 8, name: 'Avenida Caña y Tapa', type: 'calle', group: 'celeste', color: COLOR_GROUP_HEX.celeste, buyCost: drink(1), upgradeCost: drink(1), rent: [drink(1), drink(2), drink(3)] },
  { id: 9, name: 'Paseo de la Terraza', type: 'calle', group: 'celeste', color: COLOR_GROUP_HEX.celeste, buyCost: drink(2), upgradeCost: drink(1), rent: [drink(2), drink(3), drink(0, 1)] },
  { id: 10, name: 'CÁRCEL / Calabozo', type: 'carcel', color: '#FB7185', actionText: 'Solo de visita (si no estás detenido)' },
  { id: 11, name: 'Calle del Chupito', type: 'calle', group: 'rosa', color: COLOR_GROUP_HEX.rosa, buyCost: drink(2), upgradeCost: drink(2), rent: [drink(2), drink(3), drink(0, 1)] },
  { id: 12, name: 'Compañía Eléctrica (DJ)', type: 'servicio', group: 'servicio', color: COLOR_GROUP_HEX.servicio, buyCost: drink(2), actionText: '1 compañía: bebes mitad de tu tirada | 2 compañías: bebes tirada completa' },
  { id: 13, name: 'Plaza de la Previa', type: 'calle', group: 'rosa', color: COLOR_GROUP_HEX.rosa, buyCost: drink(2), upgradeCost: drink(2), rent: [drink(2), drink(3), drink(0, 1)] },
  { id: 14, name: 'Avenida del Cóctel', type: 'calle', group: 'rosa', color: COLOR_GROUP_HEX.rosa, buyCost: drink(2), upgradeCost: drink(2), rent: [drink(2), drink(3), drink(0, 1)] },
  { id: 15, name: 'Estación Taxi Madrugada', type: 'estacion', group: 'estacion', color: COLOR_GROUP_HEX.estacion, buyCost: drink(2), rent: [drink(1), drink(2), drink(4), drink(0, 0, 1)] },
  { id: 16, name: 'Calle del Garito', type: 'calle', group: 'naranja', color: COLOR_GROUP_HEX.naranja, buyCost: drink(2), upgradeCost: drink(2), rent: [drink(2), drink(3), drink(0, 1)] },
  { id: 17, name: 'Caja de Comunidad', type: 'comunidad', color: '#38BDF8', actionText: 'Roba una tarjeta de Caja de Comunidad' },
  { id: 18, name: 'Paseo del Pub', type: 'calle', group: 'naranja', color: COLOR_GROUP_HEX.naranja, buyCost: drink(2), upgradeCost: drink(2), rent: [drink(2), drink(3), drink(0, 1)] },
  { id: 19, name: 'Ronda de la Jarra', type: 'calle', group: 'naranja', color: COLOR_GROUP_HEX.naranja, buyCost: drink(3), upgradeCost: drink(2), rent: [drink(3), drink(0, 1), drink(1, 1)] },
  { id: 20, name: 'PARKING GRATUITO', type: 'parking', color: '#4ADE80', actionText: 'Repartes todo el bote de tragos acumulado en el centro' },
  { id: 21, name: 'Avenida del Karaoke', type: 'calle', group: 'rojo', color: COLOR_GROUP_HEX.rojo, buyCost: drink(3), upgradeCost: drink(3), rent: [drink(3), drink(0, 1), drink(1, 1)] },
  { id: 22, name: 'Suerte', type: 'suerte', color: '#F59E0B', actionText: 'Roba una tarjeta de Suerte' },
  { id: 23, name: 'Calle Pelea de Gallos', type: 'calle', group: 'rojo', color: COLOR_GROUP_HEX.rojo, buyCost: drink(3), upgradeCost: drink(3), rent: [drink(3), drink(0, 1), drink(1, 1)] },
  { id: 24, name: 'Plaza de la Fiesta', type: 'calle', group: 'rojo', color: COLOR_GROUP_HEX.rojo, buyCost: drink(3), upgradeCost: drink(3), rent: [drink(3), drink(0, 1), drink(2, 1)] },
  { id: 25, name: 'Estación Último Bus', type: 'estacion', group: 'estacion', color: COLOR_GROUP_HEX.estacion, buyCost: drink(2), rent: [drink(1), drink(2), drink(4), drink(0, 0, 1)] },
  { id: 26, name: 'Calle de la Resaca', type: 'calle', group: 'amarillo', color: COLOR_GROUP_HEX.amarillo, buyCost: drink(3), upgradeCost: drink(3), rent: [drink(3), drink(0, 1), drink(2, 1)] },
  { id: 27, name: 'Paseo de los Reservados', type: 'calle', group: 'amarillo', color: COLOR_GROUP_HEX.amarillo, buyCost: drink(3), upgradeCost: drink(3), rent: [drink(3), drink(0, 1), drink(2, 1)] },
  { id: 28, name: 'Compañía de Aguas (Hielo)', type: 'servicio', group: 'servicio', color: COLOR_GROUP_HEX.servicio, buyCost: drink(2), actionText: '1 compañía: bebes mitad de tu tirada | 2 compañías: bebes tirada completa' },
  { id: 29, name: 'Avenida del After', type: 'calle', group: 'amarillo', color: COLOR_GROUP_HEX.amarillo, buyCost: drink(0, 1), upgradeCost: drink(3), rent: [drink(4), drink(2, 1), drink(0, 0, 1)] },
  { id: 30, name: '¡VE A LA CÁRCEL!', type: 'ir_carcel', color: '#EF4444', actionText: 'Vas directo al Calabozo (casilla 10) sin pasar por Salida' },
  { id: 31, name: 'Calle Sala VIP', type: 'calle', group: 'verde', color: COLOR_GROUP_HEX.verde, buyCost: drink(0, 1), upgradeCost: drink(4), rent: [drink(0, 1), drink(2, 1), drink(0, 0, 1)] },
  { id: 32, name: 'Avenida Reservado Oro', type: 'calle', group: 'verde', color: COLOR_GROUP_HEX.verde, buyCost: drink(0, 1), upgradeCost: drink(4), rent: [drink(0, 1), drink(2, 1), drink(0, 0, 1)] },
  { id: 33, name: 'Caja de Comunidad', type: 'comunidad', color: '#38BDF8', actionText: 'Roba una tarjeta de Caja de Comunidad' },
  { id: 34, name: 'Paseo de la Discoteca', type: 'calle', group: 'verde', color: COLOR_GROUP_HEX.verde, buyCost: drink(0, 1), upgradeCost: drink(4), rent: [drink(1, 1), drink(3, 1), drink(0, 0, 1)] },
  { id: 35, name: 'Estación Uber Black', type: 'estacion', group: 'estacion', color: COLOR_GROUP_HEX.estacion, buyCost: drink(2), rent: [drink(1), drink(2), drink(4), drink(0, 0, 1)] },
  { id: 36, name: 'Suerte', type: 'suerte', color: '#F59E0B', actionText: 'Roba una tarjeta de Suerte' },
  { id: 37, name: 'Avenida del Champagne', type: 'calle', group: 'azul_marino', color: COLOR_GROUP_HEX.azul_marino, buyCost: drink(0, 1), upgradeCost: drink(0, 1), rent: [drink(2, 1), drink(0, 0, 1), drink(2, 0, 1)] },
  { id: 38, name: 'Impuesto de Lujo: Botella', type: 'impuesto', color: '#9CA3AF', drinkPenalty: drink(0, 0, 1), potAdd: 5, actionText: 'Bebes 1 Chupito (+5 tragos al bote del Parking)' },
  { id: 39, name: 'Paseo del Coma Etílico', type: 'calle', group: 'azul_marino', color: COLOR_GROUP_HEX.azul_marino, buyCost: drink(0, 0, 1), upgradeCost: drink(0, 1), rent: [drink(3, 1), drink(0, 0, 1), drink(0, 1, 1)] },
];

export const BUYABLE_TYPES = ['calle', 'estacion', 'servicio'];

export const STATION_IDS = [5, 15, 25, 35];
export const UTILITY_IDS = [12, 28];

export const TILE_TYPE_LABELS = {
  salida: 'Salida',
  propiedad: 'Propiedad',
  calle: 'Propiedad',
  estacion: 'Estación',
  servicio: 'Compañía',
  suerte: 'Suerte',
  comunidad: 'Caja de Comunidad',
  impuesto: 'Impuesto',
  carcel: 'Cárcel / Visita',
  parking: 'Parking Gratis',
  ir_carcel: 'Ir a la Cárcel',
};

export const COLOR_GROUP_LABELS = {
  marron: 'Marrón',
  celeste: 'Celeste',
  rosa: 'Rosa',
  naranja: 'Naranja',
  rojo: 'Rojo',
  amarillo: 'Amarillo',
  verde: 'Verde',
  azul_marino: 'Azul Marino',
  estacion: 'Estaciones',
  servicio: 'Compañías',
};

export const GROUP_TILE_IDS_MAP = new Map();
for (const tile of BOARD_TILES) {
  if (tile.group) {
    const ids = GROUP_TILE_IDS_MAP.get(tile.group) || [];
    ids.push(tile.id);
    GROUP_TILE_IDS_MAP.set(tile.group, ids);
  }
}

export const UPGRADE_NAMES = ['Base', 'Garito', 'Discoteca'];

export const PLAYER_COLORS = [
  { hex: '#F59E0B', name: 'Ámbar', textColor: '#12100B' },
  { hex: '#F43F5E', name: 'Fucsia', textColor: '#12100B' },
  { hex: '#06B6D4', name: 'Cian', textColor: '#12100B' },
  { hex: '#10B981', name: 'Esmeralda', textColor: '#12100B' },
  { hex: '#7C3AED', name: 'Violeta', textColor: '#F5F1E6' },
  { hex: '#F97316', name: 'Naranja', textColor: '#12100B' },
  { hex: '#84CC16', name: 'Lima', textColor: '#12100B' },
  { hex: '#38BDF8', name: 'Cielo', textColor: '#12100B' },
];

export const DRINK_PRESETS = {
  clasico: {
    id: 'clasico',
    label: 'Clásico',
    emoji: '🍺',
    description: 'Tragos, medios vasos y chupitos de toda la vida.',
    units: {
      tragos: { singular: 'Trago', plural: 'Tragos', emoji: '🍺' },
      mediosVasos: { singular: 'Medio vaso', plural: 'Medios vasos', emoji: '🥤' },
      chupitos: { singular: 'Chupito', plural: 'Chupitos', emoji: '🥃' },
    },
  },
  cerveza: {
    id: 'cerveza',
    label: 'Cerveza',
    emoji: '🍻',
    description: 'Pensado para jugar con latas o pintas: sorbos, medios vasos e hidalgos.',
    units: {
      tragos: { singular: 'Sorbo', plural: 'Sorbos', emoji: '🍺' },
      mediosVasos: { singular: 'Medio vaso', plural: 'Medios vasos', emoji: '🥤' },
      chupitos: { singular: 'Hidalgo', plural: 'Hidalgos', emoji: '🍻' },
    },
  },
  sin_alcohol: {
    id: 'sin_alcohol',
    label: 'Sin alcohol',
    emoji: '🎯',
    description: 'Sustituye las bebidas por mini-retos, retos y grandes pruebas.',
    units: {
      tragos: { singular: 'Mini-reto', plural: 'Mini-retos', emoji: '⚡' },
      mediosVasos: { singular: 'Reto', plural: 'Retos', emoji: '🎯' },
      chupitos: { singular: 'Gran prueba', plural: 'Grandes pruebas', emoji: '🏆' },
    },
  },
};

export const INTENSITY_MODES = {
  suave: {
    id: 'suave',
    label: 'Suave',
    emoji: '🍃',
    description: 'Convierte cada chupito en medio vaso; el resto de cantidades se mantiene igual.',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    emoji: '🍺',
    description: 'Reglas originales equilibradas tal y como figuran en casillas y cartas.',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  hardcore: {
    id: 'hardcore',
    label: 'Hardcore',
    emoji: '🔥',
    description: 'Duplica (x2) todos los alquileres y bebidas de las cartas. Compras, mejoras e impuestos no se duplican.',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
};

export const END_MODES = {
  rondas: {
    id: 'rondas',
    label: 'Por Rondas',
    shortLabel: 'Rondas',
    emoji: '⏱️',
    description: 'Juega 10, 12 o 15 rondas completas. Al cerrar la última ronda, los perdedores cumplen el castigo final de 2 chupitos.',
  },
  muerte_subita: {
    id: 'muerte_subita',
    label: 'Muerte Súbita',
    shortLabel: 'Muerte Súbita',
    emoji: '⚡',
    description: 'Termina al cerrar la ronda en la que no queden propiedades libres en el tablero. Los perdedores cumplen el castigo final de 2 chupitos.',
  },
  infinita: {
    id: 'infinita',
    label: 'Coma Etílico (Infinita)',
    shortLabel: 'Infinita',
    emoji: '♾️',
    description:
      'Sin límite de rondas. Para edificar Garitos o Discotecas necesitas todas las calles del mismo color. Termina al instante cuando un jugador abandona la mesa o decides cerrar la partida.',
  },
};

// Alias de compatibilidad para componentes existentes hasta la Fase 3
export const END_GAME_MODES = END_MODES;

export const ROUND_OPTIONS = [10, 12, 15];

export function getGroupTileIds(group) {
  return GROUP_TILE_IDS_MAP.get(group) || [];
}

export function getNearestStationAhead(position) {
  for (const stationId of STATION_IDS) {
    if (stationId > position) {
      return { stationId, passedGo: false };
    }
  }
  return { stationId: STATION_IDS[0], passedGo: true };
}
