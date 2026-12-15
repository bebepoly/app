import { useMemo, useRef, useState } from 'react';
import {
  Award,
  Clock,
  Feather,
  Flame,
  Gauge,
  Infinity as InfinityIcon,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  AlertCircle,
  Palette,
} from 'lucide-react';
import {
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
  ROUND_OPTIONS,
} from '../data/boardData';
import { loadDeletedBackup } from '../utils/storage';
import ConfirmDialog from './ConfirmDialog';
import {
  BrandEmblem,
  ChupitoIcon,
  MedioVasoIcon,
  SuddenDeathIcon,
  TragoIcon,
} from './icons/DrinkIcons';

function getColorMeta(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex) || { hex, name: 'Ficha', textColor: '#12100B' };
}

function renderPresetIcon(presetId) {
  if (presetId === 'cerveza') return <MedioVasoIcon className="w-5 h-5" />;
  if (presetId === 'sin_alcohol') return <Award className="w-5 h-5" aria-hidden="true" />;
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

export default function SetupScreen({
  savedGame,
  deletedBackup: deletedBackupProp,
  onResumeGame,
  onStartGame,
  onClearSaved,
  onRestoreDeleted,
}) {
  const nextIdRef = useRef(5);
  const createPlayerId = () => {
    const id = `setup_p_${nextIdRef.current}`;
    nextIdRef.current += 1;
    return id;
  };

  const [players, setPlayers] = useState([
    { id: 'setup_p_1', nombre: 'Jugador 1', colorFicha: PLAYER_COLORS[0].hex },
    { id: 'setup_p_2', nombre: 'Jugador 2', colorFicha: PLAYER_COLORS[1].hex },
    { id: 'setup_p_3', nombre: 'Jugador 3', colorFicha: PLAYER_COLORS[2].hex },
    { id: 'setup_p_4', nombre: 'Jugador 4', colorFicha: PLAYER_COLORS[3].hex },
  ]);
  const [drinkPreset, setDrinkPreset] = useState('clasico');
  const [modoIntensidad, setModoIntensidad] = useState('normal');
  const [endMode, setEndMode] = useState('rondas');
  const [maxRounds, setMaxRounds] = useState(10);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const deletedBackup = deletedBackupProp !== undefined ? deletedBackupProp : loadDeletedBackup();

  const validation = useMemo(() => {
    const nameCounts = new Map();
    const colorCounts = new Map();
    const emptyIds = new Set();

    for (const p of players) {
      const normalizedName = p.nombre.trim().toLowerCase();
      if (!normalizedName) {
        emptyIds.add(p.id);
      } else {
        nameCounts.set(normalizedName, (nameCounts.get(normalizedName) || 0) + 1);
      }
      colorCounts.set(p.colorFicha, (colorCounts.get(p.colorFicha) || 0) + 1);
    }

    const duplicateNames = new Set(
      [...nameCounts.entries()].filter(([, count]) => count > 1).map(([name]) => name)
    );
    const duplicateColors = new Set(
      [...colorCounts.entries()].filter(([, count]) => count > 1).map(([hex]) => hex)
    );

    const hasErrors = emptyIds.size > 0 || duplicateNames.size > 0 || duplicateColors.size > 0;
    return { emptyIds, duplicateNames, duplicateColors, hasErrors };
  }, [players]);

  const handleAddPlayer = () => {
    setPlayers((prev) => {
      if (prev.length >= 8) return prev;
      const usedHexes = new Set(prev.map((p) => p.colorFicha));
      const nextColor =
        PLAYER_COLORS.find((c) => !usedHexes.has(c.hex))?.hex ||
        PLAYER_COLORS[prev.length % PLAYER_COLORS.length].hex;
      return [
        ...prev,
        {
          id: createPlayerId(),
          nombre: `Jugador ${prev.length + 1}`,
          colorFicha: nextColor,
        },
      ];
    });
  };

  const handleRemovePlayer = (playerId) => {
    setPlayers((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((p) => p.id !== playerId);
    });
  };

  const handleNameChange = (playerId, value) => {
    setPlayers((prev) => prev.map((p) => (p.id === playerId ? { ...p, nombre: value } : p)));
  };

  const handleCycleColor = (playerId) => {
    setPlayers((prev) => {
      const target = prev.find((p) => p.id === playerId);
      if (!target) return prev;
      const usedByOthers = new Set(
        prev.filter((p) => p.id !== playerId).map((p) => p.colorFicha)
      );
      const currentIdx = PLAYER_COLORS.findIndex((c) => c.hex === target.colorFicha);
      let nextHex = PLAYER_COLORS[(currentIdx + 1) % PLAYER_COLORS.length].hex;

      for (let offset = 1; offset <= PLAYER_COLORS.length; offset += 1) {
        const candidate = PLAYER_COLORS[(currentIdx + offset) % PLAYER_COLORS.length].hex;
        if (!usedByOthers.has(candidate)) {
          nextHex = candidate;
          break;
        }
      }

      return prev.map((p) => (p.id === playerId ? { ...p, colorFicha: nextHex } : p));
    });
  };

  const handleFixDuplicateColors = () => {
    setPlayers((prev) => {
      const used = new Set();
      return prev.map((player) => {
        if (!used.has(player.colorFicha)) {
          used.add(player.colorFicha);
          return player;
        }
        const replacement = PLAYER_COLORS.find((c) => !used.has(c.hex))?.hex || player.colorFicha;
        used.add(replacement);
        return { ...player, colorFicha: replacement };
      });
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (players.length < 2 || validation.hasErrors) return;
    onStartGame(
      players.map(({ nombre, colorFicha }) => ({
        nombre: nombre.trim(),
        colorFicha,
      })),
      modoIntensidad,
      { mode: endMode, maxRounds },
      drinkPreset
    );
  };

  const activePreset = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;

  return (
    <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col items-center px-4 py-6 pt-safe pb-safe">
      <div className="w-full max-w-md space-y-6 pb-8">
        {/* Editorial Header */}
        <header className="pt-2 space-y-3">
          <div className="flex items-center gap-3">
            <BrandEmblem className="w-11 h-11 shrink-0" />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5F1E6] leading-none">
                El Bebepoly
              </h1>
              <p className="text-xs text-[#939083] mt-1 font-medium">
                Tablero de 40 casillas con dados físicos reales
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] px-3.5 py-2.5 text-xs text-[#B5B1A4]">
            <span className="inline-flex items-center gap-1.5">
              <TragoIcon className="w-4 h-4 text-[#E5A93C]" />
              {activePreset.units.tragos.singular}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MedioVasoIcon className="w-4 h-4 text-[#3E8EDE]" />
              {activePreset.units.mediosVasos.singular}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ChupitoIcon className="w-4 h-4 text-[#E05252]" />
              {activePreset.units.chupitos.singular}
            </span>
          </div>
        </header>

        {/* Saved Game Resume Card */}
        {savedGame && (
          <section
            aria-label="Partida guardada"
            className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.20)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2D8A56]">
                  {savedGame.phase === 'finished' ? 'Último podio final' : 'Partida en curso'}
                </p>
                <p className="text-sm text-[#F5F1E6] font-semibold mt-1 tabular-nums">
                  Ronda {savedGame.currentRound || 1} · {savedGame.players.length} jugadores
                </p>
                <p className="text-xs text-[#B5B1A4] mt-0.5">
                  {END_GAME_MODES[savedGame.endMode || 'rondas']?.shortLabel || 'Rondas'} ·{' '}
                  {INTENSITY_MODES[savedGame.modoIntensidad]?.label || 'Normal'} ·{' '}
                  {DRINK_PRESETS[savedGame.drinkPreset || 'clasico']?.label || 'Clásico'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                aria-label="Borrar partida guardada"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:text-[#E05252] flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={onResumeGame}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#2D8A56] hover:bg-[#349b62] active:scale-[0.99] text-[#F5F1E6] font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {savedGame.phase === 'finished' ? 'Ver podio final' : 'Continuar partida'}
            </button>
          </section>
        )}

        {/* Deleted Backup Recovery Strip */}
        {!savedGame && deletedBackup && (
          <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F5F1E6]">
                Última partida borrada disponible
              </p>
              <p className="text-xs text-[#939083] tabular-nums truncate">
                Ronda {deletedBackup.currentRound || 1} · {deletedBackup.players.length} jugadores
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRestoreDeleted?.(deletedBackup)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.16)] text-[#E5A93C] font-bold text-xs shrink-0 transition cursor-pointer"
            >
              Recuperar última partida borrada
            </button>
          </div>
        )}

        {/* Setup Form */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Drink Preset Selector */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
              Estilo de bebidas
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(DRINK_PRESETS).map((preset) => {
                const selected = drinkPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDrinkPreset(preset.id)}
                    className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer ${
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
                    aria-pressed={selected}
                    onClick={() => setModoIntensidad(mode.id)}
                    className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer ${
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
              {INTENSITY_MODES[modoIntensidad].description}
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
                    aria-pressed={selected}
                    onClick={() => setEndMode(mode.id)}
                    className={`min-h-[68px] rounded-2xl p-3 text-left border transition flex flex-col justify-between gap-2 cursor-pointer ${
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
                      aria-pressed={active}
                      onClick={() => setMaxRounds(rounds)}
                      className={`min-h-[44px] py-2 px-3 rounded-xl border font-bold text-sm tabular-nums transition cursor-pointer ${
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
              {END_GAME_MODES[endMode].description}
            </p>
          </section>

          {/* Players List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
                <Users className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <span className="tabular-nums">Jugadores ({players.length}/8)</span>
              </div>
              {players.length < 8 && (
                <button
                  type="button"
                  onClick={handleAddPlayer}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#E5A93C] text-xs font-bold transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Añadir jugador
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {players.map((player, idx) => {
                const colorMeta = getColorMeta(player.colorFicha);
                const normalizedName = player.nombre.trim().toLowerCase();
                const isNameInvalid =
                  validation.emptyIds.has(player.id) ||
                  validation.duplicateNames.has(normalizedName);
                const isColorDuplicate = validation.duplicateColors.has(player.colorFicha);

                return (
                  <div
                    key={player.id}
                    className={`flex items-center gap-2.5 bg-[#151B17] border rounded-2xl p-2 ${
                      isNameInvalid || isColorDuplicate
                        ? 'border-[#E05252]/70'
                        : 'border-[rgba(236,231,218,0.10)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleCycleColor(player.id)}
                      aria-label={`Cambiar color de ficha de ${player.nombre || `Jugador ${idx + 1}`} (${colorMeta.name})`}
                      className="min-w-[44px] min-h-[44px] w-11 h-11 shrink-0 rounded-xl border border-white/20 flex items-center justify-center font-display font-extrabold text-sm tabular-nums transition active:scale-95 cursor-pointer"
                      style={{
                        backgroundColor: player.colorFicha,
                        color: colorMeta.textColor,
                      }}
                    >
                      {idx + 1}
                    </button>

                    <input
                      type="text"
                      value={player.nombre}
                      onChange={(e) => handleNameChange(player.id, e.target.value)}
                      maxLength={18}
                      aria-label={`Nombre del jugador ${idx + 1}`}
                      placeholder={`Jugador ${idx + 1}`}
                      className="flex-1 min-w-0 min-h-[44px] bg-[#1E2621] border border-[rgba(236,231,218,0.12)] focus:border-[#E5A93C] focus:outline-none rounded-xl px-3.5 py-2 text-base font-semibold text-[#F5F1E6] placeholder:text-[#939083]"
                    />

                    <button
                      type="button"
                      disabled={players.length <= 2}
                      onClick={() => handleRemovePlayer(player.id)}
                      aria-label={`Eliminar a ${player.nombre || `Jugador ${idx + 1}`}`}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-[#939083] hover:text-[#E05252] hover:bg-[#E05252]/10 disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>

            {validation.hasErrors ? (
              <div
                role="alert"
                className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 p-3.5 space-y-2.5 text-xs text-[#F5F1E6]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    {validation.emptyIds.size > 0 && (
                      <p>Todos los jugadores deben tener un nombre.</p>
                    )}
                    {validation.duplicateNames.size > 0 && (
                      <p>Hay nombres de jugador repetidos. Cámbialos para evitar confusiones.</p>
                    )}
                    {validation.duplicateColors.size > 0 && (
                      <p>Hay fichas con el mismo color. Cada jugador debe llevar un color único.</p>
                    )}
                  </div>
                </div>
                {validation.duplicateColors.size > 0 && (
                  <button
                    type="button"
                    onClick={handleFixDuplicateColors}
                    className="min-h-[44px] w-full px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.20)] text-[#E5A93C] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Palette className="w-4 h-4" aria-hidden="true" />
                    Corregir colores automáticamente
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#939083] text-center">
                Toca el número de color de cada jugador para cambiar su ficha.
              </p>
            )}
          </section>

          <button
            type="submit"
            disabled={validation.hasErrors || players.length < 2}
            className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            Empezar partida
          </button>
        </form>
      </div>

      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={onClearSaved}
        title="¿Borrar la partida guardada?"
        description="Se quitará del acceso rápido, pero podrás recuperarla desde el aviso inferior hasta que empieces otra."
        confirmLabel="Borrar partida"
        cancelLabel="Conservar"
        tone="danger"
      />
    </div>
  );
}
