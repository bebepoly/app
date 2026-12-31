import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Crown,
  Dices,
  Flag,
  LogOut,
  Maximize2,
  Minimize2,
  QrCode,
  RotateCcw,
  Settings2,
  Sparkles,
  Tv,
  Users,
  X,
} from 'lucide-react';
import {
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
} from '../data/boardData';
import { useWakeLock } from '../hooks/useWakeLock';
import { formatDrink, getLoserPunishmentDrink } from '../utils/drinkEngine';
import { computeFinalPodium } from '../utils/gameEngine';
import {
  classifyLogEvent,
  getPlayerBoardSummary,
  getScreenSpotlight,
} from '../utils/screenEvents';
import ConfirmDialog from './ConfirmDialog';
import GameConfigSelectors, { DICE_MODES } from './GameConfigSelectors';
import ModalShell from './ModalShell';
import QrCodeCard from './QrCodeCard';
import ScreenBoardGrid from './ScreenBoardGrid';
import { BrandEmblem, JailBarsIcon, UberCarIcon } from './icons/DrinkIcons';

function getColorMeta(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex) || { hex, name: 'Ficha', textColor: '#12100B' };
}

function stripLeadingSymbol(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/^[^\p{L}\p{N}¿¡"']+\s*/u, '').trim() || text.trim();
}

function buildJoinUrl(roomCode) {
  if (typeof window === 'undefined') return `?room=${roomCode}`;
  return `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
}

function buildShortJoinDisplay(roomCode) {
  if (typeof window === 'undefined') return `?room=${roomCode}`;
  const path = window.location.pathname === '/' ? '' : window.location.pathname;
  return `${window.location.host}${path}?room=${roomCode}`;
}

function isEditableElement(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.isContentEditable);
}

function getFullscreenElement() {
  if (typeof document === 'undefined') return null;
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function isFullscreenSupported() {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const hasRequest = Boolean(root?.requestFullscreen || root?.webkitRequestFullscreen);
  if (!hasRequest) return false;
  if (typeof document.fullscreenEnabled === 'boolean') return document.fullscreenEnabled;
  if (typeof document.webkitFullscreenEnabled === 'boolean') return document.webkitFullscreenEnabled;
  return true;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export default function ScreenModeView({ online }) {
  const room = online?.room;
  const session = online?.session;
  const isScreenHost = Boolean(online?.isScreenHost);

  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(getFullscreenElement()));
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');
  const [toastEvent, setToastEvent] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  const qrTitleId = useId();
  const lastSeenLogIdRef = useRef(null);
  const toastTimerRef = useRef(null);

  const canFullscreen = isFullscreenSupported();

  // Automatic wake lock for PC/TV display with clean unmount & visibilitychange recovery
  useWakeLock(true);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!copyFeedback) return undefined;
    const timer = window.setTimeout(() => setCopyFeedback(''), 2200);
    return () => window.clearTimeout(timer);
  }, [copyFeedback]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(getFullscreenElement()));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!canFullscreen || typeof document === 'undefined') return;
    try {
      if (getFullscreenElement()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
      } else {
        const root = document.documentElement;
        if (root?.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root?.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        }
      }
    } catch {
      // Ignore fullscreen denial on restricted browsers/TVs
    }
  }, [canFullscreen]);

  // Keyboard shortcuts: F (fullscreen), Q (QR modal during playing)
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target)) return;
      const key = event.key?.toLowerCase();
      if (key === 'f' && canFullscreen) {
        event.preventDefault();
        toggleFullscreen();
      } else if (key === 'q' && room?.status === 'playing') {
        event.preventDefault();
        setQrModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canFullscreen, toggleFullscreen, room?.status]);

  // Reset toast tracking whenever leaving playing state (e.g. rematch -> lobby -> playing)
  useEffect(() => {
    if (room?.status !== 'playing') {
      lastSeenLogIdRef.current = null;
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToastEvent(null);
    }
  }, [room?.status]);

  // Floating live event banner when a new log arrives (skips initial render)
  const gameState = room?.gameState || null;
  const latestLog = gameState?.logs?.[0] || null;
  const latestLogId = latestLog?.id || null;

  useEffect(() => {
    if (room?.status !== 'playing' || !latestLogId) return undefined;
    if (lastSeenLogIdRef.current === null) {
      lastSeenLogIdRef.current = latestLogId;
      return undefined;
    }
    if (lastSeenLogIdRef.current === latestLogId) return undefined;

    lastSeenLogIdRef.current = latestLogId;
    const classification = classifyLogEvent(latestLog.text);
    setToastEvent({
      id: latestLogId,
      text: stripLeadingSymbol(latestLog.text),
      ...classification,
    });

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastEvent(null);
      toastTimerRef.current = null;
    }, 4500);

    return undefined;
  }, [room?.status, latestLogId, latestLog?.text]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const spotlight = useMemo(
    () => (gameState ? getScreenSpotlight(gameState) : null),
    [gameState]
  );

  const playerSummaries = useMemo(
    () => (gameState ? getPlayerBoardSummary(gameState) : []),
    [gameState]
  );

  const podium = useMemo(
    () => (room?.status === 'finished' && gameState ? computeFinalPodium(gameState) : null),
    [room?.status, gameState]
  );

  const handleLeaveRequest = () => {
    if (isScreenHost) {
      setConfirmLeaveOpen(true);
    } else {
      online?.leaveRoom?.();
    }
  };

  const handleCopyJoinUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyFeedback('Enlace copiado');
    } catch {
      setCopyFeedback('No se pudo copiar');
    }
  };

  // Connection state: Reconnecting
  if (session && room === undefined) {
    return (
      <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.16)] p-8 text-center space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          <div className="flex justify-center">
            <div className="relative">
              <BrandEmblem className="w-16 h-16 animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E2621] border border-[rgba(236,231,218,0.14)] text-xs font-bold uppercase tracking-wider text-[#E5A93C]">
              <Tv className="w-3.5 h-3.5" aria-hidden="true" />
              Modo Pantalla
            </span>
            <h1 className="font-display text-3xl font-extrabold text-[#F5F1E6]">
              Conectando a la mesa…
            </h1>
            {session.code && (
              <p className="font-display text-2xl font-extrabold tracking-[0.22em] pl-[0.22em] text-[#E5A93C] tabular-nums">
                {session.code}
              </p>
            )}
            <p className="text-sm text-[#B5B1A4]">
              Sincronizando la sala en tiempo real para esta pantalla.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Connection state: Room not found / expired
  if (session && room === null) {
    return (
      <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl bg-[#151B17] border border-[#E05252]/40 p-8 text-center space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E05252]/15 border border-[#E05252]/40 flex items-center justify-center text-[#E05252]">
            <AlertCircle className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-extrabold text-[#F5F1E6]">
              Sala no encontrada o expirada
            </h1>
            <p className="text-sm text-[#B5B1A4] leading-relaxed">
              Esta sala ya no existe o se ha cerrado. Crea una nueva desde el inicio o introduce otro código.
            </p>
          </div>
          <button
            type="button"
            onClick={() => online?.clearLocalRoomSession?.()}
            className="w-full min-h-[52px] px-6 py-3 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] text-[#12100B] font-display font-extrabold text-base transition cursor-pointer"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  if (!room) return null;

  const joinUrl = buildJoinUrl(room.code);
  const shortJoinDisplay = buildShortJoinDisplay(room.code);
  const lobbyPlayers = room.lobbyPlayers || [];
  const config = room.config || {
    diceMode: 'physical',
    drinkPreset: 'clasico',
    modoIntensidad: 'normal',
    endMode: 'rondas',
    maxRounds: 10,
  };
  const diceModeMeta = DICE_MODES.find((m) => m.id === config.diceMode) || DICE_MODES[0];
  const presetMeta = DRINK_PRESETS[config.drinkPreset] || DRINK_PRESETS.clasico;
  const intensityMeta = INTENSITY_MODES[config.modoIntensidad] || INTENSITY_MODES.normal;
  const endModeMeta = END_GAME_MODES[config.endMode] || END_GAME_MODES.rondas;

  const handleConfigPatch = (patch) => {
    if (!isScreenHost || online.busy) return;
    online.updateRoomConfig({ ...config, ...patch });
  };

  // =========================================================================
  // LOBBY STATE (Jackbox / Smart TV Panoramic Lobby)
  // =========================================================================
  if (room.status === 'lobby') {
    const canStart = isScreenHost && lobbyPlayers.length >= 2 && !online.busy;
    const waitingSlots = Math.max(0, 2 - lobbyPlayers.length);

    return (
      <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col">
        {/* Minimal TV Header */}
        <header className="px-6 py-4 flex items-center justify-between gap-4 border-b border-[rgba(236,231,218,0.08)] bg-[#0D110E]/95 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BrandEmblem className="w-9 h-9 xl:w-11 xl:h-11 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display text-xl xl:text-2xl font-extrabold tracking-tight text-[#F5F1E6]">
                  El Bebepoly
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[11px] font-extrabold uppercase tracking-wider text-[#E5A93C]">
                  <Tv className="w-3 h-3" aria-hidden="true" />
                  Modo Pantalla
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {canFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                title="Pantalla completa (F)"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Salir pantalla' : 'Pantalla completa'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLeaveRequest}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </header>

        {/* Error notice */}
        {online.error && (
          <div className="px-6 pt-4 max-w-7xl mx-auto w-full">
            <div
              role="alert"
              className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#F5F1E6]"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0" aria-hidden="true" />
                <span>{online.error}</span>
              </div>
              <button
                type="button"
                onClick={() => online.clearError?.()}
                className="text-xs font-bold text-[#B5B1A4] hover:text-[#F5F1E6] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        {/* Panoramic 2-Column Lobby */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-6 xl:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          {/* Left: Giant QR + Room Code */}
          <section className="lg:col-span-5 rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.16)] p-6 xl:p-8 flex flex-col items-center text-center gap-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
            <p className="text-xs xl:text-sm font-bold uppercase tracking-[0.2em] text-[#B5B1A4]">
              Escanea con tu móvil para entrar
            </p>

            <QrCodeCard
              url={joinUrl}
              roomCode={room.code}
              size={320}
              imgClassName="w-52 h-52 lg:w-60 lg:h-60 xl:w-68 xl:h-68"
              className="p-4 shadow-xl"
            />

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#939083]">
                Código de sala
              </p>
              <p
                aria-label={`Código de sala ${room.code}`}
                className="font-display text-5xl xl:text-6xl font-extrabold tracking-[0.25em] pl-[0.25em] text-[#E5A93C] tabular-nums leading-none"
              >
                {room.code}
              </p>
            </div>

            <div className="w-full space-y-2.5">
              <p className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] px-4 py-2.5 text-sm font-semibold text-[#B5B1A4] break-all">
                {shortJoinDisplay}
              </p>
              <button
                type="button"
                onClick={() => handleCopyJoinUrl(joinUrl)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.16)] text-[#F5F1E6] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {copyFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-[#2D8A56]" aria-hidden="true" />
                    <span>{copyFeedback}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                    <span>Copiar enlace de jugadores</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Right: Players + Rules + Start CTA */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Players Grid */}
            <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-[#E5A93C]" aria-hidden="true" />
                  <h2 className="font-display text-xl xl:text-2xl font-extrabold text-[#F5F1E6]">
                    Jugadores en la mesa ({lobbyPlayers.length}/8)
                  </h2>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#2D8A56]">
                  En tiempo real
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {lobbyPlayers.map((player) => {
                  const colorMeta = getColorMeta(player.colorFicha);
                  const isConnected = now - (player.lastSeenAt || 0) < 70000;
                  return (
                    <div
                      key={player.id}
                      className="rounded-2xl bg-[#1E2621] border border-[rgba(236,231,218,0.12)] px-4 py-3.5 flex items-center justify-between gap-3 animate-pop-in"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-12 h-12 rounded-2xl border border-white/20 flex items-center justify-center font-display font-extrabold text-lg shrink-0 shadow-sm"
                          style={{
                            backgroundColor: player.colorFicha,
                            color: colorMeta.textColor,
                          }}
                        >
                          {player.nombre.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-lg font-bold text-[#F5F1E6] truncate">
                            {player.nombre}
                          </p>
                          {player.isHost && (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-md bg-[#E5A93C]/18 border border-[#E5A93C]/40 text-[11px] font-bold text-[#E5A93C]">
                              <Crown className="w-3 h-3" aria-hidden="true" />
                              Anfitrión
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        title={isConnected ? 'Conectado' : 'Sin señal reciente'}
                        className={`w-3 h-3 rounded-full shrink-0 ${
                          isConnected ? 'bg-[#2D8A56] animate-pulse' : 'bg-[#939083]/45'
                        }`}
                      />
                    </div>
                  );
                })}

                {Array.from({ length: waitingSlots }).map((_, idx) => (
                  <div
                    key={`empty_${idx}`}
                    className="rounded-2xl border-2 border-dashed border-[rgba(236,231,218,0.12)] bg-[#0D110E]/50 px-4 py-5 flex items-center justify-center text-sm font-semibold text-[#939083]"
                  >
                    Esperando jugador…
                  </div>
                ))}
              </div>
            </section>

            {/* Rules Summary Card */}
            <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-display text-xl font-extrabold text-[#F5F1E6]">
                  Reglas de la partida
                </h2>
                {isScreenHost && (
                  <button
                    type="button"
                    aria-expanded={configOpen}
                    onClick={() => setConfigOpen((prev) => !prev)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.16)] text-[#F5F1E6] text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer"
                  >
                    <Settings2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                    <span>{configOpen ? 'Ocultar ajustes' : 'Cambiar reglas'}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 text-sm font-bold">
                <span className="px-3.5 py-2 rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6]">
                  Dados: <span className="text-[#E5A93C]">{diceModeMeta.label}</span>
                </span>
                <span className="px-3.5 py-2 rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6]">
                  Bebidas: <span className="text-[#E5A93C]">{presetMeta.label}</span>
                </span>
                <span className="px-3.5 py-2 rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6]">
                  Intensidad:{' '}
                  <span
                    className={
                      config.modoIntensidad === 'hardcore' ? 'text-[#E05252]' : 'text-[#E5A93C]'
                    }
                  >
                    {intensityMeta.label}
                  </span>
                </span>
                <span className="px-3.5 py-2 rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] tabular-nums">
                  Fin:{' '}
                  <span className="text-[#E5A93C]">
                    {config.endMode === 'rondas'
                      ? `${endModeMeta.shortLabel} (${config.maxRounds})`
                      : endModeMeta.shortLabel}
                  </span>
                </span>
              </div>

              {isScreenHost && configOpen && (
                <div className="pt-4 border-t border-[rgba(236,231,218,0.10)]">
                  <GameConfigSelectors
                    diceMode={config.diceMode}
                    drinkPreset={config.drinkPreset}
                    modoIntensidad={config.modoIntensidad}
                    endMode={config.endMode}
                    maxRounds={config.maxRounds}
                    disabled={online.busy}
                    onChangeDiceMode={(diceMode) => handleConfigPatch({ diceMode })}
                    onChangeDrinkPreset={(drinkPreset) => handleConfigPatch({ drinkPreset })}
                    onChangeIntensity={(modoIntensidad) => handleConfigPatch({ modoIntensidad })}
                    onChangeEndMode={(endMode) => handleConfigPatch({ endMode })}
                    onChangeMaxRounds={(maxRounds) => handleConfigPatch({ maxRounds })}
                  />
                </div>
              )}

              {isScreenHost ? (
                <div className="pt-2 space-y-3">
                  <p className="text-xs sm:text-sm text-[#B5B1A4]">
                    El primer jugador que entre también puede controlar las reglas e iniciar desde su móvil.
                  </p>
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={() => online.startGame?.()}
                    className="w-full min-h-[58px] px-8 py-4 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-xl tracking-tight inline-flex items-center justify-center gap-3 shadow-[0_12px_30px_rgba(0,0,0,0.45)] disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Dices className="w-6 h-6" aria-hidden="true" />
                    <span>Empezar partida</span>
                  </button>
                  {lobbyPlayers.length < 2 && (
                    <p className="text-xs text-[#939083] text-center">
                      Se necesitan al menos 2 jugadores conectados para empezar.
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#0D110E]/80 border border-[rgba(236,231,218,0.12)] px-5 py-4 text-center">
                  <p className="text-base font-semibold text-[#B5B1A4]">
                    Esperando a que el anfitrión inicie la partida…
                  </p>
                </div>
              )}
            </section>
          </div>
        </main>

        <ConfirmDialog
          isOpen={confirmLeaveOpen}
          onClose={() => setConfirmLeaveOpen(false)}
          onConfirm={() => online.leaveRoom?.()}
          title="¿Salir de la sala?"
          description="Si cierras esta pantalla anfitriona, los jugadores conectados podrían perder la sala si no queda otro anfitrión."
          confirmLabel="Salir de la sala"
          cancelLabel="Quedarme"
          tone="danger"
        />
      </div>
    );
  }

  // =========================================================================
  // FINISHED STATE (Big-Screen Podium)
  // =========================================================================
  if (room.status === 'finished' && podium) {
    const winnerIds = new Set(podium.winners.map((w) => w.player.id));
    const topThree = podium.rankedPlayers.slice(0, 3);
    const restPlayers = podium.rankedPlayers.slice(3);
    const mentionItems = [
      podium.mentions?.elPerdido && {
        label: 'El Perdido',
        sub: 'Más alcohol bebido',
        player: podium.mentions.elPerdido.player,
        value: `${podium.mentions.elPerdido.alcoholPts} pts`,
        color: 'text-[#E05252]',
      },
      podium.mentions?.elGeneroso && {
        label: 'El Generoso',
        sub: 'Más tragos repartidos',
        player: podium.mentions.elGeneroso.player,
        value: `${podium.mentions.elGeneroso.tragosRepartidos} rep.`,
        color: 'text-[#2D8A56]',
      },
      podium.mentions?.elTibio && {
        label: 'El Tibio',
        sub: 'Menor interacción total',
        player: podium.mentions.elTibio.player,
        value: `${podium.mentions.elTibio.totalInteraction} pts`,
        color: 'text-[#3E8EDE]',
      },
    ].filter(Boolean);

    return (
      <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col">
        <header className="px-6 py-4 flex items-center justify-between gap-4 border-b border-[rgba(236,231,218,0.08)] shrink-0">
          <div className="flex items-center gap-3">
            <BrandEmblem className="w-9 h-9" />
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#F5F1E6]">
                Podio final · Sala {room.code}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {canFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Salir pantalla' : 'Pantalla completa'}
                </span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 space-y-6">
          {online.error && (
            <div
              role="alert"
              className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#F5F1E6]"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0" aria-hidden="true" />
                <span>{online.error}</span>
              </div>
              <button
                type="button"
                onClick={() => online.clearError?.()}
                className="text-xs font-bold text-[#B5B1A4] hover:text-[#F5F1E6] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {podium.showLoserPunishment && (
            <div className="rounded-3xl bg-[#E05252] text-[#F5F1E6] px-6 py-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-3">
                <Sparkles className="w-7 h-7 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-display text-xl xl:text-2xl font-extrabold">
                    Castigo final: cada perdedor cumple{' '}
                    {formatDrink(
                      getLoserPunishmentDrink(
                        gameState?.modoIntensidad,
                        gameState?.drinkPreset || 'clasico'
                      ),
                      gameState?.drinkPreset || 'clasico',
                      { withEmoji: false }
                    )}
                  </p>
                  <p className="text-sm text-[#F5F1E6]/90">
                    {podium.isAbsoluteTie
                      ? 'Empate absoluto en la cima: todos menos los ganadores beben.'
                      : `Todos excepto ${podium.winner?.player.nombre} cumplen el castigo de inmediato.`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Top 3 Podium Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end">
            {topThree.map((entry, idx) => {
              const colorMeta = getColorMeta(entry.player.colorFicha);
              const isWinner = winnerIds.has(entry.player.id);
              return (
                <div
                  key={entry.player.id}
                  className={`rounded-3xl bg-[#151B17] border p-6 text-center flex flex-col items-center gap-3 shadow-[0_16px_40px_rgba(0,0,0,0.4)] ${
                    idx === 0
                      ? 'border-[#E5A93C] md:order-2 md:py-9'
                      : idx === 1
                        ? 'border-[rgba(236,231,218,0.22)] md:order-1'
                        : 'border-[rgba(236,231,218,0.14)] md:order-3'
                  }`}
                >
                  <span className="text-4xl xl:text-5xl leading-none" aria-hidden="true">
                    {MEDALS[idx]}
                  </span>
                  <span
                    className="w-16 h-16 xl:w-20 xl:h-20 rounded-2xl border-2 border-[#0D110E] flex items-center justify-center font-display text-2xl xl:text-3xl font-extrabold shadow-md"
                    style={{
                      backgroundColor: entry.player.colorFicha,
                      color: colorMeta.textColor,
                    }}
                  >
                    {entry.player.nombre.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 max-w-full">
                    <h2 className="font-display text-2xl xl:text-3xl font-extrabold text-[#F5F1E6] truncate">
                      {entry.player.nombre}
                    </h2>
                    {isWinner && (
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D8A56] mt-0.5">
                        {podium.isAbsoluteTie ? 'Empate ganador' : 'Campeón'}
                      </p>
                    )}
                  </div>
                  <p className="font-display text-3xl xl:text-4xl font-extrabold text-[#E5A93C] tabular-nums">
                    {entry.patrimonialScore} pts
                  </p>
                  <p className="text-xs xl:text-sm text-[#B5B1A4] tabular-nums">
                    {entry.propiedadesCount} prop · {entry.garitos} Garitos · {entry.discotecas} Discotecas
                  </p>
                </div>
              );
            })}
          </section>

          {/* Rest of players */}
          {restPlayers.length > 0 && (
            <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {restPlayers.map((entry, idx) => (
                  <div
                    key={entry.player.id}
                    className="rounded-2xl bg-[#1E2621] border border-[rgba(236,231,218,0.10)] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-display text-lg font-extrabold text-[#939083] tabular-nums w-8">
                        #{idx + 4}
                      </span>
                      <span
                        className="w-4 h-4 rounded-full shrink-0"
                        style={{ backgroundColor: entry.player.colorFicha }}
                      />
                      <span className="font-bold text-base text-[#F5F1E6] truncate">
                        {entry.player.nombre}
                      </span>
                    </div>
                    <span className="font-display text-lg font-extrabold text-[#E5A93C] tabular-nums shrink-0">
                      {entry.patrimonialScore} pts
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Special Mentions */}
          {mentionItems.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mentionItems.map((m) => (
                <div
                  key={m.label}
                  className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className={`text-xs font-extrabold uppercase tracking-wider ${m.color}`}>
                      {m.label}
                    </p>
                    <p className="font-display text-xl font-extrabold text-[#F5F1E6] truncate mt-0.5">
                      {m.player.nombre}
                    </p>
                    <p className="text-xs text-[#939083]">{m.sub}</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-[#1E2621] border border-[rgba(236,231,218,0.12)] font-display text-base font-extrabold text-[#E5A93C] tabular-nums shrink-0">
                    {m.value}
                  </span>
                </div>
              ))}
            </section>
          )}

          {/* Footer Controls */}
          <footer className="flex flex-wrap items-center justify-center gap-4 pt-2">
            {isScreenHost ? (
              <button
                type="button"
                disabled={online.busy}
                onClick={() => online.rematch?.()}
                className="min-h-[56px] px-8 py-4 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:opacity-50 text-[#12100B] font-display font-extrabold text-xl inline-flex items-center gap-3 shadow-lg transition cursor-pointer disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-6 h-6" aria-hidden="true" />
                <span>Nueva partida (Revancha)</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] px-6 py-4 text-base font-semibold text-[#B5B1A4]">
                Esperando a que el anfitrión inicie la revancha…
              </div>
            )}

            <button
              type="button"
              disabled={online.busy}
              onClick={handleLeaveRequest}
              className="min-h-[56px] px-6 py-4 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-50 border border-[rgba(236,231,218,0.16)] text-[#F5F1E6] font-bold text-base inline-flex items-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </footer>
        </main>

        <ConfirmDialog
          isOpen={confirmLeaveOpen}
          onClose={() => setConfirmLeaveOpen(false)}
          onConfirm={() => online.leaveRoom?.()}
          title="¿Salir de la sala?"
          description="Puedes volver a la sala más tarde o iniciar una nueva desde el menú principal."
          confirmLabel="Salir de la sala"
          cancelLabel="Quedarme"
          tone="danger"
        />
      </div>
    );
  }

  // =========================================================================
  // PLAYING STATE (16:9 Live Broadcast)
  // =========================================================================
  const logs = (gameState?.logs || []).slice(0, 30);
  const roundText =
    gameState?.endMode === 'rondas'
      ? `Ronda ${gameState.currentRound}/${gameState.maxRounds}`
      : gameState?.endMode === 'muerte_subita'
        ? `R${gameState.currentRound} · Muerte Súbita`
        : `R${gameState?.currentRound || 1} · Libre`;

  return (
    <div className="min-h-dvh lg:h-screen lg:overflow-hidden bg-[#0D110E] text-[#F5F1E6] flex flex-col relative">
      {/* Floating New Event Banner */}
      {toastEvent && (
        <div
          key={toastEvent.id}
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,720px)] pointer-events-none animate-pop-in"
        >
          <div
            className={`rounded-2xl bg-[#151B17]/95 backdrop-blur-sm border border-[rgba(236,231,218,0.22)] border-l-4 ${toastEvent.borderClass} px-5 py-3 shadow-[0_18px_40px_rgba(0,0,0,0.6)] flex items-center gap-3`}
          >
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold uppercase tracking-wider shrink-0 ${toastEvent.badgeClass}`}
            >
              {toastEvent.label}
            </span>
            <p className="font-display text-base xl:text-lg font-bold text-[#F5F1E6] leading-snug truncate">
              {toastEvent.text}
            </p>
          </div>
        </div>
      )}

      {/* Compact Top Bar (~56px) */}
      <header className="h-14 shrink-0 px-4 xl:px-6 border-b border-[rgba(236,231,218,0.10)] bg-[#111713] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandEmblem className="w-7 h-7 shrink-0" />
          <span className="font-display text-base xl:text-lg font-extrabold tracking-tight text-[#F5F1E6] whitespace-nowrap">
            El Bebepoly
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[10px] font-extrabold uppercase tracking-wider text-[#E5A93C] shrink-0">
            <Tv className="w-3 h-3" aria-hidden="true" />
            MODO PANTALLA
          </span>
          <span className="px-2.5 py-0.5 rounded-md bg-[#1E2621] border border-[rgba(236,231,218,0.14)] font-display text-xs xl:text-sm font-extrabold tracking-[0.18em] pl-[0.38rem] text-[#E5A93C] tabular-nums shrink-0">
            {room.code}
          </span>
          <span className="hidden md:inline-flex px-2.5 py-0.5 rounded-md bg-[#0D110E] border border-[rgba(236,231,218,0.10)] text-xs font-semibold text-[#B5B1A4] tabular-nums shrink-0">
            {roundText}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            title="Mostrar código QR (Q)"
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
            <span>QR</span>
          </button>

          {canFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              title="Pantalla completa (F)"
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">
                {isFullscreen ? 'Reducir' : 'Completa'}
              </span>
            </button>
          )}

          {isScreenHost && (
            <button
              type="button"
              onClick={() => setConfirmFinishOpen(true)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#E05252]/18 hover:bg-[#E05252]/30 border border-[#E05252]/45 text-[#FCA5A5] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Terminar</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLeaveRequest}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#B5B1A4] hover:text-[#F5F1E6] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Error notice */}
      {online.error && (
        <div className="px-3 xl:px-4 pt-3 shrink-0">
          <div
            role="alert"
            className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 px-4 py-2.5 flex items-center justify-between gap-3 text-sm text-[#F5F1E6]"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0" aria-hidden="true" />
              <span>{online.error}</span>
            </div>
            <button
              type="button"
              onClick={() => online.clearError?.()}
              className="text-xs font-bold text-[#B5B1A4] hover:text-[#F5F1E6] cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Main 16:9 Split Grid */}
      <main className="flex-1 lg:min-h-0 p-3 xl:p-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_440px] gap-3 xl:gap-4 items-stretch">
        {/* Left: Giant 11×11 Board */}
        <section className="flex items-center justify-center min-w-0 lg:min-h-0">
          {gameState && (
            <ScreenBoardGrid gameState={gameState} spotlight={spotlight} />
          )}
        </section>

        {/* Right: Players + Live Event Feed */}
        <aside className="flex flex-col gap-3 xl:gap-4 min-h-0 lg:overflow-hidden">
          {/* Players Panel */}
          <section className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-3.5 xl:p-4 flex flex-col gap-2.5 lg:max-h-[54%] lg:min-h-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <h2 className="text-xs xl:text-sm font-extrabold uppercase tracking-wider text-[#B5B1A4]">
                  Jugadores en mesa ({playerSummaries.length})
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-[#939083]">
                Pts bebida · Prop.
              </span>
            </div>

            <div className="space-y-1.5 overflow-y-auto pr-1 min-h-0">
              {playerSummaries.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2.5 transition ${
                    p.isCurrentTurn
                      ? 'bg-[#1E2621] border-[#E5A93C] shadow-[0_0_16px_rgba(229,169,60,0.22)]'
                      : p.abandoned
                        ? 'bg-[#0D110E]/60 border-[#E05252]/30 opacity-60'
                        : 'bg-[#0D110E]/75 border-[rgba(236,231,218,0.08)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 xl:w-9 xl:h-9 rounded-xl border border-[#0D110E] flex items-center justify-center font-display font-extrabold text-sm shrink-0 ${
                        p.isCurrentTurn ? 'ring-2 ring-[#F5F1E6]' : ''
                      }`}
                      style={{ backgroundColor: p.colorFicha, color: p.textColor }}
                    >
                      {p.nombre.slice(0, 1).toUpperCase()}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm xl:text-base font-bold text-[#F5F1E6] truncate">
                          {p.nombre}
                        </span>
                        <span className="text-[10px] font-bold text-[#939083] tabular-nums shrink-0">
                          #{p.rank}
                        </span>
                        {p.enCarcel && (
                          <span
                            title="En el Calabozo"
                            className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#E05252]/20 text-[#FCA5A5] text-[10px] font-bold shrink-0"
                          >
                            <JailBarsIcon className="w-3 h-3" />
                          </span>
                        )}
                        {p.uberRondas > 0 && (
                          <span
                            title="Modo Uber activo"
                            className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#3E8EDE]/20 text-[#93C5FD] text-[10px] font-bold shrink-0"
                          >
                            <UberCarIcon className="w-3 h-3" />
                          </span>
                        )}
                        {p.abandoned && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E05252]/25 text-[#FCA5A5] text-[10px] font-extrabold uppercase shrink-0">
                            Fuera
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] xl:text-xs text-[#939083] truncate">
                        {p.shortTileName || `Casilla #${p.posicion}`}
                        {p.retosCompletados > 0 && ` · ${p.retosCompletados} reto${p.retosCompletados === 1 ? '' : 's'}`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums leading-tight">
                    <p className="font-display text-sm xl:text-base font-extrabold text-[#E5A93C]">
                      {p.alcoholPts} pts
                    </p>
                    <p className="text-[11px] font-semibold text-[#B5B1A4]">
                      {p.propertiesCount} prop
                      {p.garitos > 0 ? ` · ${p.garitos}G` : ''}
                      {p.discotecas > 0 ? ` · ${p.discotecas}D` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Live Events Feed */}
          <section className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-3.5 xl:p-4 flex flex-col gap-2.5 flex-1 lg:min-h-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <h2 className="text-xs xl:text-sm font-extrabold uppercase tracking-wider text-[#B5B1A4]">
                  Eventos en directo
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-[#939083] tabular-nums">
                {logs.length} recientes
              </span>
            </div>

            {logs.length === 0 ? (
              <p className="text-sm text-[#939083] py-6 text-center">
                Aún no hay movimientos en la mesa.
              </p>
            ) : (
              <ul className="space-y-1.5 overflow-y-auto pr-1 min-h-0">
                {logs.map((entry, idx) => {
                  const info = classifyLogEvent(entry.text);
                  const isNewest = idx === 0;
                  return (
                    <li
                      key={entry.id || `${idx}_${entry.turn}`}
                      className={`rounded-xl border border-[rgba(236,231,218,0.08)] border-l-4 ${info.borderClass} px-3 py-2 text-xs xl:text-sm leading-snug ${
                        isNewest
                          ? 'bg-[#1E2621] text-[#F5F1E6] font-semibold animate-pop-in'
                          : 'bg-[#0D110E]/70 text-[#B5B1A4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span
                          className={`inline-flex px-1.5 py-0.5 rounded border text-[9px] xl:text-[10px] font-extrabold uppercase tracking-wider ${info.badgeClass}`}
                        >
                          {info.label}
                        </span>
                        {entry.turn && (
                          <span className="text-[10px] text-[#939083] tabular-nums">
                            T{entry.turn}
                          </span>
                        )}
                      </div>
                      <p className="break-words">{entry.text}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </main>

      {/* On-demand QR Modal */}
      <ModalShell
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        titleId={qrTitleId}
        dismissible
        maxWidthClass="max-w-sm"
      >
        <div className="p-6 text-center space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3
              id={qrTitleId}
              className="font-display text-xl font-extrabold text-[#F5F1E6]"
            >
              Unirse o reconectar
            </h3>
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Cerrar código QR"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] text-[#B5B1A4] hover:text-[#F5F1E6] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <QrCodeCard
            url={joinUrl}
            roomCode={room.code}
            size={300}
            imgClassName="w-56 h-56 sm:w-64 sm:h-64"
            className="mx-auto p-3.5"
          />

          <p className="font-display text-4xl font-extrabold tracking-[0.22em] pl-[0.22em] text-[#E5A93C] tabular-nums">
            {room.code}
          </p>

          <p className="text-xs text-[#B5B1A4] break-all">{shortJoinDisplay}</p>

          <button
            type="button"
            onClick={() => handleCopyJoinUrl(joinUrl)}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {copyFeedback ? (
              <>
                <Check className="w-4 h-4 text-[#2D8A56]" aria-hidden="true" />
                <span>{copyFeedback}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <span>Copiar enlace</span>
              </>
            )}
          </button>
        </div>
      </ModalShell>

      {/* Host Finish Game Confirmation */}
      <ConfirmDialog
        isOpen={confirmFinishOpen}
        onClose={() => setConfirmFinishOpen(false)}
        onConfirm={() => online.dispatchAction?.({ type: 'FINISH_GAME' })}
        title="¿Terminar la partida ahora?"
        description="Se cerrará la partida para todos los jugadores y se mostrará el podio final inmediatamente."
        confirmLabel="Terminar partida"
        cancelLabel="Seguir jugando"
        tone="danger"
      />

      {/* Host Leave Room Confirmation */}
      <ConfirmDialog
        isOpen={confirmLeaveOpen}
        onClose={() => setConfirmLeaveOpen(false)}
        onConfirm={() => online.leaveRoom?.()}
        title="¿Salir del Modo Pantalla?"
        description="Esta pantalla dejará de mostrar la mesa. Los jugadores podrán seguir en su móvil o volver a abrir el Modo Pantalla."
        confirmLabel="Salir"
        cancelLabel="Quedarme"
        tone="danger"
      />
    </div>
  );
}
