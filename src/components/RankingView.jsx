import { useMemo } from 'react';
import { Minus, Plus, ScrollText, Send, Trophy } from 'lucide-react';
import { DRINK_PRESETS, PLAYER_COLORS } from '../data/boardData';
import { DRINK_WEIGHTS } from '../utils/drinkEngine';
import { getPlayerDrunkScore } from '../utils/gameEngine';
import { ChupitoIcon, DrinkIconByType, MedioVasoIcon, TragoIcon } from './icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function getDrunkTitle(points) {
  if (points === 0) return 'Sobrio total';
  if (points < 8) return 'Calentando motores';
  if (points < 18) return 'Puntillo fino';
  if (points < 32) return 'Alma de la fiesta';
  if (points < 50) return 'Nivel leyenda';
  return 'Coma etílico VIP';
}

export default function RankingView({
  gameState,
  haptics,
  isOnlineRoom = false,
  myPlayerId = null,
  onAddManualDrink,
  onAdjustDrink,
}) {
  const drinkPreset = gameState.drinkPreset || 'clasico';
  const presetInfo = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;

  const { sortedPlayers, maxScore } = useMemo(() => {
    const sorted = [...gameState.players].sort(
      (a, b) => getPlayerDrunkScore(b) - getPlayerDrunkScore(a)
    );
    const max = Math.max(1, ...sorted.map((p) => getPlayerDrunkScore(p)));
    return { sortedPlayers: sorted, maxScore: max };
  }, [gameState.players]);

  const handleAdjust = (playerId, drinkType, delta) => {
    haptics?.tap();
    if (onAdjustDrink) {
      onAdjustDrink(playerId, drinkType, delta);
    } else if (delta > 0 && onAddManualDrink) {
      onAddManualDrink(playerId, drinkType);
    }
  };

  const manualControls = [
    {
      type: 'trago',
      statKey: 'tragos',
      label: presetInfo.units.tragos.plural,
      iconClass: 'text-[#E5A93C]',
    },
    {
      type: 'medio_vaso',
      statKey: 'mediosVasos',
      label: presetInfo.units.mediosVasos.plural,
      iconClass: 'text-[#3E8EDE]',
    },
    {
      type: 'chupito',
      statKey: 'chupitos',
      label: presetInfo.units.chupitos.plural,
      iconClass: 'text-[#E05252]',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Ranking Header */}
      <section className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] p-4 space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-[#E5A93C] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#F5F1E6]">
              Ranking de Borrachera
            </h2>
            <p className="text-xs text-[#B5B1A4]">
              Recuento acumulado durante la partida ({presetInfo.label}).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5B1A4] pt-1 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <TragoIcon className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>
              {presetInfo.units.tragos.singular}: {DRINK_WEIGHTS.tragos} pt
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MedioVasoIcon className="w-3.5 h-3.5 text-[#3E8EDE]" />
            <span>
              {presetInfo.units.mediosVasos.singular}: {DRINK_WEIGHTS.mediosVasos} pts
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <ChupitoIcon className="w-3.5 h-3.5 text-[#E05252]" />
            <span>
              {presetInfo.units.chupitos.singular}: {DRINK_WEIGHTS.chupitos} pts
            </span>
          </span>
        </div>
      </section>

      {/* Leaderboard Cards */}
      <div className="space-y-3">
        {sortedPlayers.map((player, index) => {
          const score = getPlayerDrunkScore(player);
          const barWidth = score > 0 ? Math.max(6, Math.round((score / maxScore) * 100)) : 0;
          const stats = player.estadisticas || {};
          const isLeader = index === 0 && score > 0;
          const isMe = isOnlineRoom && player.id === myPlayerId;
          const canAdjustPlayer = !isOnlineRoom || isMe;

          return (
            <section
              key={player.id}
              aria-label={`Posición ${index + 1}: ${player.nombre}`}
              className={`rounded-2xl p-4 border space-y-3 bg-[#151B17] ${
                isLeader ? 'border-[#E5A93C]/70' : 'border-[rgba(236,231,218,0.10)]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center font-display font-extrabold text-sm shrink-0 tabular-nums ${
                      isLeader
                        ? 'bg-[#E5A93C] border-[#E5A93C] text-[#12100B]'
                        : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                    }`}
                  >
                    #{index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-5 h-5 rounded-md inline-flex items-center justify-center text-[10px] font-extrabold shrink-0"
                        style={{
                          backgroundColor: player.colorFicha,
                          color: getTokenTextColor(player.colorFicha),
                        }}
                      >
                        {player.nombre.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="font-display font-bold text-base text-[#F5F1E6] truncate">
                        {player.nombre}
                      </span>
                      {isMe && (
                        <span className="px-2 py-0.5 rounded-md bg-[#2D8A56]/20 border border-[#2D8A56]/40 text-[11px] font-bold text-[#F5F1E6] shrink-0">
                          Tú
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#E5A93C] mt-0.5">
                      {getDrunkTitle(score)}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-display text-2xl font-extrabold text-[#F5F1E6] leading-none tabular-nums">
                    {score}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#939083] mt-0.5">
                    puntos
                  </p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 rounded-full bg-[#0D110E] overflow-hidden border border-[rgba(236,231,218,0.08)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: player.colorFicha,
                  }}
                />
              </div>

              {/* Stats Breakdown */}
              <div
                className={`grid gap-2 text-center ${
                  gameState.modoIntensidad !== 'hardcore' || (stats.retosCompletados || 0) > 0
                    ? 'grid-cols-2 sm:grid-cols-5'
                    : 'grid-cols-2 sm:grid-cols-4'
                }`}
              >
                <StatPill
                  icon={<TragoIcon className="w-4 h-4 text-[#E5A93C]" />}
                  value={stats.tragos || 0}
                  label={presetInfo.units.tragos.plural}
                />
                <StatPill
                  icon={<MedioVasoIcon className="w-4 h-4 text-[#3E8EDE]" />}
                  value={stats.mediosVasos || 0}
                  label={presetInfo.units.mediosVasos.plural}
                />
                <StatPill
                  icon={<ChupitoIcon className="w-4 h-4 text-[#E05252]" />}
                  value={stats.chupitos || 0}
                  label={presetInfo.units.chupitos.plural}
                />
                <StatPill
                  icon={<Send className="w-3.5 h-3.5 text-[#2D8A56]" aria-hidden="true" />}
                  value={stats.tragosRepartidos || 0}
                  label="Repartidos"
                />
                {(gameState.modoIntensidad !== 'hardcore' || (stats.retosCompletados || 0) > 0) && (
                  <StatPill
                    icon={<span aria-hidden="true">🎲</span>}
                    value={stats.retosCompletados || 0}
                    label="Retos"
                  />
                )}
              </div>

              {/* Manual Drink Adjustments (- and + >= 44x44px) */}
              {canAdjustPlayer && (
                <div className="pt-2.5 border-t border-[rgba(236,231,218,0.10)] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
                    Ajuste manual
                  </p>
                  <div className="space-y-1.5">
                    {manualControls.map((ctrl) => {
                      const currentVal = stats[ctrl.statKey] || 0;
                      return (
                        <div
                          key={ctrl.type}
                          className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] px-3 py-1.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <DrinkIconByType
                              type={ctrl.statKey}
                              className={`w-4 h-4 shrink-0 ${ctrl.iconClass}`}
                            />
                            <span className="text-xs font-semibold text-[#F5F1E6] truncate">
                              {ctrl.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={currentVal <= 0}
                              onClick={() => handleAdjust(player.id, ctrl.type, -1)}
                              aria-label={`Restar ${ctrl.label} a ${player.nombre}`}
                              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-35 disabled:pointer-events-none border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] flex items-center justify-center transition cursor-pointer"
                            >
                              <Minus className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <span className="w-7 text-center font-display font-bold text-sm text-[#F5F1E6] tabular-nums">
                              {currentVal}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjust(player.id, ctrl.type, 1)}
                              aria-label={`Sumar ${ctrl.label} a ${player.nombre}`}
                              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#E5A93C] flex items-center justify-center transition cursor-pointer"
                            >
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Event History Log */}
      <section
        aria-label="Historial reciente"
        className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
          <ScrollText className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
          <span>Historial reciente</span>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {gameState.logs.map((log) => (
            <div
              key={log.id}
              className="content-auto text-xs text-[#B5B1A4] bg-[#0D110E] border border-[rgba(236,231,218,0.10)] rounded-xl px-3 py-2 flex items-start gap-2"
            >
              <span className="text-[11px] font-bold text-[#939083] shrink-0 mt-0.5 tabular-nums">
                T{log.turn}
              </span>
              <span className="leading-relaxed">{log.text}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatPill({ icon, value, label }) {
  return (
    <div className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] py-2 px-2 flex flex-col items-center gap-0.5">
      <div className="flex items-center gap-1 font-display text-sm font-extrabold text-[#F5F1E6] tabular-nums">
        {icon}
        <span>{value}</span>
      </div>
      <div className="text-[11px] font-semibold text-[#939083] leading-tight">
        {label}
      </div>
    </div>
  );
}
