export const BOARD_TILES = [
  { id: 0, name: 'SALIDA: Barra Libre', type: 'salida', color: '#FFFFFF', actionText: 'Pasar: Repartes 3 tragos | Caer exacto: Repartes 4 tragos' },
  { id: 1, name: 'Calle Botellón', type: 'calle', group: 'marron', color: '#8B4513', buyCost: '1 trago', upgradeCost: '1 trago', rent: ['1 trago', '2 tragos', '3 tragos'] },
  { id: 2, name: 'Caja de Comunidad', type: 'comunidad', color: '#87CEEB', actionText: 'Roba una tarjeta de Caja de Comunidad' },
  { id: 3, name: 'Plaza del Banco', type: 'calle', group: 'marron', color: '#8B4513', buyCost: '1 trago', upgradeCost: '1 trago', rent: ['1 trago', '2 tragos', '3 tragos'] },
  { id: 4, name: 'Impuesto: Hielo y Vasos', type: 'impuesto', color: '#CCCCCC', drinkPenalty: 'Medio vaso', potAdd: 3, actionText: 'Bebes medio vaso (+3 tragos al bote del Parking)' },
  { id: 5, name: 'Estación Línea Nocturna', type: 'estacion', group: 'estacion', color: '#333333', buyCost: '2 tragos', rent: ['1 trago', '2 tragos', '4 tragos', '1 Chupito'] },
  { id: 6, name: 'Calle de las Tapas', type: 'calle', group: 'celeste', color: '#00BFFF', buyCost: '1 trago', upgradeCost: '1 trago', rent: ['1 trago', '2 tragos', '3 tragos'] },
  { id: 7, name: 'Suerte', type: 'suerte', color: '#FFA500', actionText: 'Roba una tarjeta de Suerte' },
  { id: 8, name: 'Avenida Caña y Tapa', type: 'calle', group: 'celeste', color: '#00BFFF', buyCost: '1 trago', upgradeCost: '1 trago', rent: ['1 trago', '2 tragos', '3 tragos'] },
  { id: 9, name: 'Paseo de la Terraza', type: 'calle', group: 'celeste', color: '#00BFFF', buyCost: '2 tragos', upgradeCost: '1 trago', rent: ['2 tragos', '3 tragos', 'Medio vaso'] },
  { id: 10, name: 'CÁRCEL / Calabozo', type: 'carcel', color: '#FF4500', actionText: 'Solo de visita (si no estás detenido)' },
  { id: 11, name: 'Calle del Chupito', type: 'calle', group: 'rosa', color: '#FF69B4', buyCost: '2 tragos', upgradeCost: '2 tragos', rent: ['2 tragos', '3 tragos', 'Medio vaso'] },
  { id: 12, name: 'Compañía Eléctrica (DJ)', type: 'servicio', group: 'servicio', color: '#FFD700', buyCost: '2 tragos', actionText: '1 compañía: bebes mitad de tu tirada | 2 compañías: bebes tirada completa' },
  { id: 13, name: 'Plaza de la Previa', type: 'calle', group: 'rosa', color: '#FF69B4', buyCost: '2 tragos', upgradeCost: '2 tragos', rent: ['2 tragos', '3 tragos', 'Medio vaso'] },
  { id: 14, name: 'Avenida del Cóctel', type: 'calle', group: 'rosa', color: '#FF69B4', buyCost: '2 tragos', upgradeCost: '2 tragos', rent: ['2 tragos', '3 tragos', 'Medio vaso'] },
  { id: 15, name: 'Estación Taxi Madrugada', type: 'estacion', group: 'estacion', color: '#333333', buyCost: '2 tragos', rent: ['1 trago', '2 tragos', '4 tragos', '1 Chupito'] },
  { id: 16, name: 'Calle del Garito', type: 'calle', group: 'naranja', color: '#FF8C00', buyCost: '2 tragos', upgradeCost: '2 tragos', rent: ['2 tragos', '3 tragos', 'Medio vaso'] },
  { id: 17, name: 'Caja de Comunidad', type: 'comunidad', color: '#87CEEB', actionText: 'Roba una tarjeta de Caja de Comunidad' },
  { id: 18, name: 'Paseo del Pub', type: 'calle', group: 'naranja', color: '#FF8C00', buyCost: '2 tragos', upgradeCost: '2 tragos', rent: ['2 tragos', '3 tragos', 'Medio vaso'] },
  { id: 19, name: 'Ronda de la Jarra', type: 'calle', group: 'naranja', color: '#FF8C00', buyCost: '3 tragos', upgradeCost: '2 tragos', rent: ['3 tragos', 'Medio vaso', 'Medio vaso + 1 trago'] },
  { id: 20, name: 'PARKING GRATUITO', type: 'parking', color: '#32CD32', actionText: 'Repartes todo el bote de tragos acumulado en el centro' },
  { id: 21, name: 'Avenida del Karaoke', type: 'calle', group: 'rojo', color: '#DC143C', buyCost: '3 tragos', upgradeCost: '3 tragos', rent: ['3 tragos', 'Medio vaso', 'Medio vaso + 1 trago'] },
  { id: 22, name: 'Suerte', type: 'suerte', color: '#FFA500', actionText: 'Roba una tarjeta de Suerte' },
  { id: 23, name: 'Calle Pelea de Gallos', type: 'calle', group: 'rojo', color: '#DC143C', buyCost: '3 tragos', upgradeCost: '3 tragos', rent: ['3 tragos', 'Medio vaso', 'Medio vaso + 1 trago'] },
  { id: 24, name: 'Plaza de la Fiesta', type: 'calle', group: 'rojo', color: '#DC143C', buyCost: '3 tragos', upgradeCost: '3 tragos', rent: ['3 tragos', 'Medio vaso', 'Medio vaso + 2 tragos'] },
  { id: 25, name: 'Estación Último Bus', type: 'estacion', group: 'estacion', color: '#333333', buyCost: '2 tragos', rent: ['1 trago', '2 tragos', '4 tragos', '1 Chupito'] },
  { id: 26, name: 'Calle de la Resaca', type: 'calle', group: 'amarillo', color: '#FFD700', buyCost: '3 tragos', upgradeCost: '3 tragos', rent: ['3 tragos', 'Medio vaso', 'Medio vaso + 2 tragos'] },
  { id: 27, name: 'Paseo de los Reservados', type: 'calle', group: 'amarillo', color: '#FFD700', buyCost: '3 tragos', upgradeCost: '3 tragos', rent: ['3 tragos', 'Medio vaso', 'Medio vaso + 2 tragos'] },
  { id: 28, name: 'Compañía de Aguas (Hielo)', type: 'servicio', group: 'servicio', color: '#00CED1', buyCost: '2 tragos', actionText: '1 compañía: bebes mitad de tu tirada | 2 compañías: bebes tirada completa' },
  { id: 29, name: 'Avenida del After', type: 'calle', group: 'amarillo', color: '#FFD700', buyCost: 'Medio vaso', upgradeCost: '3 tragos', rent: ['4 tragos', 'Medio vaso + 2 tragos', '1 Chupito'] },
  { id: 30, name: '¡VE A LA CÁRCEL!', type: 'ir_carcel', color: '#B22222', actionText: 'Vas directo al Calabozo (casilla 10) sin pasar por Salida' },
  { id: 31, name: 'Calle Sala VIP', type: 'calle', group: 'verde', color: '#228B22', buyCost: 'Medio vaso', upgradeCost: '4 tragos', rent: ['Medio vaso', 'Medio vaso + 2 tragos', '1 Chupito'] },
  { id: 32, name: 'Avenida Reservado Oro', type: 'calle', group: 'verde', color: '#228B22', buyCost: 'Medio vaso', upgradeCost: '4 tragos', rent: ['Medio vaso', 'Medio vaso + 2 tragos', '1 Chupito'] },
  { id: 33, name: 'Caja de Comunidad', type: 'comunidad', color: '#87CEEB', actionText: 'Roba una tarjeta de Caja de Comunidad' },
  { id: 34, name: 'Paseo de la Discoteca', type: 'calle', group: 'verde', color: '#228B22', buyCost: 'Medio vaso', upgradeCost: '4 tragos', rent: ['Medio vaso + 1 trago', 'Medio vaso + 3 tragos', '1 Chupito'] },
  { id: 35, name: 'Estación Uber Black', type: 'estacion', group: 'estacion', color: '#333333', buyCost: '2 tragos', rent: ['1 trago', '2 tragos', '4 tragos', '1 Chupito'] },
  { id: 36, name: 'Suerte', type: 'suerte', color: '#FFA500', actionText: 'Roba una tarjeta de Suerte' },
  { id: 37, name: 'Avenida del Champagne', type: 'calle', group: 'azul_marino', color: '#00008B', buyCost: 'Medio vaso', upgradeCost: 'Medio vaso', rent: ['Medio vaso + 2 tragos', '1 Chupito', '1 Chupito + 2 tragos'] },
  { id: 38, name: 'Impuesto de Lujo: Botella', type: 'impuesto', color: '#CCCCCC', drinkPenalty: '1 Chupito', potAdd: 5, actionText: 'Bebes 1 Chupito (+5 tragos al bote del Parking)' },
  { id: 39, name: 'Paseo del Coma Etílico', type: 'calle', group: 'azul_marino', color: '#00008B', buyCost: '1 Chupito', upgradeCost: 'Medio vaso', rent: ['Medio vaso + 3 tragos', '1 Chupito', '1 Chupito + medio vaso'] },
];

