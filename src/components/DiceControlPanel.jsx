import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Dices,
  Flag,
  KeyRound,
  MapPin,
  Repeat2,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { BOARD_TILES, PLAYER_COLORS, UPGRADE_NAMES } from '../data/boardData';
import {
  formatDrink,
  formatTileDrink,
  getJailBailDrink,
  getJailFailDrink,
  getSalidaRewardTragos,
} from '../utils/drinkEngine';
import { calculateTileRent, getPlayerById } from '../utils/gameEngine';
import {
  DieFaceIcon,
  JailBarsIcon,
  SuddenDeathIcon,
  TragoIcon,
} from './icons/DrinkIcons';

const SUM_ROWS = [
  [2, 3, 4, 5],
  [6, 7, 8, 9],
  [10, 11, 12],
];
const DIE_FACES = [1, 2, 3, 4, 5, 6];
const RADAR_OFFSETS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function getPendingModalSummary(gameState, modal) {
  if (!modal) return null;
  const tileName = modal.tileId != null ? BOARD_TILES[modal.tileId]?.name : null;

  switch (modal.kind) {
    case 'buy':
      return tileName ? `Decidiendo compra de ${tileName}...` : 'Decidiendo compra...';
    case 'upgrade':
      return tileName ? `Decidiendo mejora en ${tileName}...` : 'Decidiendo mejora...';
    case 'rent':
      return tileName ? `Pagando alquiler en ${tileName}...` : 'Pagando alquiler...';
    case 'tax':
      return 'Pagando impuesto...';
    case 'distribute':
      return 'Repartiendo tragos...';
    case 'card': {
      if (modal.card?.id === 'C5' && modal.awaitingTargetPlayerId) {
        const targetName =
          getPlayerById(gameState, modal.awaitingTargetPlayerId)?.nombre || 'un jugador';
        return `Esperando respuesta de ${targetName} al reto de chupitos...`;
      }
      return 'Resolviendo carta...';
    }
    case 'info':
      return 'Leyendo aviso de casilla...';
    default:
      return 'Resolviendo jugada...';
  }
}

function getRadarTileStatus(tile, propState, playersById, currentPlayerId) {
  if (propState) {
    if (!propState.ownerId) {
      return { label: 'Libre', colorClass: 'text-[#2D8A56]', ownerColor: null };
    }
    const owner = playersById.get(propState.ownerId);
    const isMine = owner?.id === currentPlayerId;
    return {
      label: isMine ? 'Tuya' : 'Alquiler',
      colorClass: isMine ? 'text-[#2D8A56]' : 'text-[#F5F1E6]',
      ownerColor: owner?.colorFicha || '#939083',
    };
  }

  switch (tile.type) {
    case 'suerte':
      return { label: 'Suerte', colorClass: 'text-[#D97736]', ownerColor: null };
    case 'comunidad':
      return { label: 'Comunidad', colorClass: 'text-[#3E8EDE]', ownerColor: null };
    case 'carcel':
    case 'ir_carcel':
      return { label: 'Cárcel', colorClass: 'text-[#E05252]', ownerColor: null };
    case 'impuesto':
      return { label: 'Impuesto', colorClass: 'text-[#E05252]', ownerColor: null };
    case 'parking':
      return { label: 'Parking', colorClass: 'text-[#2D8A56]', ownerColor: null };
    case 'salida':
      return { label: 'Salida', colorClass: 'text-[#E5A93C]', ownerColor: null };
    default:
      return { label: 'Casilla', colorClass: 'text-[#939083]', ownerColor: null };
  }
}

