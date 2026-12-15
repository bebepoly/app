import { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  Dices,
  Download,
  Flag,
  Home,
  Map as MapIcon,
  Repeat2,
  RotateCcw,
  Settings2,
  Sun,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Vibrate,
  X,
} from 'lucide-react';
import { DRINK_PRESETS, END_GAME_MODES, INTENSITY_MODES, PLAYER_COLORS } from './data/boardData';
import {
  addManualDrinkStat,
  adjustPlayerDrink,
  advanceModalOrTurn,
  clearDeletedBackup,
  clearGameState,
  createNewGame,
  executePropertyTrade,
  finishGameByAbandon,
  finishGameManually,
  getFreePropertiesCount,
  loadDeletedBackup,
  loadGameState,
  payBailBeforeRoll,
  resolveBuyProperty,
  resolveCardAction,
  resolveDistributeDrinks,
  resolvePayRent,
  resolveTax,
  resolveUpgradeProperty,
  saveDeletedBackup,
  saveGameState,
  submitPhysicalDiceRoll,
  upgradePropertyManually,
  useJailFreeCardBeforeRoll,
} from './utils/gameEngine';
import { useHaptics } from './hooks/useHaptics';
import { usePwaUpdate } from './hooks/usePwaUpdate';
import { useWakeLock } from './hooks/useWakeLock';
import ConfirmDialog from './components/ConfirmDialog';
import DiceControlPanel from './components/DiceControlPanel';
import ModalShell from './components/ModalShell';
import ResolutionModal from './components/ResolutionModal';
import SetupScreen from './components/SetupScreen';
import {
  BrandEmblem,
  ChupitoIcon,
  JailBarsIcon,
  MedioVasoIcon,
  PotIcon,
  SuddenDeathIcon,
  TragoIcon,
  UberCarIcon,
} from './components/icons/DrinkIcons';

const BoardView = lazy(() => import('./components/BoardView'));
const RankingView = lazy(() => import('./components/RankingView'));
const PlayersView = lazy(() => import('./components/PlayersView'));
const PodiumScreen = lazy(() => import('./components/PodiumScreen'));
const TradeModal = lazy(() => import('./components/TradeModal'));
const AbandonModal = lazy(() => import('./components/AbandonModal'));

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function PanelSkeleton() {
  return (
    <div
      className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] p-5 space-y-4 animate-pulse"
      aria-busy="true"
      aria-label="Cargando vista"
    >
      <div className="h-5 w-40 rounded-lg bg-[#1E2621]" />
      <div className="h-24 w-full rounded-2xl bg-[#1E2621]" />
      <div className="h-16 w-full rounded-2xl bg-[#1E2621]" />
      <div className="h-16 w-full rounded-2xl bg-[#1E2621]" />
    </div>
  );
}

function ScreenSkeleton() {
  return (
    <div
      className="min-h-dvh bg-[#0D110E] px-4 py-8 pt-safe pb-safe"
      aria-busy="true"
      aria-label="Cargando podio"
    >
      <div className="w-full max-w-lg mx-auto space-y-4 animate-pulse">
        <div className="h-10 w-48 rounded-xl bg-[#151B17]" />
        <div className="h-44 w-full rounded-3xl bg-[#151B17]" />
        <div className="h-28 w-full rounded-2xl bg-[#151B17]" />
        <div className="h-28 w-full rounded-2xl bg-[#151B17]" />
      </div>
    </div>
  );
}

function ModalSkeleton() {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.20)] p-5 space-y-3 animate-pulse pb-safe">
        <div className="h-6 w-44 rounded-lg bg-[#1E2621]" />
        <div className="h-28 w-full rounded-2xl bg-[#1E2621]" />
        <div className="h-12 w-full rounded-xl bg-[#1E2621]" />
      </div>
    </div>
  );
}

