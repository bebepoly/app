import { Trophy, ScrollText, Plus } from 'lucide-react';
import { DRINK_WEIGHTS } from '../utils/drinkEngine';
import { getPlayerDrunkScore } from '../utils/gameEngine';

const MEDALS = ['👑', '🥈', '🥉'];

function getDrunkTitle(points) {
  if (points === 0) return 'Sobrio total';
  if (points < 8) return 'Calentando motores';
  if (points < 18) return 'Puntillo fino';
  if (points < 32) return 'Alma de la fiesta';
  if (points < 50) return 'Nivel leyenda';
  return 'Coma etílico VIP';
}

export default function RankingView({ gameState, onAddManualDrink }) {
  const sortedPlayers = [...gameState.players].sort(
    (a, b) => getPlayerDrunkScore(b) - getPlayerDrunkScore(a)
  );
  const maxScore = Math.max(1, ...sortedPlayers.map((p) => getPlayerDrunkScore(p)));

  return (
    <div className="space-y-5">
      {/* Ranking Header */}
      <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-zinc-900 border border-amber-500/30 p-4">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-amber-400" />
          <div>
            <h2 className="text-lg font-black text-white">Ranking de Borrachera</h2>
            <p className="text-[11px] text-zinc-400">
              Puntuación: 🍺 {DRINK_WEIGHTS.tragos} pt · 🥤 {DRINK_WEIGHTS.mediosVasos} pts · 🥃{' '}
              {DRINK_WEIGHTS.chupitos} pts
            </p>
          </div>
        </div>
      </div>

      {/* Leaderboard Cards */}
      <div className="space-y-3">
        {sortedPlayers.map((player, index) => {
          const score = getPlayerDrunkScore(player);
          const barWidth = score > 0 ? Math.max(6, Math.round((score / maxScore) * 100)) : 0;
          const stats = player.estadisticas;

          return (
            <div
              key={player.id}
              className={`rounded-2xl p-4 border space-y-3 ${
                index === 0 && score > 0
                  ? 'bg-zinc-900 border-amber-400/60 shadow-lg shadow-amber-500/10'
                  : 'bg-zinc-900/90 border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center font-black text-lg shrink-0">
                    {MEDALS[index] || `#${index + 1}`}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: player.colorFicha }}
                      />
                      <span className="font-black text-base text-zinc-100 truncate">
                        {player.nombre}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-amber-300/90">
                      {getDrunkTitle(score)}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-2xl font-black text-white leading-none">{score}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    puntos
                  </p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: player.colorFicha,
                  }}
                />
              </div>

              {/* Stats Breakdown */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <StatPill emoji="🍺" value={stats.tragos} label="Tragos" />
                <StatPill emoji="🥤" value={stats.mediosVasos} label="Medios" />
                <StatPill emoji="🥃" value={stats.chupitos} label="Chupitos" />
                <StatPill emoji="🎯" value={stats.tragosRepartidos} label="Repart." />
              </div>

              {/* Quick manual drink adjustment */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
                <span className="text-[11px] font-semibold text-zinc-500">Sumar extra:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAddManualDrink(player.id, 'trago')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-bold text-zinc-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 🍺
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddManualDrink(player.id, 'medio_vaso')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-bold text-zinc-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 🥤
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddManualDrink(player.id, 'chupito')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-bold text-zinc-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 🥃
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Event History Log */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
          <ScrollText className="w-4 h-4 text-amber-400" />
          Historial reciente
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {gameState.logs.map((log) => (
            <div
              key={log.id}
              className="text-xs text-zinc-300 bg-zinc-950/70 border border-zinc-800/80 rounded-xl px-3 py-2 flex items-start gap-2"
            >
              <span className="text-[10px] font-black text-zinc-500 shrink-0 mt-0.5">
                T{log.turn}
              </span>
              <span className="leading-relaxed">{log.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatPill({ emoji, value, label }) {
  return (
    <div className="rounded-xl bg-zinc-950 border border-zinc-800/80 py-1.5 px-1">
      <div className="text-sm font-black text-zinc-100">
        {emoji} {value}
      </div>
      <div className="text-[10px] font-semibold text-zinc-500">{label}</div>
    </div>
  );
}
