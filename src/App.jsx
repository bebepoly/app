import { useEffect, useState } from 'react';
import { Dices, Map, Trophy, Users, RotateCcw, Settings2, X, Flag } from 'lucide-react';
import { INTENSITY_MODES } from './data/boardData';
import {
  addManualDrinkStat,
  advanceModalOrTurn,
  clearGameState,
  createNewGame,
  executePropertyTrade,
  finishGameByAbandon,
  finishGameManually,
  getFreePropertiesCount,
  loadGameState,
  payBailBeforeRoll,
  resolveBuyProperty,
  resolveCardAction,
  resolveDistributeDrinks,
  resolvePayRent,
  resolveTax,
  resolveUpgradeProperty,
  saveGameState,
  submitPhysicalDiceRoll,
  useJailFreeCardBeforeRoll,
} from './utils/gameEngine';
import SetupScreen from './components/SetupScreen';
import DiceControlPanel from './components/DiceControlPanel';
import BoardView from './components/BoardView';
import RankingView from './components/RankingView';
import PlayersView from './components/PlayersView';
import ResolutionModal from './components/ResolutionModal';
import TradeModal from './components/TradeModal';
import AbandonModal from './components/AbandonModal';
import PodiumScreen from './components/PodiumScreen';

export default function App() {
  const [savedGame, setSavedGame] = useState(() => loadGameState());
  const [gameState, setGameState] = useState(null);
  const [activeTab, setActiveTab] = useState('play'); // 'play' | 'board' | 'ranking' | 'players'
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);

  // Auto-persist every turn or action into localStorage
  useEffect(() => {
    if (gameState && (gameState.phase === 'playing' || gameState.phase === 'finished')) {
      saveGameState(gameState);
      setSavedGame(gameState);
    }
  }, [gameState]);

  const handleStartGame = (playersConfig, modoIntensidad, endGameConfig) => {
    const fresh = createNewGame(playersConfig, modoIntensidad, endGameConfig);
    setGameState(fresh);
    setActiveTab('play');
  };

  const handleRematch = () => {
    if (!gameState) return;
    const playersConfig = gameState.players.map((p) => ({
      nombre: p.nombre,
      colorFicha: p.colorFicha,
    }));
    const fresh = createNewGame(playersConfig, gameState.modoIntensidad, {
      mode: gameState.endMode,
      maxRounds: gameState.maxRounds,
    });
    setGameState(fresh);
    setActiveTab('play');
  };

  const handleResumeGame = () => {
    if (savedGame) {
      setGameState(savedGame);
      setActiveTab('play');
    }
  };

  const handleClearSaved = () => {
    clearGameState();
    setSavedGame(null);
  };

  const handleResetToSetup = () => {
    setShowMenuModal(false);
    setGameState(null);
  };

  const handleHardResetGame = () => {
    clearGameState();
    setSavedGame(null);
    setShowMenuModal(false);
    setGameState(null);
  };

  if (!gameState) {
    return (
      <SetupScreen
        savedGame={savedGame}
        onResumeGame={handleResumeGame}
        onStartGame={handleStartGame}
        onClearSaved={handleClearSaved}
      />
    );
  }

  if (gameState.phase === 'finished') {
    return (
      <PodiumScreen
        gameState={gameState}
        onRematch={handleRematch}
        onBackToSetup={handleHardResetGame}
      />
    );
  }

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const intensityInfo = INTENSITY_MODES[gameState.modoIntensidad] || INTENSITY_MODES.normal;
  const freePropsCount = getFreePropertiesCount(gameState.propertyStates);

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Sticky Top HUD */}
      <header className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/90 px-3.5 py-2.5">
        <div className="max-w-lg mx-auto space-y-2">
          {/* Row 1: App Title, Pot, Intensity, Menu */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg">🍺</span>
              <span className="font-black text-sm tracking-tight bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">
                EL BEBEPOLY
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${intensityInfo.badgeClass}`}
              >
                {intensityInfo.emoji} {intensityInfo.label}
              </span>
              {gameState.endMode === 'rondas' && (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${
                    gameState.currentRound >= gameState.maxRounds
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                  }`}
                >
                  ⏱️ R{gameState.currentRound}/{gameState.maxRounds}
                </span>
              )}
              {gameState.endMode === 'muerte_subita' && (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${
                    gameState.suddenDeathTriggered || freePropsCount === 0
                      ? 'bg-rose-500/25 text-rose-200 border-rose-400'
                      : 'bg-zinc-900 text-amber-300 border-zinc-700'
                  }`}
                >
                  {gameState.suddenDeathTriggered || freePropsCount === 0
                    ? '⚡ ÚLT. RONDA'
                    : `⚡ Libres: ${freePropsCount}`}
                </span>
              )}
              {gameState.endMode === 'infinita' && (
                <span className="px-2 py-0.5 rounded-full border bg-zinc-900 text-zinc-300 border-zinc-700 text-[10px] font-black">
                  ♾️ R{gameState.currentRound}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-black"
                title="Bote acumulado en Parking Gratuito"
              >
                🅿️ {gameState.boteParking} 🍺
              </div>
              <button
                type="button"
                onClick={() => setShowMenuModal(true)}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                title="Opciones de partida"
              >
                <Settings2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Row 2: Active Player Turn Strip */}
          <div
            className="rounded-2xl bg-zinc-900 border-2 px-3 py-2 flex items-center justify-between gap-2 transition-colors"
            style={{ borderColor: `${currentPlayer.colorFicha}99` }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-zinc-950 text-xs shrink-0 shadow"
                style={{ backgroundColor: currentPlayer.colorFicha }}
              >
                {currentPlayer.nombre.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 leading-none">
                  Turno #{gameState.turnCount}
                </p>
                <p className="font-black text-base text-white truncate leading-tight mt-0.5">
                  {currentPlayer.nombre}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              {currentPlayer.enCarcel && (
                <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 text-[10px] font-black">
                  ⛓️ Cárcel
                </span>
              )}
              {currentPlayer.uberRondas > 0 && (
                <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-black">
                  🚕 Uber
                </span>
              )}
              {gameState.doblesConsecutivos > 0 && (
                <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-black">
                  🎲 ×{gameState.doblesConsecutivos}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] font-bold">
                🏠 {currentPlayer.propiedades.length}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3.5 py-4 pb-24">
        {activeTab === 'play' && (
          <div className="space-y-4">
            <DiceControlPanel
              gameState={gameState}
              onSubmitRoll={(val, isDoubles) =>
                setGameState((prev) => submitPhysicalDiceRoll(prev, val, isDoubles))
              }
              onPayBail={() => setGameState((prev) => payBailBeforeRoll(prev))}
              onUseJailCard={() => setGameState((prev) => useJailFreeCardBeforeRoll(prev))}
              onOpenTrade={() => setShowTradeModal(true)}
              onOpenAbandon={() => setShowAbandonModal(true)}
            />

            {/* Mini Recent Activity */}
            {gameState.logs.length > 0 && (
              <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800/80 p-3 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Últimos eventos
                </p>
                {gameState.logs.slice(0, 3).map((log) => (
                  <p key={log.id} className="text-xs text-zinc-300 leading-snug">
                    {log.text}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'board' && <BoardView gameState={gameState} />}

        {activeTab === 'ranking' && (
          <RankingView
            gameState={gameState}
            onAddManualDrink={(playerId, type) =>
              setGameState((prev) => addManualDrinkStat(prev, playerId, type))
            }
          />
        )}

        {activeTab === 'players' && (
          <PlayersView gameState={gameState} onOpenTrade={() => setShowTradeModal(true)} />
        )}
      </main>

      {/* Mobile-First Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-lg mx-auto grid grid-cols-4 px-2 py-1.5 gap-1">
          <NavButton
            active={activeTab === 'play'}
            onClick={() => setActiveTab('play')}
            icon={<Dices className="w-5 h-5" />}
            label="Jugar"
          />
          <NavButton
            active={activeTab === 'board'}
            onClick={() => setActiveTab('board')}
            icon={<Map className="w-5 h-5" />}
            label="Tablero"
          />
          <NavButton
            active={activeTab === 'ranking'}
            onClick={() => setActiveTab('ranking')}
            icon={<Trophy className="w-5 h-5" />}
            label="Ranking"
          />
          <NavButton
            active={activeTab === 'players'}
            onClick={() => setActiveTab('players')}
            icon={<Users className="w-5 h-5" />}
            label="Jugadores"
          />
        </div>
      </nav>

      {/* Active Tile / Card / Drink Distribution Resolution Modal */}
      <ResolutionModal
        gameState={gameState}
        onResolveBuy={(tileId, drink, accept) =>
          setGameState((prev) => resolveBuyProperty(prev, tileId, drink, accept))
        }
        onResolveUpgrade={(tileId, nextLevel, drink, accept) =>
          setGameState((prev) => resolveUpgradeProperty(prev, tileId, nextLevel, drink, accept))
        }
        onResolveRent={(tileId, ownerId, drink) =>
          setGameState((prev) => resolvePayRent(prev, tileId, ownerId, drink))
        }
        onResolveTax={(tileId, drink, potAdd) =>
          setGameState((prev) => resolveTax(prev, tileId, drink, potAdd))
        }
        onResolveDistribute={(modal, allocations) =>
          setGameState((prev) => resolveDistributeDrinks(prev, modal, allocations))
        }
        onResolveCard={(modal, payload) =>
          setGameState((prev) => resolveCardAction(prev, modal, payload))
        }
        onDismissInfo={() => setGameState((prev) => advanceModalOrTurn(prev))}
      />

      {/* Property Trade / Gift Modal */}
      {showTradeModal && (
        <TradeModal
          gameState={gameState}
          onClose={() => setShowTradeModal(false)}
          onConfirmTrade={(pA, pB, propsA, propsB) =>
            setGameState((prev) => executePropertyTrade(prev, pA, pB, propsA, propsB))
          }
        />
      )}

      {/* Abandon Modal (Coma Etílico Infinita) */}
      {showAbandonModal && (
        <AbandonModal
          gameState={gameState}
          onClose={() => setShowAbandonModal(false)}
          onConfirmAbandon={(playerId) => {
            setShowAbandonModal(false);
            setGameState((prev) => finishGameByAbandon(prev, playerId));
          }}
        />
      )}

      {/* Game Options Modal */}
      {showMenuModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowMenuModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-700 p-5 space-y-4 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg text-white">Opciones de Partida</h3>
              <button
                type="button"
                onClick={() => setShowMenuModal(false)}
                className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 text-xs text-zinc-400 space-y-1">
              <p>
                <strong className="text-zinc-200">Guardado automático activo:</strong> tu partida se
                guarda en este navegador tras cada acción.
              </p>
              <p>
                Leyenda: 🍺 Trago (1pt) · 🥤 Medio vaso (3pts) · 🥃 Chupito (4pts)
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowMenuModal(false);
                  setGameState((prev) => finishGameManually(prev));
                }}
                className="w-full py-3.5 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                Finalizar Partida (Ver Podio Final)
              </button>
              <button
                type="button"
                onClick={handleResetToSetup}
                className="w-full py-3.5 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-sm transition cursor-pointer"
              >
                Volver al inicio (conservar partida)
              </button>
              <button
                type="button"
                onClick={handleHardResetGame}
                className="w-full py-3.5 px-4 rounded-2xl bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 text-rose-300 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Terminar y borrar partida
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NavButton({ active, onClick, icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center py-2 rounded-2xl gap-1 transition active:scale-95 cursor-pointer ${
        active
          ? 'bg-amber-400/15 text-amber-300 font-black'
          : 'text-zinc-500 hover:text-zinc-300 font-semibold'
      }`}
    >
      {icon}
      <span className="text-[11px] leading-none">{label}</span>
    </button>
  );
}
