import { useMemo } from 'react';
import {
  CircleParking,
  Disc3,
  Flag,
  Package,
  Receipt,
  ShieldAlert,
  Snowflake,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import {
  BOARD_TILES,
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
} from '../data/boardData';
import { getShortTileLabel } from '../utils/screenEvents';
import { JailBarsIcon, PotIcon, UberCarIcon } from './icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function getGridCoords(id) {
  if (id >= 0 && id <= 10) return { row: 11, col: 11 - id };
  if (id >= 11 && id <= 19) return { row: 11 - (id - 10), col: 1 };
  if (id >= 20 && id <= 30) return { row: 1, col: 1 + (id - 20) };
  return { row: 1 + (id - 30), col: 11 };
}

function renderTileIcon(tile, className = 'w-3.5 h-3.5') {
  switch (tile.type) {
    case 'salida':
      return <Flag className={`${className} text-[#F5F1E6]`} aria-hidden="true" />;
    case 'comunidad':
      return <Package className={`${className} text-[#3E8EDE]`} aria-hidden="true" />;
    case 'suerte':
      return <Sparkles className={`${className} text-[#D97736]`} aria-hidden="true" />;
    case 'impuesto':
      return <Receipt className={`${className} text-[#B5B1A4]`} aria-hidden="true" />;
    case 'estacion':
      return <TrainFront className={`${className} text-[#B5B1A4]`} aria-hidden="true" />;
    case 'servicio':
      return tile.id === 12 ? (
        <Disc3 className={`${className} text-[#2D8A56]`} aria-hidden="true" />
      ) : (
        <Snowflake className={`${className} text-[#3E8EDE]`} aria-hidden="true" />
      );
    case 'carcel':
      return <JailBarsIcon className={`${className} text-[#E05252]`} />;
    case 'parking':
      return <CircleParking className={`${className} text-[#2D8A56]`} aria-hidden="true" />;
    case 'ir_carcel':
      return <ShieldAlert className={`${className} text-[#E05252]`} aria-hidden="true" />;
    default:
      return null;
  }
}

const ACCENT_STYLES = {
  brass: {
    badge: 'bg-[#E5A93C] text-[#12100B]',
    pill: 'bg-[#E5A93C]/18 border-[#E5A93C]/50 text-[#F5C76A]',
    panel: 'border-[#E5A93C]/35',
  },
  emerald: {
    badge: 'bg-[#2D8A56] text-[#F5F1E6]',
    pill: 'bg-[#2D8A56]/20 border-[#2D8A56]/55 text-[#86EFAC]',
    panel: 'border-[#2D8A56]/40',
  },
  danger: {
    badge: 'bg-[#E05252] text-[#F5F1E6]',
    pill: 'bg-[#E05252]/20 border-[#E05252]/55 text-[#FCA5A5]',
    panel: 'border-[#E05252]/40',
  },
  chance: {
    badge: 'bg-[#D97736] text-[#F5F1E6]',
    pill: 'bg-[#D97736]/20 border-[#D97736]/55 text-[#FDBA74]',
    panel: 'border-[#D97736]/45',
  },
  chest: {
    badge: 'bg-[#3E8EDE] text-[#F5F1E6]',
    pill: 'bg-[#3E8EDE]/20 border-[#3E8EDE]/55 text-[#93C5FD]',
    panel: 'border-[#3E8EDE]/45',
  },
  neutral: {
    badge: 'bg-[#27312B] text-[#F5F1E6] border border-[rgba(236,231,218,0.16)]',
    pill: 'bg-[#1E2621] border-[rgba(236,231,218,0.18)] text-[#F5F1E6]',
    panel: 'border-[rgba(236,231,218,0.16)]',
  },
};

