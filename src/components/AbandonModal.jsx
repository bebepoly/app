import { useState } from 'react';
import { Flag, X, AlertTriangle } from 'lucide-react';

export default function AbandonModal({ gameState, onClose, onConfirmAbandon }) {
  const [selectedPlayerId, setSelectedPlayerId] = useState(
    gameState.players[gameState.currentPlayerIndex]?.id || gameState.players[0]?.id || ''
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-900 border-2 border-rose-500/50 p-5 space-y-4 shadow-2xl animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-400">
            <Flag className="w-5 h-5" />
            <h2 className="text-lg font-black text-white">🏳️ Un jugador abandona</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-rose-950/50 border border-rose-500/30 p-3 text-xs text-rose-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <p>
            Al confirmar qué jugador se retira de la mesa, la partida de{' '}
            <strong>Coma Etílico (Infinita)</strong> terminará inmediatamente y ganará el jugador
            activo con mayor puntuación patrimonial.
          </p>
        </div>

        <div className="space-y-2 max-h-[42dvh] overflow-y-auto pr-1">
          {gameState.players.map((player) => {
            const active = selectedPlayerId === player.id;
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => setSelectedPlayerId(player.id)}
                className={`w-full rounded-2xl p-3.5 border-2 flex items-center justify-between gap-3 transition active:scale-[0.98] cursor-pointer ${
                  active
                    ? 'bg-rose-500/20 border-rose-400 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: player.colorFicha }}
                  />
                  <span className="font-bold text-base truncate">{player.nombre}</span>
                </div>
                <span
                  className={`text-xs font-black px-2.5 py-1 rounded-lg ${
                    active ? 'bg-rose-500 text-white' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {active ? 'Se retira 🏳️' : 'Elegir'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            type="button"
            disabled={!selectedPlayerId}
            onClick={() => onConfirmAbandon(selectedPlayerId)}
            className="w-full py-4 px-5 rounded-2xl bg-rose-500 hover:bg-rose-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-black text-base transition active:scale-[0.98] cursor-pointer"
          >
            CONFIRMAR ABANDONO Y TERMINAR
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-sm transition cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
