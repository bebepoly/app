import { useState } from 'react';
import {
  Dices,
  ArrowRight,
  Lock,
  KeyRound,
  Beer,
  AlertTriangle,
  Repeat2,
  MapPin,
  Sparkles,
  Flag,
  Zap,
} from 'lucide-react';
import { BOARD_TILES, UPGRADE_NAMES } from '../data/boardData';
import { getPlayerById } from '../utils/gameEngine';

const DICE_NUMBERS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function DiceControlPanel({
  gameState,
  onSubmitRoll,
  onPayBail,
  onUseJailCard,
  onOpenTrade,
  onOpenAbandon,
}) {
  const [selectedRoll, setSelectedRoll] = useState(null);
  const [esDobles, setEsDobles] = useState(false);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const currentTile = BOARD_TILES[currentPlayer.posicion];
  const isOddSelected = selectedRoll !== null && selectedRoll % 2 !== 0;
  const canToggleDobles = selectedRoll !== null && selectedRoll % 2 === 0;

  const previewTargetPos =
    selectedRoll !== null
      ? currentPlayer.enCarcel
        ? esDobles || currentPlayer.turnosEnCarcel >= 2
          ? (10 + selectedRoll) % 40
          : 10
        : (currentPlayer.posicion + selectedRoll) % 40
      : null;

  const previewTile = previewTargetPos !== null ? BOARD_TILES[previewTargetPos] : null;
  const previewProp = previewTargetPos !== null ? gameState.propertyStates[previewTargetPos] : null;
  const previewOwner = previewProp?.ownerId ? getPlayerById(gameState, previewProp.ownerId) : null;
  const willPassGo =
    !currentPlayer.enCarcel &&
    selectedRoll !== null &&
    currentPlayer.posicion + selectedRoll > 40 &&
    !(esDobles && gameState.doblesConsecutivos === 2);
  const willTripleDoubleJail =
    !currentPlayer.enCarcel && esDobles && gameState.doblesConsecutivos === 2;

  const handleSelectNumber = (num) => {
    setSelectedRoll(num);
    if (num % 2 !== 0) {
      // Auto-uncheck and disable Dobles on odd numbers
      setEsDobles(false);
    }
  };

  const handleMove = () => {
    if (selectedRoll === null) return;
    onSubmitRoll(selectedRoll, canToggleDobles ? esDobles : false);
    setSelectedRoll(null);
    setEsDobles(false);
  };

  return (
    <div className="space-y-4">
      {/* Sudden Death Final Round Alert */}
      {gameState.endMode === 'muerte_subita' && gameState.suddenDeathTriggered && (
        <div className="rounded-2xl bg-rose-500/20 border-2 border-rose-400 px-4 py-3 flex items-center gap-3 animate-pop-in">
          <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="font-black text-rose-300 text-sm leading-tight uppercase tracking-wide">
              ⚡ ¡MUERTE SÚBITA! ÚLTIMA RONDA
            </p>
            <p className="text-xs text-rose-100/80">
              Se compró la última propiedad libre. Al terminar esta ronda saldrá el Podio Final.
            </p>
          </div>
        </div>
      )}

      {/* Doubles Repeat Notice */}
      {gameState.ultimoAvisoDobles && !currentPlayer.enCarcel && (
        <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-400 px-4 py-3 flex items-center gap-3 animate-pop-in">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-zinc-950 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="font-black text-amber-300 text-base leading-tight">
              ¡DOBLES! Vuelve a tirar
            </p>
            <p className="text-xs text-amber-100/80">
              Llevas {gameState.doblesConsecutivos} doble{gameState.doblesConsecutivos > 1 ? 's' : ''} seguido
              {gameState.doblesConsecutivos > 1 ? 's' : ''}.{' '}
              {gameState.doblesConsecutivos === 2
                ? '¡Si sacas otro vas directo al Calabozo!'
                : 'Al 3º seguido vas a la Cárcel.'}
            </p>
          </div>
        </div>
      )}

      {/* Current Position Banner */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-3 h-11 rounded-full shrink-0"
            style={{ backgroundColor: currentTile.color }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              Casilla #{currentTile.id} · Posición actual
            </div>
            <p className="font-extrabold text-zinc-100 truncate text-base">{currentTile.name}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenTrade}
          className="shrink-0 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-bold text-zinc-200 flex items-center gap-1.5 border border-zinc-700 transition cursor-pointer"
        >
          <Repeat2 className="w-4 h-4 text-amber-400" />
          Cambiar
        </button>
      </div>

      {/* Jail Pre-Roll Actions */}
      {currentPlayer.enCarcel && (
        <div className="rounded-2xl bg-rose-950/60 border-2 border-rose-500/50 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-rose-300 text-base">
                ⛓️ Estás en el Calabozo (Turno {currentPlayer.turnosEnCarcel + 1}/3)
              </h3>
              <p className="text-xs text-rose-200/80 mt-0.5">
                No cobras alquileres mientras estés dentro. Sal antes de tirar o intenta sacar DOBLES
                con los dados físicos.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentPlayer.cartasSalirCarcel > 0 && (
              <button
                type="button"
                onClick={onUseJailCard}
                className="py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                Usar Carta Gratis ({currentPlayer.cartasSalirCarcel})
              </button>
            )}
            <button
              type="button"
              onClick={onPayBail}
              className="py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Beer className="w-4 h-4" />
              Pagar fianza (🍺 3 tragos)
            </button>
          </div>
        </div>
      )}

      {/* Main Physical Dice Keypad */}
      <div className="rounded-3xl bg-zinc-900/95 border border-zinc-800 p-4 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dices className="w-5 h-5 text-amber-400" />
            <h2 className="font-black text-sm uppercase tracking-wider text-zinc-200">
              Tirada de Dados Físicos
            </h2>
          </div>
          <span className="text-xs font-bold text-zinc-400">
            {selectedRoll ? `Total: ${selectedRoll}` : 'Elige del 2 al 12'}
          </span>
        </div>

        {/* 2-12 Tactile Grid */}
        <div className="grid grid-cols-4 gap-2.5">
          {DICE_NUMBERS.map((num) => {
            const isSelected = selectedRoll === num;
            const isEven = num % 2 === 0;
            return (
              <button
                key={num}
                type="button"
                onClick={() => handleSelectNumber(num)}
                className={`relative h-14 sm:h-16 rounded-2xl font-black text-2xl transition active:scale-95 flex flex-col items-center justify-center border-2 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-zinc-950 border-amber-200 shadow-lg shadow-amber-500/25 scale-[1.02]'
                    : 'bg-zinc-950 text-zinc-100 border-zinc-800 hover:border-zinc-600'
                }`}
              >
                <span>{num}</span>
                {isEven && (
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider leading-none mt-0.5 ${
                      isSelected ? 'text-zinc-900/80' : 'text-zinc-500'
                    }`}
                  >
                    Par
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Large Doubles Toggle */}
        <label
          className={`w-full rounded-2xl p-4 border-2 flex items-center justify-between gap-3 transition select-none ${
            !canToggleDobles
              ? 'bg-zinc-950/50 border-zinc-800/70 opacity-50 cursor-not-allowed'
              : esDobles
                ? 'bg-amber-500/15 border-amber-400 cursor-pointer shadow-md shadow-amber-500/10'
                : 'bg-zinc-950 border-zinc-700 hover:border-zinc-500 cursor-pointer'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎲</span>
            <div>
              <p className="font-black text-base text-zinc-100 leading-tight">
                ¿Has sacado DOBLES?
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isOddSelected
                  ? 'Bloqueado: los números impares no pueden ser dobles.'
                  : selectedRoll === null
                    ? 'Selecciona primero un número par (2, 4, 6, 8, 10, 12).'
                    : willTripleDoubleJail
                      ? '⚠️ ¡ATENCIÓN! Es tu 3º doble seguido: vas a la Cárcel.'
                      : currentPlayer.enCarcel
                        ? 'Con dobles sales libre, avanzas y termina tu turno.'
                        : 'Repites tirada tras resolver la casilla.'}
              </p>
            </div>
          </div>

          <input
            type="checkbox"
            checked={esDobles}
            disabled={!canToggleDobles}
            onChange={(e) => setEsDobles(e.target.checked)}
            className="w-7 h-7 accent-amber-400 rounded-lg shrink-0 cursor-pointer disabled:cursor-not-allowed"
          />
        </label>

        {/* Destination Preview */}
        {selectedRoll !== null && previewTile && (
          <div
            className={`rounded-2xl px-3.5 py-2.5 border text-xs flex items-center justify-between gap-2 ${
              willTripleDoubleJail
                ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
            }`}
          >
            {willTripleDoubleJail ? (
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                3º doble seguido: cancela avance y directo al Calabozo (#10)
              </div>
            ) : (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-zinc-400 font-semibold">Destino:</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: previewTile.color }}
                  />
                  <span className="font-black text-zinc-100 truncate">
                    #{previewTile.id} {previewTile.name}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5 flex flex-wrap gap-x-2">
                  {willPassGo && (
                    <span className="text-emerald-400 font-bold">🏁 +Pasas por Salida (3 tragos)</span>
                  )}
                  {previewOwner && (
                    <span>
                      Dueño: <strong style={{ color: previewOwner.colorFicha }}>{previewOwner.nombre}</strong>
                      {previewTile.type === 'calle' && ` (${UPGRADE_NAMES[previewProp.level]})`}
                    </span>
                  )}
                  {previewProp && !previewProp.ownerId && (
                    <span className="text-amber-300">Libre · Compra: {previewTile.buyCost}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Primary Action Button */}
        <button
          type="button"
          disabled={selectedRoll === null}
          onClick={handleMove}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 disabled:from-zinc-800 disabled:via-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 text-zinc-950 font-black text-lg tracking-wide flex items-center justify-center gap-2.5 shadow-xl shadow-orange-500/20 disabled:shadow-none active:scale-[0.98] transition cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{currentPlayer.enCarcel ? 'INTENTAR SALIR' : 'MOVER FICHA'}</span>
          <ArrowRight className="w-6 h-6" />
        </button>

        {/* Infinite Mode: Accessible Player Abandon Button */}
        {gameState.endMode === 'infinita' && (
          <button
            type="button"
            onClick={onOpenAbandon}
            className="w-full py-3.5 px-4 rounded-2xl bg-rose-950/60 hover:bg-rose-900/60 border-2 border-rose-500/40 text-rose-200 font-black text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
          >
            <Flag className="w-4 h-4 text-rose-400" />
            🏳️ Un jugador abandona
          </button>
        )}
      </div>
    </div>
  );
}