export default function App() {
  const [savedGame, setSavedGame] = useState(() => loadGameState());
  const [deletedBackup, setDeletedBackup] = useState(() => loadDeletedBackup());
  const [gameState, setGameState] = useState(null);
  const [historyStack, setHistoryStack] = useState([]);
  const [activeTab, setActiveTab] = useState('play'); // 'play' | 'board' | 'players' | 'ranking'
  const [boardViewMode, setBoardViewMode] = useState('grid'); // 'grid' | 'list'
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [undoToast, setUndoToast] = useState(false);

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const undoToastTimerRef = useRef(null);
  const optionsTitleId = useId();

  const haptics = useHaptics();
  const wakeLock = useWakeLock(false);
  const pwaUpdate = usePwaUpdate();

  // Persist changes to localStorage without triggering redundant savedGame state updates
  useEffect(() => {
    if (gameState && (gameState.phase === 'playing' || gameState.phase === 'finished')) {
      saveGameState(gameState);
    }
  }, [gameState]);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeTab, gameState?.phase]);

  useEffect(() => {
    return () => {
      if (undoToastTimerRef.current) {
        clearTimeout(undoToastTimerRef.current);
      }
    };
  }, []);

  const commitGameState = useCallback((updater) => {
    const current = gameStateRef.current;
    if (!current) return;
    const next = typeof updater === 'function' ? updater(current) : updater;
    if (!next || next === current) return;
    gameStateRef.current = next;
    setHistoryStack((prevStack) => [...prevStack.slice(-9), current]);
    setGameState(next);
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryStack((prevStack) => {
      if (prevStack.length === 0) return prevStack;
      const previousSnapshot = prevStack[prevStack.length - 1];
      gameStateRef.current = previousSnapshot;
      setGameState(previousSnapshot);
      return prevStack.slice(0, -1);
    });
    haptics.tap();
    setUndoToast(true);
    if (undoToastTimerRef.current) {
      clearTimeout(undoToastTimerRef.current);
    }
    undoToastTimerRef.current = setTimeout(() => {
      setUndoToast(false);
    }, 2200);
  }, [haptics]);

  const handleStartGame = (playersConfig, modoIntensidad, endGameConfig, drinkPreset = 'clasico') => {
    const fresh = createNewGame(playersConfig, modoIntensidad, endGameConfig, drinkPreset);
    gameStateRef.current = fresh;
    setHistoryStack([]);
    setGameState(fresh);
    setActiveTab('play');
    haptics.confirm();
  };

  const handleRematch = () => {
    const current = gameStateRef.current;
    if (!current) return;
    const playersConfig = current.players.map((p) => ({
      nombre: p.nombre,
      colorFicha: p.colorFicha,
    }));
    const fresh = createNewGame(
      playersConfig,
      current.modoIntensidad,
      {
        mode: current.endMode,
        maxRounds: current.maxRounds,
      },
      current.drinkPreset || 'clasico'
    );
    gameStateRef.current = fresh;
    setHistoryStack([]);
    setGameState(fresh);
    setActiveTab('play');
    haptics.confirm();
  };

  const handleResumeGame = () => {
    if (!savedGame) return;
    gameStateRef.current = savedGame;
    setHistoryStack([]);
    setGameState(savedGame);
    setActiveTab('play');
    haptics.tap();
  };

  const handleClearSaved = () => {
    if (savedGame) {
      saveDeletedBackup(savedGame);
    }
    clearGameState();
    setSavedGame(null);
    setDeletedBackup(loadDeletedBackup());
    haptics.tap();
  };

  const handleRestoreDeleted = (backup) => {
    if (!backup) return;
    saveGameState(backup);
    clearDeletedBackup();
    setDeletedBackup(null);
    setSavedGame(backup);
    setHistoryStack([]);
    gameStateRef.current = backup;
    setGameState(backup);
    setActiveTab('play');
    haptics.confirm();
  };

  const handleResetToSetup = () => {
    setShowMenuModal(false);
    setHistoryStack([]);
    gameStateRef.current = null;
    setGameState(null);
    setSavedGame(loadGameState());
  };

  const handleHardResetGame = () => {
    const snapshotToBackup = gameStateRef.current || savedGame;
    if (snapshotToBackup) {
      saveDeletedBackup(snapshotToBackup);
    }
    clearGameState();
    setSavedGame(null);
    setDeletedBackup(loadDeletedBackup());
    setHistoryStack([]);
    setShowMenuModal(false);
    setConfirmDeleteOpen(false);
    gameStateRef.current = null;
    setGameState(null);
    haptics.tap();
  };

  const uberPlayers = useMemo(() => {
    if (!gameState?.players) return [];
    return gameState.players.filter((p) => (p.uberRondas || 0) > 0);
  }, [gameState?.players]);

  if (!gameState) {
    return (
      <SetupScreen
        savedGame={savedGame}
        deletedBackup={deletedBackup}
        onResumeGame={handleResumeGame}
        onStartGame={handleStartGame}
        onClearSaved={handleClearSaved}
        onRestoreDeleted={handleRestoreDeleted}
      />
    );
  }

  if (gameState.phase === 'finished') {
    return (
      <Suspense fallback={<ScreenSkeleton />}>
        <PodiumScreen
          gameState={gameState}
          onRematch={handleRematch}
          onBackToSetup={handleHardResetGame}
        />
      </Suspense>
    );
  }

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const intensityInfo = INTENSITY_MODES[gameState.modoIntensidad] || INTENSITY_MODES.normal;
  const endModeInfo = END_GAME_MODES[gameState.endMode] || END_GAME_MODES.rondas;
  const presetInfo = DRINK_PRESETS[gameState.drinkPreset || 'clasico'] || DRINK_PRESETS.clasico;
  const freePropsCount = getFreePropertiesCount(gameState.propertyStates);
  const canUndo = historyStack.length > 0;

  const roundLabel =
    gameState.endMode === 'rondas'
      ? `R${gameState.currentRound}/${gameState.maxRounds}`
      : `R${gameState.currentRound}`;

  const showStatusStrip =
    uberPlayers.length > 0 ||
    gameState.endMode === 'muerte_subita' ||
    pwaUpdate.needRefresh;

  return (
    <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex flex-col">
      {/* Compact Safe-Area Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#0D110E]/95 backdrop-blur-md border-b border-[rgba(236,231,218,0.10)] pt-safe">
        <div className="max-w-lg mx-auto px-3.5 py-2.5 space-y-2">
          {/* Top Row: Brand, Round/Mode, Pot, Quick Actions */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BrandEmblem className="w-7 h-7 shrink-0" />
              <div className="min-w-0 flex flex-col">
                <span className="font-display font-bold text-sm text-[#F5F1E6] tabular-nums leading-none">
                  {roundLabel}
                </span>
                <span
                  className={`text-xs font-semibold leading-tight mt-0.5 ${
                    gameState.modoIntensidad === 'hardcore'
                      ? 'text-[#E05252]'
                      : gameState.modoIntensidad === 'suave'
                        ? 'text-[#2D8A56]'
                        : 'text-[#939083]'
                  }`}
                >
                  {intensityInfo.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Parking Pot Pill */}
              <div
                className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] text-[#2D8A56] text-xs font-bold flex items-center gap-1.5 tabular-nums"
                title="Bote acumulado en Parking Gratuito"
                aria-label={`Bote de Parking Gratuito: ${gameState.boteParking} tragos`}
              >
                <PotIcon className="w-3.5 h-3.5" />
                <span className="text-[#F5F1E6]">{gameState.boteParking}</span>
              </div>

              {/* Undo Button */}
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                aria-label="Deshacer última acción"
                title={canUndo ? 'Deshacer última acción' : 'Nada que deshacer'}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151B17] hover:bg-[#1E2621] disabled:opacity-35 disabled:pointer-events-none border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] flex items-center justify-center transition cursor-pointer"
              >
                <Undo2 className="w-4 h-4" aria-hidden="true" />
              </button>

              {/* Wake Lock Toggle */}
              {wakeLock.supported && (
                <button
                  type="button"
                  aria-pressed={wakeLock.enabled}
                  onClick={() => {
                    haptics.tap();
                    wakeLock.toggle();
                  }}
                  aria-label={
                    wakeLock.enabled
                      ? 'Desactivar pantalla encendida'
                      : 'Mantener pantalla encendida'
                  }
                  title={
                    wakeLock.active
                      ? 'Pantalla encendida activa'
                      : wakeLock.enabled
                        ? 'Pantalla encendida solicitada'
                        : 'Mantener pantalla encendida'
                  }
                  className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition cursor-pointer ${
                    wakeLock.active
                      ? 'bg-[#2D8A56]/20 border-[#2D8A56] text-[#2D8A56]'
                      : wakeLock.enabled
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#151B17] hover:bg-[#1E2621] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                  }`}
                >
                  <Sun className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {/* Options Menu Button */}
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setShowMenuModal(true);
                }}
                aria-label="Opciones de partida"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] flex items-center justify-center transition cursor-pointer"
              >
                <Settings2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Row 2: Active Turn Banner */}
          <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-extrabold text-xs shrink-0"
                style={{
                  backgroundColor: currentPlayer.colorFicha,
                  color: getTokenTextColor(currentPlayer.colorFicha),
                }}
              >
                {currentPlayer.nombre.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#939083] leading-none tabular-nums">
                  Turno #{gameState.turnCount}
                </p>
                <p className="font-display font-bold text-base text-[#F5F1E6] truncate leading-tight mt-0.5">
                  {currentPlayer.nombre}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              {currentPlayer.enCarcel && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E05252]/15 border border-[#E05252]/35 text-[#E05252] text-[11px] font-bold">
                  <JailBarsIcon className="w-3.5 h-3.5" />
                  Cárcel
                </span>
              )}
              {gameState.doblesConsecutivos > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-[#E5A93C] text-[11px] font-bold tabular-nums">
                  <Dices className="w-3.5 h-3.5" aria-hidden="true" />
                  ×{gameState.doblesConsecutivos}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1E2621] border border-[rgba(236,231,218,0.10)] text-[#B5B1A4] text-[11px] font-bold tabular-nums">
                <Home className="w-3.5 h-3.5 text-[#939083]" aria-hidden="true" />
                {currentPlayer.propiedades.length}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3.5 py-4 pb-28 space-y-4">
        {/* Conditional Active Status Strip */}
        {showStatusStrip && (
          <div className="space-y-2">
            {(uberPlayers.length > 0 || gameState.endMode === 'muerte_subita') && (
              <div className="flex flex-wrap items-center gap-2">
                {gameState.endMode === 'muerte_subita' && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums ${
                      gameState.suddenDeathTriggered || freePropsCount === 0
                        ? 'bg-[#E05252]/15 border-[#E05252]/40 text-[#E05252]'
                        : 'bg-[#151B17] border-[rgba(236,231,218,0.14)] text-[#E5A93C]'
                    }`}
                  >
                    <SuddenDeathIcon className="w-3.5 h-3.5" />
                    {gameState.suddenDeathTriggered || freePropsCount === 0
                      ? 'Muerte Súbita: última ronda'
                      : `Muerte Súbita · ${freePropsCount} libres`}
                  </span>
                )}

                {uberPlayers.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#151B17] border border-[#3E8EDE]/40 text-[#3E8EDE] text-xs font-bold">
                    <UberCarIcon className="w-3.5 h-3.5" />
                    <span>
                      Modo Uber: {uberPlayers.map((p) => p.nombre).join(', ')}
                    </span>
                  </span>
                )}
              </div>
            )}

            {pwaUpdate.needRefresh && (
              <div className="rounded-2xl bg-[#151B17] border border-[#E5A93C]/50 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Download className="w-4 h-4 text-[#E5A93C] shrink-0" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[#F5F1E6] truncate">
                    Hay una nueva versión lista
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={pwaUpdate.updateServiceWorker}
                    className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[#E5A93C] text-[#12100B] font-bold text-xs cursor-pointer"
                  >
                    Actualizar
                  </button>
                  <button
                    type="button"
                    onClick={pwaUpdate.dismiss}
                    aria-label="Cerrar aviso de actualización"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] text-[#B5B1A4] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Undo Feedback Toast */}
        {undoToast && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-[#1E2621] border border-[#E5A93C]/50 px-3.5 py-2 text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 animate-pop-in"
          >
            <Check className="w-4 h-4 text-[#2D8A56] shrink-0" aria-hidden="true" />
            Acción anterior deshecha
          </div>
        )}

        {activeTab === 'play' && (
          <div className="space-y-4">
            <DiceControlPanel
              gameState={gameState}
              haptics={haptics}
              onSubmitRoll={(val, isDoubles) =>
                commitGameState((prev) => submitPhysicalDiceRoll(prev, val, isDoubles))
              }
              onPayBail={() => commitGameState((prev) => payBailBeforeRoll(prev))}
              onUseJailCard={() => commitGameState((prev) => useJailFreeCardBeforeRoll(prev))}
              onOpenTrade={() => setShowTradeModal(true)}
              onOpenAbandon={() => setShowAbandonModal(true)}
            />

            {gameState.logs.length > 0 && (
              <section
                aria-label="Últimos eventos"
                className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] p-3.5 space-y-2"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#939083]">
                  Últimos eventos
                </p>
                <div className="space-y-1.5">
                  {gameState.logs.slice(0, 3).map((log) => (
                    <p key={log.id} className="text-xs text-[#B5B1A4] leading-snug">
                      {log.text}
                    </p>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'board' && (
          <Suspense fallback={<PanelSkeleton />}>
            <BoardView
              gameState={gameState}
              viewMode={boardViewMode}
              onViewModeChange={setBoardViewMode}
              haptics={haptics}
              onUpgradeProperty={(tileId) =>
                commitGameState((prev) => upgradePropertyManually(prev, tileId))
              }
            />
          </Suspense>
        )}

        {activeTab === 'players' && (
          <Suspense fallback={<PanelSkeleton />}>
            <PlayersView gameState={gameState} onOpenTrade={() => setShowTradeModal(true)} />
          </Suspense>
        )}

        {activeTab === 'ranking' && (
          <Suspense fallback={<PanelSkeleton />}>
            <RankingView
              gameState={gameState}
              haptics={haptics}
              onAddManualDrink={(playerId, type) =>
                commitGameState((prev) => addManualDrinkStat(prev, playerId, type))
              }
              onAdjustDrink={(playerId, type, delta) =>
                commitGameState((prev) => adjustPlayerDrink(prev, playerId, type, delta))
              }
            />
          </Suspense>
        )}
      </main>

      {/* Mobile-First Bottom Navigation */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 inset-x-0 z-30 bg-[#0D110E]/95 backdrop-blur-md border-t border-[rgba(236,231,218,0.10)] pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 px-2 py-1.5 gap-1">
          <NavButton
            active={activeTab === 'play'}
            onClick={() => {
              haptics.tap();
              setActiveTab('play');
            }}
            icon={<Dices className="w-5 h-5" aria-hidden="true" />}
            label="Turno"
          />
          <NavButton
            active={activeTab === 'board'}
            onClick={() => {
              haptics.tap();
              setActiveTab('board');
            }}
            icon={<MapIcon className="w-5 h-5" aria-hidden="true" />}
            label="Tablero"
          />
          <NavButton
            active={activeTab === 'players'}
            onClick={() => {
              haptics.tap();
              setActiveTab('players');
            }}
            icon={<Users className="w-5 h-5" aria-hidden="true" />}
            label="Jugadores"
          />
          <NavButton
            active={activeTab === 'ranking'}
            onClick={() => {
              haptics.tap();
              setActiveTab('ranking');
            }}
            icon={<Trophy className="w-5 h-5" aria-hidden="true" />}
            label="Ranking"
          />
        </div>
      </nav>

      {/* Active Tile / Card / Drink Distribution Resolution Modal */}
      <ResolutionModal
        gameState={gameState}
        haptics={haptics}
        onResolveBuy={(tileId, drink, accept) =>
          commitGameState((prev) => resolveBuyProperty(prev, tileId, drink, accept))
        }
        onResolveUpgrade={(tileId, nextLevel, drink, accept) =>
          commitGameState((prev) => resolveUpgradeProperty(prev, tileId, nextLevel, drink, accept))
        }
        onResolveRent={(tileId, ownerId, drink) =>
          commitGameState((prev) => resolvePayRent(prev, tileId, ownerId, drink))
        }
        onResolveTax={(tileId, drink, potAdd) =>
          commitGameState((prev) => resolveTax(prev, tileId, drink, potAdd))
        }
        onResolveDistribute={(modal, allocations) =>
          commitGameState((prev) => resolveDistributeDrinks(prev, modal, allocations))
        }
        onResolveCard={(modal, payload) =>
          commitGameState((prev) => resolveCardAction(prev, modal, payload))
        }
        onDismissInfo={() => commitGameState((prev) => advanceModalOrTurn(prev))}
      />

      {/* Property Trade Modal */}
      {showTradeModal && (
        <Suspense fallback={<ModalSkeleton />}>
          <TradeModal
            gameState={gameState}
            onClose={() => setShowTradeModal(false)}
            onConfirmTrade={(pA, pB, propsA, propsB) =>
              commitGameState((prev) => executePropertyTrade(prev, pA, pB, propsA, propsB))
            }
          />
        </Suspense>
      )}

      {/* Abandon Modal */}
      {showAbandonModal && (
        <Suspense fallback={<ModalSkeleton />}>
          <AbandonModal
            gameState={gameState}
            onClose={() => setShowAbandonModal(false)}
            onConfirmAbandon={(playerId) => {
              setShowAbandonModal(false);
              commitGameState((prev) => finishGameByAbandon(prev, playerId));
            }}
          />
        </Suspense>
      )}

      {/* Options Menu Modal */}
      <ModalShell
        isOpen={showMenuModal}
        onClose={() => setShowMenuModal(false)}
        titleId={optionsTitleId}
        dismissible
        maxWidthClass="max-w-sm"
      >
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id={optionsTitleId}
                className="font-display text-lg font-bold text-[#F5F1E6]"
              >
                Opciones de partida
              </h2>
              <p className="text-xs text-[#939083]">
                {endModeInfo.shortLabel} · {intensityInfo.label} · {presetInfo.label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMenuModal(false)}
              aria-label="Cerrar opciones"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] text-[#B5B1A4] hover:text-[#F5F1E6] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Preset Legend */}
          <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] p-3.5 space-y-2 text-xs text-[#B5B1A4]">
            <p className="text-[#F5F1E6] font-semibold">
              Guardado automático activo en este navegador.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <TragoIcon className="w-3.5 h-3.5 text-[#E5A93C]" />
                {presetInfo.units.tragos.singular} (1 pt)
              </span>
              <span className="inline-flex items-center gap-1">
                <MedioVasoIcon className="w-3.5 h-3.5 text-[#3E8EDE]" />
                {presetInfo.units.mediosVasos.singular} (3 pts)
              </span>
              <span className="inline-flex items-center gap-1">
                <ChupitoIcon className="w-3.5 h-3.5 text-[#E05252]" />
                {presetInfo.units.chupitos.singular} (4 pts)
              </span>
            </div>
          </div>

          {/* Quick Table Actions & Preferences */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowMenuModal(false);
                  setShowTradeModal(true);
                }}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Repeat2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                Intercambio
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenuModal(false);
                  setShowAbandonModal(true);
                }}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Flag className="w-4 h-4 text-[#E05252]" aria-hidden="true" />
                Abandono
              </button>
            </div>

            {/* Haptics Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={haptics.enabled}
              disabled={!haptics.supported}
              onClick={haptics.toggle}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-50 border border-[rgba(236,231,218,0.12)] flex items-center justify-between gap-3 text-left transition cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-[#F5F1E6]">
                <Vibrate className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <span>Vibración háptica</span>
              </span>
              <span className="text-xs font-bold text-[#B5B1A4]">
                {!haptics.supported ? 'No compatible' : haptics.enabled ? 'Activa' : 'Desactivada'}
              </span>
            </button>

            {/* Wake Lock Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={wakeLock.enabled}
              disabled={!wakeLock.supported}
              onClick={() => {
                haptics.tap();
                wakeLock.toggle();
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-50 border border-[rgba(236,231,218,0.12)] flex items-center justify-between gap-3 text-left transition cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-[#F5F1E6]">
                <Sun
                  className={`w-4 h-4 ${wakeLock.active ? 'text-[#2D8A56]' : 'text-[#E5A93C]'}`}
                  aria-hidden="true"
                />
                <span>Pantalla encendida</span>
              </span>
              <span className="text-xs font-bold text-[#B5B1A4]">
                {!wakeLock.supported
                  ? 'No compatible'
                  : wakeLock.active
                    ? 'Activa'
                    : wakeLock.enabled
                      ? 'En espera'
                      : 'Desactivada'}
              </span>
            </button>
          </div>

          {/* Session Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowMenuModal(false);
                setConfirmFinishOpen(true);
              }}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] text-[#12100B] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              Finalizar partida (ver podio final)
            </button>

            <button
              type="button"
              onClick={handleResetToSetup}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#B5B1A4]" aria-hidden="true" />
              Volver a inicio (guardar partida)
            </button>

            <button
              type="button"
              onClick={() => {
                setShowMenuModal(false);
                setConfirmDeleteOpen(true);
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#E05252]/12 border border-[#E05252]/40 hover:bg-[#E05252]/20 text-[#E05252] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Borrar partida
            </button>
          </div>
        </div>
      </ModalShell>

      {/* Confirm Finish Match */}
      <ConfirmDialog
        isOpen={confirmFinishOpen}
        onClose={() => setConfirmFinishOpen(false)}
        onConfirm={() => {
          haptics.celebrate();
          commitGameState((prev) => finishGameManually(prev));
        }}
        title="¿Finalizar la partida ahora?"
        description="Se cerrará la partida actual y pasaremos directamente al Podio Final con las puntuaciones de este momento."
        confirmLabel="Ver podio final"
        cancelLabel="Seguir jugando"
        tone="primary"
      />

      {/* Confirm Delete Match */}
      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleHardResetGame}
        title="¿Borrar esta partida?"
        description="Volverás al menú inicial. Guardaremos una copia de seguridad temporal por si quieres recuperarla."
        confirmLabel="Borrar partida"
        cancelLabel="Cancelar"
        tone="danger"
      />
    </div>
  );
}

function NavButton({ active, onClick, icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`min-h-[56px] flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl gap-1 transition active:scale-95 cursor-pointer ${
        active
          ? 'bg-[#1E2621] text-[#E5A93C] font-bold'
          : 'text-[#B5B1A4] hover:text-[#F5F1E6] font-medium'
      }`}
    >
      {icon}
      <span className="text-[11px] leading-none">{label}</span>
    </button>
  );
}