export const BUYABLE_TYPES = ['calle', 'estacion', 'servicio'];

export const STATION_IDS = [5, 15, 25, 35];
export const UTILITY_IDS = [12, 28];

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

export const UPGRADE_NAMES = ['Base', 'Garito', 'Discoteca'];

export const PLAYER_COLORS = [
  { id: 'amber', name: 'Ámbar', hex: '#F59E0B', ring: 'ring-amber-400', bg: 'bg-amber-500' },
  { id: 'rose', name: 'Fucsia', hex: '#F43F5E', ring: 'ring-rose-400', bg: 'bg-rose-500' },
  { id: 'cyan', name: 'Cian', hex: '#06B6D4', ring: 'ring-cyan-400', bg: 'bg-cyan-500' },
  { id: 'emerald', name: 'Esmeralda', hex: '#10B981', ring: 'ring-emerald-400', bg: 'bg-emerald-500' },
  { id: 'violet', name: 'Violeta', hex: '#8B5CF6', ring: 'ring-violet-400', bg: 'bg-violet-500' },
  { id: 'orange', name: 'Naranja', hex: '#F97316', ring: 'ring-orange-400', bg: 'bg-orange-500' },
  { id: 'lime', name: 'Lima', hex: '#84CC16', ring: 'ring-lime-400', bg: 'bg-lime-500' },
  { id: 'sky', name: 'Cielo', hex: '#38BDF8', ring: 'ring-sky-400', bg: 'bg-sky-400' },
];

