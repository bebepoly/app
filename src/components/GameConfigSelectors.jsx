import { Check, Clock, Dices, Feather, Flame, Gauge, Infinity as InfinityIcon, Smartphone } from 'lucide-react';
import {
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
  ROUND_OPTIONS,
} from '../data/boardData';
import { MedioVasoIcon, SuddenDeathIcon, TragoIcon } from './icons/DrinkIcons';

export function TokenColorPicker({
  selectedColor,
  occupiedColors = [],
  onSelect,
  disabled = false,
}) {
  const occupiedSet = occupiedColors instanceof Set ? occupiedColors : new Set(occupiedColors);

  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label="Color de ficha">
      {PLAYER_COLORS.map((color) => {
        const isSelected = selectedColor === color.hex;
        const isOccupied = occupiedSet.has(color.hex) && !isSelected;

        return (
          <button
            key={color.hex}
            type="button"
            disabled={disabled || isOccupied}
            aria-pressed={isSelected}
            aria-label={`${color.name}${isOccupied ? ' (ocupado)' : ''}`}
            onClick={() => onSelect?.(color.hex)}
            className={`min-h-[44px] rounded-xl border px-2 py-2 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed ${
              isSelected
                ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                : isOccupied
                  ? 'bg-[#0D110E] border-[rgba(236,231,218,0.06)] text-[#939083] opacity-35'
                  : 'bg-[#151B17] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:bg-[#1E2621]'
            }`}
          >
            <span
              className="w-5 h-5 rounded-md border border-white/20 flex items-center justify-center shrink-0"
              style={{ backgroundColor: color.hex, color: color.textColor }}
            >
              {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
            </span>
            <span className="truncate">{color.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export const DICE_MODES = [
  {
    id: 'physical',
    label: 'Tablero físico',
    description: 'Cada uno mete sus dados físicos',
  },
  {
    id: 'digital',
    label: '100 % Digital',
    description: 'Dados virtuales en la app, sin tablero',
  },
];

function renderPresetIcon(presetId) {
  if (presetId === 'cerveza') return <MedioVasoIcon className="w-5 h-5" />;
  return <TragoIcon className="w-5 h-5" />;
}

function renderIntensityIcon(modeId) {
  if (modeId === 'suave') return <Feather className="w-5 h-5" aria-hidden="true" />;
  if (modeId === 'hardcore') return <Flame className="w-5 h-5" aria-hidden="true" />;
  return <Gauge className="w-5 h-5" aria-hidden="true" />;
}

function renderEndModeIcon(modeId) {
  if (modeId === 'muerte_subita') return <SuddenDeathIcon className="w-5 h-5" />;
  if (modeId === 'infinita') return <InfinityIcon className="w-5 h-5" aria-hidden="true" />;
  return <Clock className="w-5 h-5" aria-hidden="true" />;
}

export default function GameConfigSelectors({
  diceMode = 'physical',
  drinkPreset = 'clasico',
  modoIntensidad = 'normal',
  endMode = 'rondas',
  maxRounds = 10,
  onChangeDiceMode,
  onChangeDrinkPreset,
  onChangeIntensity,
  onChangeEndMode,
  onChangeMaxRounds,
  disabled = false,
}) {
  const activeDiceMode = DICE_MODES.find((m) => m.id === diceMode) || DICE_MODES[0];
  const activePreset = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;
  const activeIntensity = INTENSITY_MODES[modoIntensidad] || INTENSITY_MODES.normal;
  const activeEndMode = END_GAME_MODES[endMode] || END_GAME_MODES.rondas;

  return (
    <div className="space-y-6">
      {/* Dice Mode Selector */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
          Modo de dados
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {DICE_MODES.map((mode) => {
            const selected = diceMode === mode.id;
            const Icon = mode.id === 'digital' ? Smartphone : Dices;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChangeDiceMode?.(mode.id)}
                className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  selected
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                <span className={selected ? 'text-[#E5A93C]' : 'text-[#939083]'}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="font-bold text-sm leading-tight">{mode.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#B5B1A4] bg-[#151B17] border border-[rgba(236,231,218,0.10)] rounded-xl px-3.5 py-2.5 leading-relaxed">
          {activeDiceMode.description}.
        </p>
      </section>

      {/* Drink Preset Selector */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
          Estilo de bebidas
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {Object.values(DRINK_PRESETS).map((preset) => {
            const selected = drinkPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChangeDrinkPreset?.(preset.id)}
                className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  selected
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                <span className={selected ? 'text-[#E5A93C]' : 'text-[#939083]'}>
                  {renderPresetIcon(preset.id)}
                </span>
                <span className="font-bold text-sm leading-tight">{preset.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#B5B1A4] bg-[#151B17] border border-[rgba(236,231,218,0.10)] rounded-xl px-3.5 py-2.5 leading-relaxed">
          {activePreset.description}
        </p>
      </section>

      {/* Intensity Selector */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
          Intensidad
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {Object.values(INTENSITY_MODES).map((mode) => {
            const selected = modoIntensidad === mode.id;
            const activeColor =
              mode.id === 'hardcore'
                ? 'border-[#E05252] text-[#F5F1E6]'
                : 'border-[#E5A93C] text-[#F5F1E6]';
            const iconColor = selected
              ? mode.id === 'hardcore'
                ? 'text-[#E05252]'
                : 'text-[#E5A93C]'
              : 'text-[#939083]';

            return (
              <button
                key={mode.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChangeIntensity?.(mode.id)}
                className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  selected
                    ? `bg-[#1E2621] ${activeColor}`
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                <span className={iconColor}>{renderIntensityIcon(mode.id)}</span>
                <span className="font-bold text-sm leading-tight">{mode.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#B5B1A4] bg-[#151B17] border border-[rgba(236,231,218,0.10)] rounded-xl px-3.5 py-2.5 leading-relaxed">
          {activeIntensity.description}
        </p>
      </section>

      {/* End-Game Mode Selector */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
          Fin de partida
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {Object.values(END_GAME_MODES).map((mode) => {
            const selected = endMode === mode.id;
            const displayLabel = mode.id === 'infinita' ? 'Libre' : mode.shortLabel;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChangeEndMode?.(mode.id)}
                className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  selected
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                <span className={selected ? 'text-[#E5A93C]' : 'text-[#939083]'}>
                  {renderEndModeIcon(mode.id)}
                </span>
                <span className="font-bold text-sm leading-tight">{displayLabel}</span>
              </button>
            );
          })}
        </div>

        {endMode === 'rondas' && (
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Número de rondas">
            {ROUND_OPTIONS.map((rounds) => {
              const active = maxRounds === rounds;
              return (
                <button
                  key={rounds}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onChangeMaxRounds?.(rounds)}
                  className={`min-h-[44px] py-2 px-3 rounded-xl border font-bold text-sm tabular-nums transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#E5A93C] text-[#12100B] border-[#E5A93C]'
                      : 'bg-[#151B17] text-[#B5B1A4] border-[rgba(236,231,218,0.10)] hover:bg-[#1E2621]'
                  }`}
                >
                  {rounds} rondas
                </button>
              );
            })}
          </div>
        )}

        <p className="text-xs text-[#B5B1A4] bg-[#151B17] border border-[rgba(236,231,218,0.10)] rounded-xl px-3.5 py-2.5 leading-relaxed">
          {activeEndMode.description}
        </p>
      </section>
    </div>
  );
}
