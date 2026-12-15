import { useState } from 'react';
import { Repeat2, X, Check } from 'lucide-react';
import { BOARD_TILES, UPGRADE_NAMES } from '../data/boardData';

export default function TradeModal({ gameState, onClose, onConfirmTrade }) {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const otherDefault = gameState.players.find((p) => p.id !== currentPlayer.id)?.id || '';

  const [playerAId, setPlayerAId] = useState(currentPlayer.id);
  const [playerBId, setPlayerBId] = useState(otherDefault);
  const [propsA, setPropsA] = useState([]);
  const [propsB, setPropsB] = useState([]);

  const playerA = gameState.players.find((p) => p.id === playerAId);
  const playerB = gameState.players.find((p) => p.id === playerBId);

  const toggleProp = (list, setList, id) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const canConfirm =
    playerA && playerB && playerA.id !== playerB.id && (propsA.length > 0 || propsB.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-700 p-5 space-y-4 shadow-2xl animate-pop-in my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat2 className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white">Intercambiar / Regalar</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-zinc-400">
          Selecciona propiedades de uno o ambos jugadores. Puedes hacer un intercambio mutuo o un
          regalo en un solo sentido.
        </p>

        {/* Player Selectors */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase text-zinc-400">Jugador A</label>
            <select
              value={playerAId}
              onChange={(e) => {
                setPlayerAId(e.target.value);
                setPropsA([]);
              }}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm font-bold text-zinc-100"
            >
              {gameState.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.propiedades.length})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase text-zinc-400">Jugador B</label>
            <select
              value={playerBId}
              onChange={(e) => {
                setPlayerBId(e.target.value);
                setPropsB([]);
              }}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm font-bold text-zinc-100"
            >
              {gameState.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.propiedades.length})
                </option>
              ))}
            </select>
          </div>
        </div>

        {playerAId === playerBId ? (
          <p className="text-xs text-rose-400 text-center py-4 font-bold">
            Elige dos jugadores distintos.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 max-h-[38dvh] overflow-y-auto pr-1">
            {/* Player A Properties */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-zinc-400 truncate">
                Da {playerA?.nombre}:
              </p>
              {playerA?.propiedades.length === 0 ? (
                <p className="text-xs text-zinc-600 italic">Sin locales</p>
              ) : (
                playerA?.propiedades.map((id) => {
                  const tile = BOARD_TILES[id];
                  const lvl = gameState.propertyStates[id]?.level || 0;
                  const active = propsA.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleProp(propsA, setPropsA, id)}
                      className={`w-full p-2 rounded-xl border text-left text-xs transition cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tile.color }} />
                        <span className="font-bold truncate">{tile.name}</span>
                      </div>
                      {tile.type === 'calle' && lvl > 0 && (
                        <span className="text-[10px] text-amber-300">{UPGRADE_NAMES[lvl]}</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Player B Properties */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-zinc-400 truncate">
                Da {playerB?.nombre}:
              </p>
              {playerB?.propiedades.length === 0 ? (
                <p className="text-xs text-zinc-600 italic">Sin locales</p>
              ) : (
                playerB?.propiedades.map((id) => {
                  const tile = BOARD_TILES[id];
                  const lvl = gameState.propertyStates[id]?.level || 0;
                  const active = propsB.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleProp(propsB, setPropsB, id)}
                      className={`w-full p-2 rounded-xl border text-left text-xs transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tile.color }} />
                        <span className="font-bold truncate">{tile.name}</span>
                      </div>
                      {tile.type === 'calle' && lvl > 0 && (
                        <span className="text-[10px] text-emerald-300">{UPGRADE_NAMES[lvl]}</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => {
            onConfirmTrade(playerAId, playerBId, propsA, propsB);
            onClose();
          }}
          className="w-full py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
        >
          <Check className="w-5 h-5" />
          CONFIRMAR INTERCAMBIO
        </button>
      </div>
    </div>
  );
}
