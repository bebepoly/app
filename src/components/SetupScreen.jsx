import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Globe,
  LogIn,
  Palette,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Smartphone,
  Trash2,
  Tv,
  Users,
} from 'lucide-react';
import {
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
} from '../data/boardData';
import { loadDeletedBackup } from '../utils/storage';
import ConfirmDialog from './ConfirmDialog';
import FeedbackButton from './FeedbackButton';
import GameConfigSelectors, { TokenColorPicker } from './GameConfigSelectors';
import {
  BrandEmblem,
  ChupitoIcon,
  MedioVasoIcon,
  TragoIcon,
} from './icons/DrinkIcons';

function getColorMeta(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex) || { hex, name: 'Ficha', textColor: '#12100B' };
}

function normalizeRoomCodeInput(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
}

export default function SetupScreen({
  savedGame,
  deletedBackup: deletedBackupProp,
  onResumeGame,
  onStartGame,
  onClearSaved,
  onRestoreDeleted,
  online,
}) {
  const initialCode = normalizeRoomCodeInput(online?.initialJoinCode);

  const [playMode, setPlayMode] = useState(() => {
    if (!online?.configured && online?.initialScreenMode) return 'screen';
    return initialCode ? 'online' : 'local';
  });
  const [onlineSubTab, setOnlineSubTab] = useState(initialCode ? 'join' : 'create');
  const [screenSubTab, setScreenSubTab] = useState('create');
  const [formError, setFormError] = useState('');

  // Local mode state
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
  const [diceMode, setDiceMode] = useState('physical');
  const [drinkPreset, setDrinkPreset] = useState('clasico');
  const [modoIntensidad, setModoIntensidad] = useState('normal');
  const [endMode, setEndMode] = useState('rondas');
  const [maxRounds, setMaxRounds] = useState(10);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // Online mode state
  const [joinCode, setJoinCode] = useState(initialCode);
  const [onlineName, setOnlineName] = useState('');
  const [onlineColor, setOnlineColor] = useState(PLAYER_COLORS[0].hex);
  const [onlineDiceMode, setOnlineDiceMode] = useState('physical');
  const [onlineDrinkPreset, setOnlineDrinkPreset] = useState('clasico');
  const [onlineIntensity, setOnlineIntensity] = useState('normal');
  const [onlineEndMode, setOnlineEndMode] = useState('rondas');
  const [onlineMaxRounds, setOnlineMaxRounds] = useState(10);

  // Screen (TV / PC Host) mode state
  const [watchCode, setWatchCode] = useState(initialCode);
  const [screenDiceMode, setScreenDiceMode] = useState('digital');
  const [screenDrinkPreset, setScreenDrinkPreset] = useState('clasico');
  const [screenIntensity, setScreenIntensity] = useState('normal');
  const [screenEndMode, setScreenEndMode] = useState('rondas');
  const [screenMaxRounds, setScreenMaxRounds] = useState(10);

  useEffect(() => {
    const normalized = normalizeRoomCodeInput(online?.initialJoinCode);
    if (normalized) {
      setPlayMode('online');
      setOnlineSubTab('join');
      setJoinCode(normalized);
    }
  }, [online?.initialJoinCode]);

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

  const handleLocalSubmit = (e) => {
    e.preventDefault();
    if (players.length < 2 || validation.hasErrors) return;
    onStartGame(
      players.map(({ nombre, colorFicha }) => ({
        nombre: nombre.trim(),
        colorFicha,
      })),
      modoIntensidad,
      { mode: endMode, maxRounds },
      drinkPreset,
      diceMode
    );
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!online?.configured || online.busy) return;
    const trimmedName = onlineName.trim();
    const cleanedCode = normalizeRoomCodeInput(joinCode);
    if (cleanedCode.length !== 4 || !trimmedName) return;
    await online.joinRoom({
      code: cleanedCode,
      nombre: trimmedName,
      colorFicha: onlineColor,
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!online?.configured || online.busy) return;
    const trimmedName = onlineName.trim();
    if (!trimmedName) return;
    await online.createRoom({
      nombre: trimmedName,
      colorFicha: onlineColor,
      config: {
        diceMode: onlineDiceMode,
        drinkPreset: onlineDrinkPreset,
        modoIntensidad: onlineIntensity,
        endMode: onlineEndMode,
        maxRounds: onlineMaxRounds,
      },
    });
  };

  const handleCreateScreenSubmit = async (e) => {
    e.preventDefault();
    if (!online?.configured || online.busy) return;
    setFormError('');
    online.clearError?.();
    await online.createScreenRoom?.({
      config: {
        diceMode: screenDiceMode,
        drinkPreset: screenDrinkPreset,
        modoIntensidad: screenIntensity,
        endMode: screenEndMode,
        maxRounds: screenMaxRounds,
      },
    });
  };

  const handleWatchScreenSubmit = async (e) => {
    e.preventDefault();
    if (!online?.configured || online.busy) return;
    const cleanedCode = normalizeRoomCodeInput(watchCode);
    if (cleanedCode.length !== 4) {
      setFormError('Introduce un código de sala válido de 4 letras o números.');
      return;
    }
    setFormError('');
    online.clearError?.();
    await online.watchRoomAsScreen?.(cleanedCode);
  };

  const shownPresetId =
    playMode === 'online' && onlineSubTab === 'create'
      ? onlineDrinkPreset
      : playMode === 'screen' && screenSubTab === 'create'
        ? screenDrinkPreset
        : drinkPreset;
  const activePreset = DRINK_PRESETS[shownPresetId] || DRINK_PRESETS.clasico;

  const canJoinSubmit =
    Boolean(online?.configured) &&
    normalizeRoomCodeInput(joinCode).length === 4 &&
    onlineName.trim().length > 0 &&
    !online?.busy;

  const canCreateSubmit =
    Boolean(online?.configured) && onlineName.trim().length > 0 && !online?.busy;

  const canWatchSubmit =
    Boolean(online?.configured) &&
    normalizeRoomCodeInput(watchCode).length === 4 &&
    !online?.busy;

  const displayedError = formError || online?.error || '';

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
                Tablero de 40 casillas · Modo físico o 100 % digital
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

        {/* Primary Mode Selector */}
        <div
          role="group"
          aria-label="Modo de juego"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)]"
        >
          <button
            type="button"
            aria-pressed={playMode === 'local'}
            onClick={() => {
              setPlayMode('local');
              setFormError('');
              online?.clearError?.();
            }}
            className={`min-h-[44px] px-2 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              playMode === 'local'
                ? 'bg-[#E5A93C] text-[#12100B]'
                : 'text-[#B5B1A4] hover:text-[#F5F1E6] hover:bg-[#1E2621]'
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">En este móvil</span>
          </button>
          <button
            type="button"
            aria-pressed={playMode === 'online'}
            onClick={() => {
              setPlayMode('online');
              setFormError('');
              online?.clearError?.();
            }}
            className={`min-h-[44px] px-2 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              playMode === 'online'
                ? 'bg-[#E5A93C] text-[#12100B]'
                : 'text-[#B5B1A4] hover:text-[#F5F1E6] hover:bg-[#1E2621]'
            }`}
          >
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Sala online</span>
          </button>
          <button
            type="button"
            aria-pressed={playMode === 'screen'}
            onClick={() => {
              setPlayMode('screen');
              setFormError('');
              online?.clearError?.();
            }}
            className={`min-h-[44px] px-2 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              playMode === 'screen'
                ? 'bg-[#E5A93C] text-[#12100B]'
                : 'text-[#B5B1A4] hover:text-[#F5F1E6] hover:bg-[#1E2621]'
            }`}
          >
            <Tv className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Pantalla TV</span>
          </button>
        </div>

        {playMode === 'local' ? (
          <>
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

            {/* Local Setup Form */}
            <form onSubmit={handleLocalSubmit} className="space-y-6" noValidate>
              <GameConfigSelectors
                diceMode={diceMode}
                drinkPreset={drinkPreset}
                modoIntensidad={modoIntensidad}
                endMode={endMode}
                maxRounds={maxRounds}
                onChangeDiceMode={setDiceMode}
                onChangeDrinkPreset={setDrinkPreset}
                onChangeIntensity={setModoIntensidad}
                onChangeEndMode={setEndMode}
                onChangeMaxRounds={setMaxRounds}
              />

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
          </>
        ) : !online?.configured ? (
          <section
            aria-label="Configuración de salas online"
            className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-5 space-y-4"
          >
            <div className="space-y-2">
              <h2 className="font-display text-xl font-extrabold text-[#F5F1E6]">
                Salas online sin configurar
              </h2>
              <p className="text-sm text-[#B5B1A4] leading-relaxed">
                Las salas en tiempo real necesitan conectar un proyecto de Convex. Ejecuta{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#1E2621] text-[#E5A93C] text-xs font-mono">
                  npx convex dev
                </code>{' '}
                y define{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#1E2621] text-[#E5A93C] text-xs font-mono">
                  VITE_CONVEX_URL
                </code>{' '}
                en <code className="text-[#F5F1E6] text-xs font-mono">.env.local</code> o en las
                variables de entorno de Vercel.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPlayMode('local')}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              <span>Jugar en este móvil</span>
            </button>
          </section>
        ) : playMode === 'screen' ? (
          <div className="space-y-6">
            <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-[#E5A93C] flex items-center justify-center shrink-0">
                  <Tv className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#F5F1E6] leading-tight">
                    Modo Pantalla / TV
                  </h2>
                  <p className="text-xs text-[#B5B1A4] mt-0.5 leading-relaxed">
                    Usa este PC o TV para ver el tablero y los eventos en grande mientras todos juegan desde sus móviles.
                  </p>
                </div>
              </div>
            </section>

            {/* Sub-tabs: Crear sala en esta pantalla vs Conectar a una sala */}
            <div
              role="group"
              aria-label="Acción en modo pantalla"
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                aria-pressed={screenSubTab === 'create'}
                onClick={() => {
                  setScreenSubTab('create');
                  setFormError('');
                  online.clearError?.();
                }}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                  screenSubTab === 'create'
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                Crear sala en esta pantalla
              </button>
              <button
                type="button"
                aria-pressed={screenSubTab === 'watch'}
                onClick={() => {
                  setScreenSubTab('watch');
                  setFormError('');
                  online.clearError?.();
                }}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                  screenSubTab === 'watch'
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                Conectar a una sala
              </button>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 p-3.5 flex items-start gap-2 text-xs text-[#F5F1E6]"
              >
                <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">{displayedError}</p>
              </div>
            )}

            {screenSubTab === 'create' ? (
              <form onSubmit={handleCreateScreenSubmit} className="space-y-5" noValidate>
                <GameConfigSelectors
                  diceMode={screenDiceMode}
                  drinkPreset={screenDrinkPreset}
                  modoIntensidad={screenIntensity}
                  endMode={screenEndMode}
                  maxRounds={screenMaxRounds}
                  disabled={online.busy}
                  onChangeDiceMode={setScreenDiceMode}
                  onChangeDrinkPreset={setScreenDrinkPreset}
                  onChangeIntensity={setScreenIntensity}
                  onChangeEndMode={setScreenEndMode}
                  onChangeMaxRounds={setScreenMaxRounds}
                />

                <p className="text-xs text-[#939083] text-center px-2 leading-relaxed">
                  Esta pantalla no ocupa plaza de jugador. El primer móvil que entre también podrá cambiar reglas e iniciar.
                </p>

                <button
                  type="submit"
                  disabled={!online?.configured || online.busy}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <Tv className="w-5 h-5" aria-hidden="true" />
                  <span>{online.busy ? 'Creando pantalla...' : 'Crear sala en pantalla'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleWatchScreenSubmit} className="space-y-5" noValidate>
                <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="watch-room-code"
                      className="block text-xs font-bold uppercase tracking-wider text-[#B5B1A4]"
                    >
                      Código de sala
                    </label>
                    <input
                      id="watch-room-code"
                      type="text"
                      value={watchCode}
                      onChange={(e) => {
                        setWatchCode(normalizeRoomCodeInput(e.target.value));
                        setFormError('');
                        online.clearError?.();
                      }}
                      maxLength={4}
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="ABCD"
                      className="w-full min-h-[52px] bg-[#1E2621] border border-[rgba(236,231,218,0.14)] focus:border-[#E5A93C] focus:outline-none rounded-xl px-4 py-2.5 text-center font-display text-base font-extrabold uppercase tracking-[0.2em] text-[#E5A93C] placeholder:text-[#939083]/50"
                    />
                  </div>
                  <p className="text-xs text-[#939083] text-center leading-relaxed">
                    Conecta esta TV o PC como espectador a una sala en espera o ya empezada.
                  </p>
                </section>

                <button
                  type="submit"
                  disabled={!canWatchSubmit}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <Tv className="w-5 h-5" aria-hidden="true" />
                  <span>{online.busy ? 'Conectando...' : 'Abrir tablero en pantalla'}</span>
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Sub-tabs: Crear sala vs Unirse con código */}
            <div
              role="group"
              aria-label="Acción en sala online"
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                aria-pressed={onlineSubTab === 'create'}
                onClick={() => {
                  setOnlineSubTab('create');
                  online.clearError?.();
                }}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-sm font-bold transition cursor-pointer ${
                  onlineSubTab === 'create'
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                Crear sala
              </button>
              <button
                type="button"
                aria-pressed={onlineSubTab === 'join'}
                onClick={() => {
                  setOnlineSubTab('join');
                  online.clearError?.();
                }}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-sm font-bold transition cursor-pointer ${
                  onlineSubTab === 'join'
                    ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                    : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:bg-[#1E2621]'
                }`}
              >
                Unirse con código
              </button>
            </div>

            {online.error && (
              <div
                role="alert"
                className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 p-3.5 flex items-start gap-2 text-xs text-[#F5F1E6]"
              >
                <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">{online.error}</p>
              </div>
            )}

            {onlineSubTab === 'join' ? (
              <form onSubmit={handleJoinSubmit} className="space-y-5" noValidate>
                <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-room-code"
                      className="block text-xs font-bold uppercase tracking-wider text-[#B5B1A4]"
                    >
                      Código de sala
                    </label>
                    <input
                      id="join-room-code"
                      type="text"
                      value={joinCode}
                      onChange={(e) => {
                        setJoinCode(normalizeRoomCodeInput(e.target.value));
                        online.clearError?.();
                      }}
                      maxLength={4}
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="ABCD"
                      className="w-full min-h-[52px] bg-[#1E2621] border border-[rgba(236,231,218,0.14)] focus:border-[#E5A93C] focus:outline-none rounded-xl px-4 py-2.5 text-center font-display text-base font-extrabold uppercase tracking-[0.2em] text-[#E5A93C] placeholder:text-[#939083]/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-player-name"
                      className="block text-xs font-bold uppercase tracking-wider text-[#B5B1A4]"
                    >
                      Tu nombre
                    </label>
                    <input
                      id="join-player-name"
                      type="text"
                      value={onlineName}
                      onChange={(e) => {
                        setOnlineName(e.target.value);
                        online.clearError?.();
                      }}
                      maxLength={18}
                      placeholder="Ej. Santy"
                      className="w-full min-h-[44px] bg-[#1E2621] border border-[rgba(236,231,218,0.14)] focus:border-[#E5A93C] focus:outline-none rounded-xl px-3.5 py-2 text-base font-semibold text-[#F5F1E6] placeholder:text-[#939083]"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
                      Color de ficha
                    </span>
                    <TokenColorPicker
                      selectedColor={onlineColor}
                      onSelect={setOnlineColor}
                      disabled={online.busy}
                    />
                  </div>
                </section>

                <button
                  type="submit"
                  disabled={!canJoinSubmit}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <LogIn className="w-5 h-5" aria-hidden="true" />
                  <span>{online.busy ? 'Entrando...' : 'Entrar a la sala'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-6" noValidate>
                <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="create-player-name"
                      className="block text-xs font-bold uppercase tracking-wider text-[#B5B1A4]"
                    >
                      Tu nombre
                    </label>
                    <input
                      id="create-player-name"
                      type="text"
                      value={onlineName}
                      onChange={(e) => {
                        setOnlineName(e.target.value);
                        online.clearError?.();
                      }}
                      maxLength={18}
                      placeholder="Ej. Santy"
                      className="w-full min-h-[44px] bg-[#1E2621] border border-[rgba(236,231,218,0.14)] focus:border-[#E5A93C] focus:outline-none rounded-xl px-3.5 py-2 text-base font-semibold text-[#F5F1E6] placeholder:text-[#939083]"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
                      Color de ficha
                    </span>
                    <TokenColorPicker
                      selectedColor={onlineColor}
                      onSelect={setOnlineColor}
                      disabled={online.busy}
                    />
                  </div>
                </section>

                <GameConfigSelectors
                  diceMode={onlineDiceMode}
                  drinkPreset={onlineDrinkPreset}
                  modoIntensidad={onlineIntensity}
                  endMode={onlineEndMode}
                  maxRounds={onlineMaxRounds}
                  disabled={online.busy}
                  onChangeDiceMode={setOnlineDiceMode}
                  onChangeDrinkPreset={setOnlineDrinkPreset}
                  onChangeIntensity={setOnlineIntensity}
                  onChangeEndMode={setOnlineEndMode}
                  onChangeMaxRounds={setOnlineMaxRounds}
                />

                <button
                  type="submit"
                  disabled={!canCreateSubmit}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <QrCode className="w-5 h-5" aria-hidden="true" />
                  <span>{online.busy ? 'Creando sala...' : 'Crear sala y obtener QR'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        <footer className="pt-2">
          <FeedbackButton variant="subtle" />
        </footer>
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