export default function DiceControlPanel({
  gameState,
  haptics,
  isOnlineRoom = false,
  isMyTurn = true,
  myPlayerId = null,
  busy = false,
  onSubmitRoll,
  onRollDigitalDice,
  onPayBail,
  onUseJailCard,
  onOpenTrade,
  onOpenAbandon,
}) {
  const [inputMode, setInputMode] = useState('sum'); // 'sum' | 'dice'
  const [selectedRoll, setSelectedRoll] = useState(null);
  const [esDobles, setEsDobles] = useState(false);
  const [die1, setDie1] = useState(null);
  const [die2, setDie2] = useState(null);
  const [isRollingDigital, setIsRollingDigital] = useState(false);
  const [rollingFaces, setRollingFaces] = useState([1, 6]);

  const rollTimeoutRef = useRef(null);
  const rollIntervalRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    };
  }, []);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const currentTile = BOARD_TILES[currentPlayer.posicion];
  const drinkPreset = gameState.drinkPreset || 'clasico';
  const intensity = gameState.modoIntensidad || 'normal';
  const isModalLocked = (gameState.modalQueue?.length || 0) > 0;
  const activeModal = gameState.modalQueue?.[0] || null;

  const playersById = useMemo(() => {
    const map = new Map();
    for (const p of gameState.players) {
      map.set(p.id, p);
    }
    return map;
  }, [gameState.players]);

  const effectiveRoll =
    inputMode === 'dice'
      ? die1 !== null && die2 !== null
        ? die1 + die2
        : null
      : selectedRoll;

  const isForcedDoublesSum = inputMode === 'sum' && (selectedRoll === 2 || selectedRoll === 12);
  const isOddSelected = effectiveRoll !== null && effectiveRoll % 2 !== 0;
  const canToggleDobles =
    inputMode === 'sum' && selectedRoll !== null && selectedRoll % 2 === 0 && !isForcedDoublesSum;

  const effectiveDobles =
    inputMode === 'dice'
      ? die1 !== null && die2 !== null && die1 === die2
      : isForcedDoublesSum
        ? true
        : canToggleDobles
          ? esDobles
          : false;

  const previewTargetPos =
    effectiveRoll !== null
      ? currentPlayer.enCarcel
        ? effectiveDobles || currentPlayer.turnosEnCarcel >= 2
          ? (10 + effectiveRoll) % 40
          : 10
        : (currentPlayer.posicion + effectiveRoll) % 40
      : null;

  const previewTile = previewTargetPos !== null ? BOARD_TILES[previewTargetPos] : null;
  const previewProp =
    previewTargetPos !== null ? gameState.propertyStates[previewTargetPos] : null;
  const previewOwner = previewProp?.ownerId ? getPlayerById(gameState, previewProp.ownerId) : null;

  const willPassGo =
    !currentPlayer.enCarcel &&
    effectiveRoll !== null &&
    currentPlayer.posicion + effectiveRoll > 40 &&
    !(effectiveDobles && gameState.doblesConsecutivos === 2);

  const willTripleDoubleJail =
    !currentPlayer.enCarcel && effectiveDobles && gameState.doblesConsecutivos === 2;

  const previewRentText = useMemo(() => {
    if (!previewTile || !previewOwner || previewOwner.id === currentPlayer.id || previewOwner.enCarcel) {
      return null;
    }
    const { drink } = calculateTileRent(gameState, previewTile, effectiveRoll || 7, 1);
    return formatDrink(drink, drinkPreset, { withEmoji: false });
  }, [gameState, previewTile, previewOwner, currentPlayer.id, effectiveRoll, drinkPreset]);

  const bailCostText = useMemo(() => {
    return formatDrink(getJailBailDrink(intensity, drinkPreset), drinkPreset, {
      withEmoji: false,
    });
  }, [intensity, drinkPreset]);

  const jailFailText = useMemo(() => {
    return formatDrink(getJailFailDrink(intensity, drinkPreset), drinkPreset, {
      withEmoji: false,
    });
  }, [intensity, drinkPreset]);

  const passGoText = useMemo(() => {
    return formatDrink(
      {
        tragos: getSalidaRewardTragos(false, intensity, drinkPreset),
        mediosVasos: 0,
        chupitos: 0,
      },
      drinkPreset,
      { withEmoji: false }
    );
  }, [intensity, drinkPreset]);

  const handleModeChange = (mode) => {
    if (mode === inputMode) return;
    haptics?.tap();
    setInputMode(mode);
    setSelectedRoll(null);
    setEsDobles(false);
    setDie1(null);
    setDie2(null);
  };

  const handleSelectNumber = (num) => {
    haptics?.tap();
    const wasForced = selectedRoll === 2 || selectedRoll === 12;
    setSelectedRoll(num);
    if (num === 2 || num === 12) {
      setEsDobles(true);
    } else if (num % 2 !== 0) {
      setEsDobles(false);
    } else if (wasForced) {
      setEsDobles(false);
    }
  };

  const handleToggleDobles = () => {
    if (!canToggleDobles) return;
    haptics?.tap();
    setEsDobles((prev) => !prev);
  };

  const handleSelectDie = (which, value) => {
    haptics?.tap();
    if (which === 1) {
      setDie1(value);
    } else {
      setDie2(value);
    }
  };

  const handleMove = () => {
    if (effectiveRoll === null || isModalLocked || busy) return;
    haptics?.confirm();
    const diceValues =
      inputMode === 'dice' && die1 !== null && die2 !== null ? [die1, die2] : undefined;
    onSubmitRoll(effectiveRoll, effectiveDobles, diceValues);
    setSelectedRoll(null);
    setEsDobles(false);
    setDie1(null);
    setDie2(null);
  };

  const handleDigitalRollClick = () => {
    if (isModalLocked || busy || isRollingDigital || !onRollDigitalDice) return;
    haptics?.confirm();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onRollDigitalDice();
      return;
    }

    setIsRollingDigital(true);
    setRollingFaces([
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
    ]);

    if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);

    rollIntervalRef.current = setInterval(() => {
      setRollingFaces([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 70);

    rollTimeoutRef.current = setTimeout(() => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
      rollIntervalRef.current = null;
      rollTimeoutRef.current = null;
      setIsRollingDigital(false);
      onRollDigitalDice();
    }, 280);
  };

  const doublesHelpText = isOddSelected
    ? 'Los números impares no pueden ser dobles.'
    : selectedRoll === null
      ? 'Elige un número par (2, 4, 6, 8, 10 o 12).'
      : isForcedDoublesSum
        ? '2 y 12 siempre son dobles con dos dados.'
        : willTripleDoubleJail
          ? '3.er doble seguido: vas directo al Calabozo.'
          : currentPlayer.enCarcel
            ? 'Con dobles sales libre, avanzas y termina tu turno.'
            : 'Repites tirada tras resolver la casilla.';

  const lastRoll = gameState.lastDiceRoll || null;
  const lastRollPlayer = lastRoll?.playerId ? playersById.get(lastRoll.playerId) : null;
  const pendingSummary = getPendingModalSummary(gameState, activeModal);

  const radarTiles = useMemo(() => {
    return RADAR_OFFSETS.map((offset) => {
      const tileId = (currentPlayer.posicion + offset) % 40;
      const tile = BOARD_TILES[tileId];
      const propState = gameState.propertyStates?.[tileId] || null;
      return {
        offset,
        tile,
        status: getRadarTileStatus(tile, propState, playersById, currentPlayer.id),
      };
    });
  }, [currentPlayer.posicion, currentPlayer.id, gameState.propertyStates, playersById]);

  if (isOnlineRoom && !isMyTurn) {
    const hasDieValues =
      Number.isInteger(lastRoll?.d1) &&
      lastRoll.d1 >= 1 &&
      lastRoll.d1 <= 6 &&
      Number.isInteger(lastRoll?.d2) &&
      lastRoll.d2 >= 1 &&
      lastRoll.d2 <= 6;

    return (
      <div className="space-y-4">
        {gameState.endMode === 'muerte_subita' && gameState.suddenDeathTriggered && (
          <div className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/45 px-4 py-3 flex items-center gap-3 animate-pop-in">
            <div className="w-10 h-10 rounded-xl bg-[#E05252] text-[#F5F1E6] flex items-center justify-center shrink-0">
              <SuddenDeathIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-[#F5F1E6] text-sm leading-tight">
                Muerte Súbita: última ronda
              </p>
              <p className="text-xs text-[#B5B1A4] mt-0.5 leading-snug">
                No quedan propiedades libres. Al cerrar esta ronda saldrá el podio final.
              </p>
            </div>
          </div>
        )}

        <section
          aria-label={`Turno de ${currentPlayer.nombre}`}
          className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-4 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-extrabold text-sm shrink-0 border border-black/20"
                style={{
                  backgroundColor: currentPlayer.colorFicha,
                  color: getTokenTextColor(currentPlayer.colorFicha),
                }}
              >
                {currentPlayer.nombre.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#939083] leading-none">
                  Turno en directo
                </p>
                <h2 className="font-display font-extrabold text-lg text-[#F5F1E6] truncate mt-1">
                  Turno de {currentPlayer.nombre}
                </h2>
              </div>
            </div>

            {currentPlayer.enCarcel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E05252]/15 border border-[#E05252]/35 text-[#E05252] text-xs font-bold shrink-0 tabular-nums">
                <JailBarsIcon className="w-3.5 h-3.5" />
                Cárcel ({currentPlayer.turnosEnCarcel + 1}/3)
              </span>
            )}
          </div>

          {/* Current tile with Monopoly color band */}
          <div className="rounded-2xl overflow-hidden bg-[#0D110E] border border-[rgba(236,231,218,0.14)]">
            <div className="h-2 w-full" style={{ backgroundColor: currentTile.color }} />
            <div className="px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083] tabular-nums">
                  Casilla #{currentTile.id}
                </p>
                <p className="font-display font-bold text-base text-[#F5F1E6] truncate mt-0.5">
                  {currentTile.name}
                </p>
              </div>
              <MapPin className="w-4 h-4 text-[#E5A93C] shrink-0" aria-hidden="true" />
            </div>
          </div>

          {/* Pending modal status */}
          {pendingSummary ? (
            <div className="rounded-2xl bg-[#E5A93C]/12 border border-[#E5A93C]/40 px-3.5 py-3 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#E5A93C] shrink-0" aria-hidden="true" />
              <p className="text-xs font-bold text-[#F5F1E6] leading-snug">{pendingSummary}</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] px-3.5 py-3 flex items-center gap-2.5">
              <Dices className="w-4 h-4 text-[#B5B1A4] shrink-0" aria-hidden="true" />
              <p className="text-xs text-[#B5B1A4]">
                Esperando a que <strong className="text-[#F5F1E6]">{currentPlayer.nombre}</strong>{' '}
                realice su tirada...
              </p>
            </div>
          )}

          {/* Last dice roll */}
          {lastRoll && (
            <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
                  Última tirada
                </p>
                <p className="text-xs text-[#B5B1A4] truncate mt-0.5">
                  {lastRollPlayer ? lastRollPlayer.nombre : currentPlayer.nombre} sacó{' '}
                  <strong className="text-[#F5F1E6] tabular-nums">{lastRoll.total}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {lastRoll.esDobles && (
                  <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[#12100B] text-[10px] font-extrabold uppercase tracking-wide">
                    DOBLES
                  </span>
                )}
                {hasDieValues ? (
                  <div className="flex items-center gap-1">
                    <DieFaceIcon value={lastRoll.d1} className="w-7 h-7 text-[#E5A93C]" />
                    <DieFaceIcon value={lastRoll.d2} className="w-7 h-7 text-[#E5A93C]" />
                  </div>
                ) : (
                  <span className="min-w-[36px] h-9 px-2.5 rounded-xl bg-[#1E2621] border border-[rgba(236,231,218,0.14)] font-display font-extrabold text-base text-[#E5A93C] flex items-center justify-center tabular-nums">
                    {lastRoll.total}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Quick trade action while waiting */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              disabled={Boolean(gameState.pendingTrade) || busy}
              onClick={() => {
                haptics?.tap();
                onOpenTrade?.();
              }}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-45 disabled:cursor-not-allowed border border-[rgba(236,231,218,0.14)] text-xs font-bold text-[#F5F1E6] flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Repeat2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
              <span>
                {gameState.pendingTrade
                  ? 'Intercambio en curso'
                  : 'Proponer intercambio'}
              </span>
            </button>
          </div>
        </section>

        {gameState.logs?.length > 0 && (
          <section
            aria-label="Últimos eventos"
            className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] p-3.5 space-y-2"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#939083]">
              <ScrollText className="w-3.5 h-3.5 text-[#E5A93C]" aria-hidden="true" />
              <span>Últimos eventos</span>
            </div>
            <div className="space-y-1.5">
              {gameState.logs.slice(0, 4).map((log) => (
                <p key={log.id} className="text-xs text-[#B5B1A4] leading-snug">
                  {log.text}
                </p>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const displayDie1 = isRollingDigital
    ? rollingFaces[0]
    : Number.isInteger(lastRoll?.d1) && lastRoll.d1 >= 1 && lastRoll.d1 <= 6
      ? lastRoll.d1
      : 1;
  const displayDie2 = isRollingDigital
    ? rollingFaces[1]
    : Number.isInteger(lastRoll?.d2) && lastRoll.d2 >= 1 && lastRoll.d2 <= 6
      ? lastRoll.d2
      : 6;
  const showLastRollResult = !isRollingDigital && Boolean(lastRoll);

  return (
    <div className="space-y-4">
      {/* Sudden Death Final Round Alert */}
      {gameState.endMode === 'muerte_subita' && gameState.suddenDeathTriggered && (
        <div className="rounded-2xl bg-[#E05252]/12 border border-[#E05252]/45 px-4 py-3 flex items-center gap-3 animate-pop-in">
          <div className="w-10 h-10 rounded-xl bg-[#E05252] text-[#F5F1E6] flex items-center justify-center shrink-0">
            <SuddenDeathIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-[#F5F1E6] text-sm leading-tight">
              Muerte Súbita: última ronda
            </p>
            <p className="text-xs text-[#B5B1A4] mt-0.5 leading-snug">
              No quedan propiedades libres. Al cerrar esta ronda saldrá el podio final.
            </p>
          </div>
        </div>
      )}

      {/* Doubles Repeat Notice */}
      {gameState.ultimoAvisoDobles && !currentPlayer.enCarcel && (
        <div className="rounded-2xl bg-[#E5A93C]/12 border border-[#E5A93C]/45 px-4 py-3 flex items-center gap-3 animate-pop-in">
          <div className="w-10 h-10 rounded-xl bg-[#E5A93C] text-[#12100B] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-[#E5A93C] text-base leading-tight">
              Dobles: vuelves a tirar
            </p>
            <p className="text-xs text-[#F5F1E6]/85 mt-0.5 leading-snug">
              Llevas {gameState.doblesConsecutivos} doble
              {gameState.doblesConsecutivos > 1 ? 's' : ''} seguido
              {gameState.doblesConsecutivos > 1 ? 's' : ''}.{' '}
              {gameState.doblesConsecutivos === 2
                ? 'Si sacas otro vas directo al Calabozo.'
                : 'Al 3.er doble seguido vas a la Cárcel.'}
            </p>
          </div>
        </div>
      )}

      {/* Current Position Banner */}
      <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl bg-[#1E2621] border border-[rgba(236,231,218,0.14)] flex flex-col items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span
              className="w-4 h-1.5 rounded-full mb-1"
              style={{ backgroundColor: currentTile.color }}
            />
            <MapPin className="w-4 h-4 text-[#F5F1E6]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#939083] tabular-nums leading-none">
              Casilla #{currentTile.id} · Posición actual
            </p>
            <p className="font-display font-bold text-[#F5F1E6] truncate text-base mt-1">
              {currentTile.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={Boolean(isOnlineRoom && gameState.pendingTrade) || busy}
          onClick={() => {
            haptics?.tap();
            onOpenTrade();
          }}
          className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 text-xs font-bold text-[#F5F1E6] flex items-center gap-1.5 border border-[rgba(236,231,218,0.14)] transition cursor-pointer"
        >
          <Repeat2 className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
          Cambiar
        </button>
      </div>

      {/* Jail Pre-Roll Actions */}
      {currentPlayer.enCarcel && (
        <div className="rounded-2xl bg-[#151B17] border border-[#E05252]/45 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E05252]/15 border border-[#E05252]/30 text-[#E05252] flex items-center justify-center shrink-0">
              <JailBarsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[#F5F1E6] text-base leading-tight tabular-nums">
                En el Calabozo (Turno {currentPlayer.turnosEnCarcel + 1}/3)
              </h3>
              <p className="text-xs text-[#B5B1A4] mt-1 leading-relaxed">
                No cobras alquileres mientras estés dentro. Sal antes de tirar o intenta sacar
                dobles (al 3.er intento fallido sales bebiendo {jailFailText}).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentPlayer.cartasSalirCarcel > 0 && (
              <button
                type="button"
                disabled={isModalLocked || busy}
                onClick={() => {
                  haptics?.confirm();
                  onUseJailCard();
                }}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#2D8A56] hover:bg-[#349b62] disabled:opacity-50 active:scale-95 text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                Usar carta gratis ({currentPlayer.cartasSalirCarcel})
              </button>
            )}
            <button
              type="button"
              disabled={isModalLocked || busy}
              onClick={() => {
                haptics?.penalty();
                onPayBail();
              }}
              className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:opacity-50 active:scale-95 text-[#12100B] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <TragoIcon className="w-4 h-4" />
              Pagar fianza ({bailCostText})
            </button>
          </div>
        </div>
      )}

      {gameState.diceMode === 'digital' ? (
        <section
          aria-label="Dados 100 % digitales"
          className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-4 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Dices className="w-5 h-5 text-[#E5A93C] shrink-0" aria-hidden="true" />
              <h2 className="font-display font-bold text-base text-[#F5F1E6]">
                Dados digitales
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#0D110E] border border-[rgba(236,231,218,0.12)] text-[11px] font-bold text-[#B5B1A4]">
              100 % Digital
            </span>
          </div>

          {/* 2 Large Digital Dice Faces */}
          <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-4 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-4">
              <div
                className={`w-20 h-20 rounded-2xl bg-[#151B17] border-2 flex items-center justify-center transition-transform duration-150 ${
                  isRollingDigital
                    ? 'scale-95 border-[#E5A93C]'
                    : 'scale-100 border-[rgba(236,231,218,0.18)]'
                }`}
              >
                <DieFaceIcon
                  value={displayDie1}
                  className="w-12 h-12 text-[#E5A93C]"
                />
              </div>
              <div
                className={`w-20 h-20 rounded-2xl bg-[#151B17] border-2 flex items-center justify-center transition-transform duration-150 ${
                  isRollingDigital
                    ? 'scale-95 border-[#E5A93C]'
                    : 'scale-100 border-[rgba(236,231,218,0.18)]'
                }`}
              >
                <DieFaceIcon
                  value={displayDie2}
                  className="w-12 h-12 text-[#E5A93C]"
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 min-h-[24px]">
              {isRollingDigital ? (
                <span className="text-xs font-bold text-[#E5A93C]">Tirando dados...</span>
              ) : showLastRollResult ? (
                <>
                  <span className="text-xs font-semibold text-[#B5B1A4] tabular-nums">
                    Última tirada:{' '}
                    <strong className="text-[#F5F1E6]">{lastRoll.total}</strong>
                    {lastRollPlayer ? ` (${lastRollPlayer.nombre})` : ''}
                  </span>
                  {lastRoll.esDobles && (
                    <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[#12100B] text-[10px] font-extrabold uppercase tracking-wide">
                      DOBLES
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs text-[#939083]">
                  Pulsa para lanzar los dos dados virtuales
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={busy || isModalLocked || isRollingDigital}
            onClick={handleDigitalRollClick}
            className="w-full min-h-[56px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 active:scale-[0.99] transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Dices className="w-5 h-5" aria-hidden="true" />
            <span>
              {isRollingDigital
                ? 'Tirando...'
                : currentPlayer.enCarcel
                  ? 'Tirar dados para salir'
                  : 'Tirar dados'}
            </span>
          </button>

          {/* Upcoming Tiles Radar (+2 to +12) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
                Próximas casillas (2–12)
              </p>
              <span className="text-[11px] font-semibold text-[#939083] tabular-nums">
                Desde #{currentPlayer.posicion}
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {radarTiles.map(({ offset, tile, status }) => (
                <div
                  key={`${tile.id}-${offset}`}
                  className="w-[104px] shrink-0 rounded-xl overflow-hidden bg-[#0D110E] border border-[rgba(236,231,218,0.12)] flex flex-col"
                >
                  <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: tile.color }} />
                  <div className="p-2 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-extrabold text-[#E5A93C] tabular-nums leading-none">
                        +{offset}
                      </span>
                      <p className="text-xs font-bold text-[#F5F1E6] leading-tight line-clamp-2 mt-0.5">
                        {tile.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 pt-0.5">
                      {status.ownerColor && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: status.ownerColor }}
                          aria-hidden="true"
                        />
                      )}
                      <span className={`text-[10px] font-bold truncate ${status.colorClass}`}>
                        {status.label}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {gameState.endMode === 'infinita' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                haptics?.tap();
                onOpenAbandon();
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-50 border border-[#E05252]/40 text-[#E05252] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              {isOnlineRoom ? 'Abandonar partida' : 'Un jugador abandona la mesa'}
            </button>
          )}
        </section>
      ) : (
        /* Main Physical Dice Keypad */
        <section className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Dices className="w-5 h-5 text-[#E5A93C] shrink-0" aria-hidden="true" />
            <h2 className="font-display font-bold text-base text-[#F5F1E6] whitespace-nowrap">
              Tirada de dados
            </h2>
          </div>

          {/* Input Mode Switcher */}
          <div
            className="inline-flex rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] p-1 gap-1 shrink-0"
            role="group"
            aria-label="Modo de entrada de dados"
          >
            <button
              type="button"
              aria-pressed={inputMode === 'sum'}
              onClick={() => handleModeChange('sum')}
              className={`min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                inputMode === 'sum'
                  ? 'bg-[#E5A93C] text-[#12100B]'
                  : 'text-[#B5B1A4] hover:text-[#F5F1E6]'
              }`}
            >
              Suma
            </button>
            <button
              type="button"
              aria-pressed={inputMode === 'dice'}
              onClick={() => handleModeChange('dice')}
              className={`min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                inputMode === 'dice'
                  ? 'bg-[#E5A93C] text-[#12100B]'
                  : 'text-[#B5B1A4] hover:text-[#F5F1E6]'
              }`}
            >
              2 Dados
            </button>
          </div>
        </div>

        {inputMode === 'sum' ? (
          <>
            {/* Balanced 3-Row 2-12 Keypad */}
            <div className="space-y-2">
              {SUM_ROWS.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className={`grid gap-2 ${row.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}
                >
                  {row.map((num) => {
                    const isSelected = selectedRoll === num;
                    const isEven = num % 2 === 0;
                    const alwaysDouble = num === 2 || num === 12;
                    return (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectNumber(num)}
                        className={`min-h-[52px] sm:min-h-[56px] rounded-2xl font-display font-extrabold text-xl tabular-nums transition active:scale-95 flex flex-col items-center justify-center border cursor-pointer ${
                          isSelected
                            ? 'bg-[#E5A93C] text-[#12100B] border-[#E5A93C]'
                            : 'bg-[#1E2621] text-[#F5F1E6] border-[rgba(236,231,218,0.12)] hover:bg-[#27312B]'
                        }`}
                      >
                        <span className="leading-none">{num}</span>
                        {isEven && (
                          <span
                            className={`text-[10px] font-semibold leading-none mt-1 ${
                              isSelected ? 'text-[#12100B]/80' : 'text-[#939083]'
                            }`}
                          >
                            {alwaysDouble ? 'Dobles' : 'Par'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Doubles Switch with fixed-height helper */}
            <button
              type="button"
              role="switch"
              aria-checked={effectiveDobles}
              disabled={!canToggleDobles}
              onClick={handleToggleDobles}
              className={`w-full min-h-[64px] rounded-2xl px-4 py-3 border flex items-center justify-between gap-3 text-left transition select-none ${
                !canToggleDobles && !isForcedDoublesSum
                  ? 'bg-[#1E2621]/45 border-[rgba(236,231,218,0.08)] opacity-60 cursor-not-allowed'
                  : effectiveDobles
                    ? 'bg-[#1E2621] border-[#E5A93C] cursor-pointer'
                    : 'bg-[#1E2621] border-[rgba(236,231,218,0.14)] hover:bg-[#27312B] cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <DieFaceIcon
                  value={effectiveDobles ? 6 : 3}
                  className={`w-7 h-7 shrink-0 ${
                    effectiveDobles ? 'text-[#E5A93C]' : 'text-[#B5B1A4]'
                  }`}
                />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#F5F1E6] leading-tight">
                    ¿Has sacado dobles?
                  </p>
                  <p className="text-xs text-[#B5B1A4] mt-0.5 min-h-[2.25rem] leading-snug flex items-center">
                    {doublesHelpText}
                  </p>
                </div>
              </div>

              <span
                aria-hidden="true"
                className={`w-12 h-7 rounded-full p-1 transition flex items-center shrink-0 ${
                  effectiveDobles ? 'bg-[#E5A93C] justify-end' : 'bg-[#0D110E] justify-start'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full transition ${
                    effectiveDobles ? 'bg-[#12100B]' : 'bg-[#939083]'
                  }`}
                />
              </span>
            </button>
          </>
        ) : (
          /* 2 Individual Dice Mode */
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#B5B1A4]">
                <span>Primer dado</span>
                <span className="tabular-nums text-[#F5F1E6]">
                  {die1 !== null ? `Valor: ${die1}` : 'Sin elegir'}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {DIE_FACES.map((face) => {
                  const active = die1 === face;
                  return (
                    <button
                      key={`d1-${face}`}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Primer dado: ${face}`}
                      onClick={() => handleSelectDie(1, face)}
                      className={`min-h-[48px] min-w-[44px] rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-[#E5A93C] text-[#12100B] border-[#E5A93C]'
                          : 'bg-[#1E2621] text-[#F5F1E6] border-[rgba(236,231,218,0.12)] hover:bg-[#27312B]'
                      }`}
                    >
                      <DieFaceIcon value={face} className="w-6 h-6" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#B5B1A4]">
                <span>Segundo dado</span>
                <span className="tabular-nums text-[#F5F1E6]">
                  {die2 !== null ? `Valor: ${die2}` : 'Sin elegir'}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {DIE_FACES.map((face) => {
                  const active = die2 === face;
                  return (
                    <button
                      key={`d2-${face}`}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Segundo dado: ${face}`}
                      onClick={() => handleSelectDie(2, face)}
                      className={`min-h-[48px] min-w-[44px] rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-[#E5A93C] text-[#12100B] border-[#E5A93C]'
                          : 'bg-[#1E2621] text-[#F5F1E6] border-[rgba(236,231,218,0.12)] hover:bg-[#27312B]'
                      }`}
                    >
                      <DieFaceIcon value={face} className="w-6 h-6" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] px-3.5 py-2.5 min-h-[44px] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#B5B1A4]">
                {effectiveRoll !== null ? 'Resultado de la tirada' : 'Elige ambos dados'}
              </span>
              <div className="flex items-center gap-2">
                {effectiveDobles && (
                  <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[#12100B] text-xs font-extrabold tracking-wide">
                    DOBLES
                  </span>
                )}
                <span className="font-display font-extrabold text-base text-[#F5F1E6] tabular-nums">
                  {effectiveRoll !== null ? effectiveRoll : '—'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Destination Preview Card */}
        {effectiveRoll !== null && previewTile && (
          <div
            className={`rounded-2xl overflow-hidden border ${
              willTripleDoubleJail
                ? 'bg-[#E05252]/12 border-[#E05252]/45'
                : 'bg-[#0D110E] border-[rgba(236,231,218,0.14)]'
            }`}
          >
            {!willTripleDoubleJail && (
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: previewTile.color }}
                aria-hidden="true"
              />
            )}
            <div className="px-3.5 py-2.5 text-xs space-y-1">
              {willTripleDoubleJail ? (
                <div className="flex items-center gap-2 font-bold text-[#F5F1E6]">
                  <AlertTriangle className="w-4 h-4 text-[#E05252] shrink-0" aria-hidden="true" />
                  <span>
                    3.er doble seguido: cancela el avance y vas directo al Calabozo (#10).
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#939083] font-semibold">Destino</span>
                    <span className="font-bold text-[#F5F1E6] truncate tabular-nums">
                      #{previewTile.id} {previewTile.name}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5B1A4]">
                    {willPassGo && (
                      <span className="text-[#2D8A56] font-bold">
                        Pasas por Salida (+{passGoText} a repartir)
                      </span>
                    )}

                    {previewOwner && previewOwner.id !== currentPlayer.id && (
                      <span>
                        Dueño:{' '}
                        <strong style={{ color: previewOwner.colorFicha }}>
                          {previewOwner.nombre}
                        </strong>
                        {previewTile.type === 'calle' && ` (${UPGRADE_NAMES[previewProp.level]})`}
                        {previewOwner.enCarcel
                          ? ' · En el Calabozo (sin alquiler)'
                          : previewRentText
                            ? ` · Alquiler: ${previewRentText}`
                            : ''}
                      </span>
                    )}

                    {previewOwner && previewOwner.id === currentPlayer.id && (
                      <span className="text-[#2D8A56] font-semibold">
                        Tu propiedad
                        {previewTile.type === 'calle' && previewProp.level < 2
                          ? ` · Mejora: ${formatTileDrink(previewTile.upgradeCost, intensity, drinkPreset, { context: 'upgrade', withEmoji: false })}`
                          : ''}
                      </span>
                    )}

                    {previewProp && !previewProp.ownerId && (
                      <span className="text-[#E5A93C] font-semibold">
                        Libre · Compra:{' '}
                        {formatTileDrink(previewTile.buyCost, intensity, drinkPreset, {
                          context: 'buy',
                          withEmoji: false,
                        })}
                      </span>
                    )}

                    {previewTile.type === 'impuesto' && (
                      <span className="text-[#E05252] font-semibold">
                        Impuesto:{' '}
                        {formatTileDrink(previewTile.drinkPenalty, intensity, drinkPreset, {
                          context: 'tax',
                          withEmoji: false,
                        })}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Primary Action Button */}
        <button
          type="button"
          disabled={effectiveRoll === null || isModalLocked || busy}
          onClick={handleMove}
          className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#12100B] font-display font-extrabold text-lg tracking-tight flex items-center justify-center gap-2.5 active:scale-[0.99] transition cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{currentPlayer.enCarcel ? 'Intentar salir' : 'Mover ficha'}</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Infinite Mode: Player Abandon Button */}
        {gameState.endMode === 'infinita' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              haptics?.tap();
              onOpenAbandon();
            }}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-50 border border-[#E05252]/40 text-[#E05252] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
          >
            <Flag className="w-4 h-4" aria-hidden="true" />
            {isOnlineRoom ? 'Abandonar partida' : 'Un jugador abandona la mesa'}
          </button>
        )}
      </section>
      )}
    </div>
  );
}
