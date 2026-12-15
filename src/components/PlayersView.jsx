import { Repeat2, Lock, KeyRound, MapPin, Building2 } from 'lucide-react';
import { BOARD_TILES, UPGRADE_NAMES } from '../data/boardData';
import { hasMonopoly } from '../utils/gameEngine';

export default function PlayersView({ gameState, onOpenTrade }) {
  const currentPlayerId = gameState.players[gameState.currentPlayerIndex]?.id;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-white">Jugadores y Locales</h2>
          <p className="text-xs text-zinc-400">
            Revisa propiedades, mejoras y negocia intercambios.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTrade}
          className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-zinc-950 font-black text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <Repeat2 className="w-4 h-4" />
          Intercambiar
        </button>
      </div>

      <div className="space-y-3">
        {gameState.players.map((player) => {
          const isTurn = player.id === currentPlayerId;
          const tile = BOARD_TILES[player.posicion];

          return (
            <div
              key={player.id}
              className={`rounded-2xl p-4 border space-y-3 ${
                isTurn
                  ? 'bg-zinc-900 border-amber-400/70 shadow-lg shadow-amber-500/10'
                  : 'bg-zinc-900/80 border-zinc-800'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-zinc-950 text-base shrink-0 shadow"
                    style={{ backgroundColor: player.colorFicha }}
                  >
                    {player.nombre.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-base text-white truncate">
                        {player.nombre}
                      </span>
                      {isTurn && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-black uppercase">
                          Turno
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-zinc-400 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="truncate">
                        #{tile.id} {tile.name}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Badges */}
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {player.enCarcel && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-black">
                      <Lock className="w-3 h-3" /> Cárcel ({player.turnosEnCarcel}/3)
                    </span>
                  )}
                  {player.cartasSalirCarcel > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black">
                      <KeyRound className="w-3 h-3" /> Salir Cárcel ×{player.cartasSalirCarcel}
                    </span>
                  )}
                  {player.uberRondas > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-black">
                      🚕 Modo Uber
                    </span>
                  )}
                  {player.saltarTurno && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black">
                      🪪 Sin DNI (pierde turno)
                    </span>
                  )}
                </div>
              </div>

              {/* Owned Properties */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  <Building2 className="w-3.5 h-3.5" />
                  Propiedades ({player.propiedades.length})
                </div>

                {player.propiedades.length === 0 ? (
                  <p className="text-xs text-zinc-600 italic">Todavía no tiene locales.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {player.propiedades.map((propId) => {
                      const propTile = BOARD_TILES[propId];
                      const propState = gameState.propertyStates[propId];
                      const isMono = hasMonopoly(gameState.propertyStates, player.id, propTile.group);

                      return (
                        <div
                          key={propId}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: propTile.color }}
                          />
                          <span className="font-bold text-zinc-200">{propTile.name}</span>
                          {propTile.type === 'calle' && propState.level > 0 && (
                            <span className="text-[10px] font-black text-amber-300">
                              {propState.level === 1 ? '🏠' : '🪩'} {UPGRADE_NAMES[propState.level]}
                            </span>
                          )}
                          {isMono && propState.level === 0 && (
                            <span className="text-[10px] font-black text-emerald-400">x2</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