const PIP_LAYOUTS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function VisualDie({ value, highlight = false }) {
  const activePips = PIP_LAYOUTS[value] || PIP_LAYOUTS[1];
  return (
    <div
      className={`w-16 h-16 lg:w-20 lg:h-20 xl:w-24 xl:h-24 rounded-2xl p-2.5 lg:p-3 grid grid-cols-3 grid-rows-3 gap-1 place-items-center shadow-[0_10px_24px_rgba(0,0,0,0.45)] border-2 transition ${
        highlight
          ? 'bg-[#FFF5DC] border-[#E5A93C] shadow-[0_0_24px_rgba(229,169,60,0.4)]'
          : 'bg-[#F5F1E6] border-[rgba(18,16,11,0.16)]'
      }`}
      aria-label={`Dado ${value}`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-2.5 h-2.5 lg:w-3 lg:h-3 xl:w-3.5 xl:h-3.5 rounded-full ${
            activePips.includes(idx) ? 'bg-[#12100B]' : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
}

export default function ScreenBoardGrid({ gameState, spotlight }) {
  const currentPlayer = gameState?.players?.[gameState?.currentPlayerIndex] || null;
  const intensity = gameState?.modoIntensidad || 'normal';
  const drinkPreset = gameState?.drinkPreset || 'clasico';
  const endMode = gameState?.endMode || 'rondas';

  const intensityMeta = INTENSITY_MODES[intensity] || INTENSITY_MODES.normal;
  const presetMeta = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;
  const endModeMeta = END_GAME_MODES[endMode] || END_GAME_MODES.rondas;

  const playersById = useMemo(() => {
    const map = new Map();
    for (const p of gameState?.players || []) {
      map.set(p.id, p);
    }
    return map;
  }, [gameState?.players]);

  const playersByTile = useMemo(() => {
    const map = new Map();
    for (const p of gameState?.players || []) {
      const list = map.get(p.posicion) || [];
      list.push(p);
      map.set(p.posicion, list);
    }
    return map;
  }, [gameState?.players]);

  const accentStyle = ACCENT_STYLES[spotlight?.accent] || ACCENT_STYLES.neutral;
  const hasPot = (gameState?.boteParking || 0) > 0;
  const roundLabel =
    endMode === 'rondas'
      ? `Ronda ${gameState?.currentRound || 1} / ${gameState?.maxRounds || 10}`
      : endMode === 'muerte_subita'
        ? `Ronda ${gameState?.currentRound || 1} · Muerte Súbita`
        : `Ronda ${gameState?.currentRound || 1} · Modo Libre`;

  const diceInfo = spotlight?.dice;
  const hasPairDice =
    diceInfo && Number.isInteger(diceInfo.d1) && Number.isInteger(diceInfo.d2);

  return (
    <div className="aspect-square w-full max-w-[min(calc(100vh-88px),100%)] mx-auto">
      <div className="grid grid-cols-11 grid-rows-11 gap-[2px] xl:gap-[3px] w-full h-full bg-[#1E2621] p-1.5 xl:p-2 rounded-2xl border border-[rgba(236,231,218,0.16)] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        {/* Center 9×9 Live Broadcast Panel */}
        <div className="col-start-2 col-span-9 row-start-2 row-span-9 rounded-xl bg-gradient-to-b from-[#13281C] via-[#102118] to-[#0C1611] border border-[#2D8A56]/35 flex flex-col justify-between p-3.5 sm:p-5 xl:p-7 overflow-hidden">
          {/* Top Bar: Active Turn + Parking Pot */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 xl:gap-3.5 min-w-0">
              {currentPlayer && (
                <span
                  className="w-9 h-9 xl:w-12 xl:h-12 rounded-2xl border-2 border-[#0D110E] flex items-center justify-center font-display font-extrabold text-base xl:text-xl shrink-0 shadow-md"
                  style={{
                    backgroundColor: currentPlayer.colorFicha,
                    color: getTokenTextColor(currentPlayer.colorFicha),
                  }}
                >
                  {currentPlayer.nombre.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[10px] xl:text-xs font-bold uppercase tracking-[0.18em] text-[#939083]">
                  Mesa en directo
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-display text-lg sm:text-xl xl:text-2xl font-extrabold text-[#F5F1E6] truncate">
                    {currentPlayer ? `Turno de ${currentPlayer.nombre}` : 'En espera'}
                  </p>
                  {gameState?.ultimoAvisoDobles && (
                    <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[#12100B] text-[10px] xl:text-xs font-extrabold uppercase tracking-wider">
                      ¡DOBLES!
                    </span>
                  )}
                  {currentPlayer?.enCarcel && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E05252]/20 border border-[#E05252]/45 text-[#FCA5A5] text-[10px] xl:text-xs font-bold">
                      <JailBarsIcon className="w-3 h-3" />
                      Calabozo
                    </span>
                  )}
                  {(currentPlayer?.uberRondas || 0) > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#3E8EDE]/20 border border-[#3E8EDE]/45 text-[#93C5FD] text-[10px] xl:text-xs font-bold">
                      <UberCarIcon className="w-3 h-3" />
                      Modo Uber
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div
              className={`rounded-2xl px-3.5 py-2 xl:px-4 xl:py-2.5 border flex items-center gap-2 shrink-0 transition ${
                hasPot
                  ? 'bg-[#2D8A56]/22 border-[#2D8A56]/60 shadow-[0_0_24px_rgba(45,138,86,0.28)]'
                  : 'bg-[#0D110E]/75 border-[rgba(236,231,218,0.14)]'
              }`}
            >
              <PotIcon
                className={`w-4 h-4 xl:w-5 xl:h-5 ${hasPot ? 'text-[#6EE7A0]' : 'text-[#939083]'}`}
              />
              <div className="leading-none">
                <p className="text-[9px] xl:text-[10px] font-bold uppercase tracking-wider text-[#B5B1A4]">
                  Bote Parking
                </p>
                <p
                  className={`font-display text-sm xl:text-lg font-extrabold tabular-nums mt-0.5 ${
                    hasPot ? 'text-[#86EFAC]' : 'text-[#F5F1E6]'
                  }`}
                >
                  {gameState?.boteParking || 0} tragos
                </p>
              </div>
            </div>
          </div>

          {/* Central Spotlight */}
          {spotlight && (
            <div
              key={spotlight.key}
              className={`my-auto rounded-3xl bg-[#0D110E]/70 border ${accentStyle.panel} px-5 py-5 sm:px-7 sm:py-6 xl:px-9 xl:py-8 text-center flex flex-col items-center justify-center gap-3 xl:gap-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)] animate-pop-in`}
            >
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs xl:text-sm font-extrabold uppercase tracking-wider ${accentStyle.badge}`}
              >
                {spotlight.badge}
              </span>

              <h2 className="font-display text-2xl sm:text-3xl lg:text-3xl xl:text-5xl font-extrabold tracking-tight text-[#F5F1E6] leading-[1.08] max-w-[18ch]">
                {spotlight.title}
              </h2>

              {diceInfo && (
                <div className="flex flex-col items-center gap-2.5 py-1">
                  {hasPairDice ? (
                    <div className="flex items-center justify-center gap-3 xl:gap-5">
                      <VisualDie value={diceInfo.d1} highlight={diceInfo.esDobles} />
                      <VisualDie value={diceInfo.d2} highlight={diceInfo.esDobles} />
                    </div>
                  ) : (
                    <div
                      className={`w-20 h-20 xl:w-24 xl:h-24 rounded-2xl flex items-center justify-center font-display text-4xl xl:text-5xl font-extrabold tabular-nums shadow-lg border-2 ${
                        diceInfo.esDobles
                          ? 'bg-[#FFF5DC] border-[#E5A93C] text-[#12100B]'
                          : 'bg-[#F5F1E6] border-[rgba(18,16,11,0.16)] text-[#12100B]'
                      }`}
                    >
                      {diceInfo.total}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-xs xl:text-sm font-bold text-[#B5B1A4] tabular-nums">
                      Total: <strong className="text-[#F5F1E6]">{diceInfo.total}</strong>
                    </span>
                    {diceInfo.esDobles && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E5A93C] text-[#12100B] text-xs font-extrabold uppercase tracking-wider">
                        ¡DOBLES!
                      </span>
                    )}
                  </div>
                </div>
              )}

              {spotlight.subtitle && (
                <p className="text-sm sm:text-base xl:text-xl font-medium text-[#E5E0D3] leading-snug max-w-[44ch]">
                  {spotlight.subtitle}
                </p>
              )}

              {spotlight.detail && spotlight.detail !== spotlight.subtitle && (
                <p className="text-xs sm:text-sm xl:text-base text-[#B5B1A4] bg-[#151B17]/90 border border-[rgba(236,231,218,0.12)] rounded-xl px-4 py-2 max-w-[48ch] leading-relaxed">
                  {spotlight.detail}
                </p>
              )}

              {spotlight.amountText && (
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 xl:px-5 xl:py-2.5 rounded-2xl border font-display text-base sm:text-lg xl:text-2xl font-extrabold tabular-nums ${accentStyle.pill}`}
                >
                  {spotlight.amountText}
                </div>
              )}

              {spotlight.challenge && (
                <div className="w-full max-w-md rounded-2xl bg-[#1E2621]/90 border border-[#E5A93C]/40 px-4 py-2.5 text-left">
                  <p className="text-[10px] xl:text-xs font-extrabold uppercase tracking-wider text-[#E5A93C]">
                    Reto disponible
                  </p>
                  <p className="text-xs xl:text-sm font-semibold text-[#F5F1E6] mt-0.5 leading-snug">
                    {typeof spotlight.challenge === 'string'
                      ? spotlight.challenge
                      : spotlight.challenge.text || spotlight.challenge.title}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Bottom Bar: Mode & Round Pills */}
          <div className="flex items-center justify-center flex-wrap gap-2 text-[10px] xl:text-xs font-bold">
            <span className="px-2.5 py-1 rounded-full bg-[#0D110E]/80 border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] tabular-nums">
              {roundLabel}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#0D110E]/80 border border-[rgba(236,231,218,0.14)] text-[#B5B1A4]">
              Intensidad: <strong className="text-[#F5F1E6]">{intensityMeta.label}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#0D110E]/80 border border-[rgba(236,231,218,0.14)] text-[#B5B1A4]">
              Bebidas: <strong className="text-[#F5F1E6]">{presetMeta.label}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#0D110E]/80 border border-[rgba(236,231,218,0.14)] text-[#B5B1A4]">
              {endModeMeta.shortLabel}
            </span>
          </div>
        </div>

        {/* 40 Perimeter Tiles */}
        {BOARD_TILES.map((tile) => {
          const { row, col } = getGridCoords(tile.id);
          const propState = gameState?.propertyStates?.[tile.id];
          const owner = propState?.ownerId ? playersById.get(propState.ownerId) : null;
          const playersHere = playersByTile.get(tile.id) || [];
          const isCurrentPos = currentPlayer?.posicion === tile.id;
          const isStreet = tile.type === 'calle';
          const icon = renderTileIcon(tile, 'w-3 h-3 sm:w-3.5 sm:h-3.5 xl:w-4 xl:h-4');
          const shortLabel = getShortTileLabel(tile);

          return (
            <div
              key={tile.id}
              style={{
                gridRowStart: row,
                gridColumnStart: col,
                backgroundColor: owner ? `${owner.colorFicha}1A` : '#151B17',
              }}
              className={`relative rounded-[4px] xl:rounded-md overflow-hidden flex flex-col justify-between select-none transition ${
                isCurrentPos
                  ? 'ring-2 ring-[#E5A93C] shadow-[0_0_20px_rgba(229,169,60,0.45)] z-10'
                  : 'border border-[rgba(236,231,218,0.08)]'
              }`}
              title={`#${tile.id} ${tile.name}`}
            >
              {/* Top Color Band */}
              {isStreet ? (
                <div
                  className="h-2 xl:h-2.5 w-full shrink-0"
                  style={{ backgroundColor: tile.color }}
                />
              ) : (
                <div
                  className="h-1 xl:h-1.5 w-full shrink-0 opacity-80"
                  style={{ backgroundColor: tile.color }}
                />
              )}

              {/* Icon + Short Label + Upgrade Badge */}
              <div className="flex-1 flex flex-col items-center justify-center px-0.5 pt-0.5 min-h-0 gap-[1px]">
                {icon && <div className="shrink-0">{icon}</div>}
                <span className="text-[clamp(6.5px,0.62vw,10.5px)] font-bold text-[#F5F1E6] leading-[1.05] text-center break-words max-w-full line-clamp-2">
                  {shortLabel}
                </span>
                {propState?.level > 0 && (
                  <span className="mt-[1px] px-1 rounded bg-[#0D110E]/90 border border-[#E5A93C]/50 text-[7px] xl:text-[9px] font-extrabold text-[#E5A93C] leading-tight tabular-nums">
                    {propState.level === 1 ? 'G' : 'D'}
                  </span>
                )}
              </div>

              {/* Player Tokens + Owner Bottom Bar */}
              <div className="w-full shrink-0 flex flex-col gap-[2px]">
                {playersHere.length > 0 && (
                  <div className="flex flex-wrap justify-center items-center gap-[2px] px-0.5 pb-[1px]">
                    {playersHere.map((p) => {
                      const isActive = p.id === currentPlayer?.id;
                      return (
                        <span
                          key={p.id}
                          style={{
                            backgroundColor: p.colorFicha,
                            color: getTokenTextColor(p.colorFicha),
                          }}
                          title={p.nombre}
                          className={`w-4 h-4 sm:w-5 sm:h-5 xl:w-6 xl:h-6 rounded-full border border-[#0D110E] flex items-center justify-center text-[8px] sm:text-[9px] xl:text-[11px] font-extrabold leading-none shrink-0 shadow-sm ${
                            isActive ? 'ring-2 ring-[#F5F1E6] animate-pulse' : ''
                          }`}
                        >
                          {p.nombre.slice(0, 1).toUpperCase()}
                        </span>
                      );
                    })}
                  </div>
                )}
                {owner && (
                  <div
                    className="h-1.5 xl:h-2 w-full shrink-0"
                    style={{ backgroundColor: owner.colorFicha }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