export const INTENSITY_MODES = {
  suave: {
    id: 'suave',
    label: 'Suave',
    emoji: '🍃',
    description: 'Todos los Chupitos 🥃 pasan a ser Medio vaso 🥤. Ideal para calentar.',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    emoji: '🍺',
    description: 'Reglas oficiales equilibradas con tragos, medios vasos y chupitos.',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  hardcore: {
    id: 'hardcore',
    label: 'Hardcore',
    emoji: '🔥',
    description: 'Multiplica x2 todos los alquileres y cartas. Solo para valientes.',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
};

export const END_GAME_MODES = {
  rondas: {
    id: 'rondas',
    label: 'Por Rondas',
    shortLabel: 'Rondas',
    emoji: '⏱️',
    description: 'Juega 10, 12 o 15 rondas completas. Al terminar la última ronda, los perdedores beben 2 chupitos.',
  },
  muerte_subita: {
    id: 'muerte_subita',
    label: 'Muerte Súbita',
    shortLabel: 'Muerte Súbita',
    emoji: '⚡',
    description: 'Termina al completar la ronda en la que se compra la última propiedad libre del tablero. Los perdedores beben 2 chupitos.',
  },
  infinita: {
    id: 'infinita',
    label: 'Coma Etílico (Infinita)',
    shortLabel: 'Infinita',
    emoji: '♾️',
    description: 'Sin límite de rondas. Termina inmediatamente cuando un jugador abandona la mesa.',
  },
};

export const ROUND_OPTIONS = [10, 12, 15];

export function getGroupTileIds(group) {
  return BOARD_TILES.filter((tile) => tile.group === group).map((tile) => tile.id);
}

export function getNearestStationAhead(position) {
  for (const stationId of STATION_IDS) {
    if (stationId > position) {
      return { stationId, passedGo: false };
    }
  }
  return { stationId: STATION_IDS[0], passedGo: true };
}
