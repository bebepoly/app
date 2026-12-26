import { useMemo } from 'react';
import {
  Award,
  Clock,
  Flag,
  Gift,
  Infinity as InfinityIcon,
  LogOut,
  RotateCcw,
  Settings2,
  Skull,
  Snowflake,
  Trophy,
} from 'lucide-react';
import {
  DRINK_PRESETS,
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
} from '../data/boardData';
import { formatDrink, getLoserPunishmentDrink } from '../utils/drinkEngine';
import { computeFinalPodium } from '../utils/gameEngine';
import FeedbackButton from './FeedbackButton';
import {
  ChupitoIcon,
  DrinkIconByType,
  MedioVasoIcon,
  SuddenDeathIcon,
  TragoIcon,
} from './icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function renderEndModeIcon(endMode) {
  if (endMode === 'muerte_subita') return <SuddenDeathIcon className="w-3.5 h-3.5" />;
  if (endMode === 'infinita') return <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />;
  return <Clock className="w-3.5 h-3.5" aria-hidden="true" />;
}

export default function PodiumScreen({
  gameState,
  onRematch,
  onBackToSetup,
  isOnlineRoom = false,
  isHost = true,
  onLeaveRoom,
  busy = false,
}) {
  const podium = useMemo(() => computeFinalPodium(gameState), [gameState]);
  const {
    winners,
    winner,
    isAbsoluteTie,
    tieBreakReason,
    abandonedEntry,
    showLoserPunishment,
    rankedPlayers,
    mentions,
  } = podium;

  const drinkPreset = gameState.drinkPreset || 'clasico';
  const presetInfo = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;
  const endModeInfo = END_GAME_MODES[gameState.endMode] || END_GAME_MODES.rondas;
  const intensityInfo = INTENSITY_MODES[gameState.modoIntensidad] || INTENSITY_MODES.normal;

  const winnerIds = useMemo(() => new Set(winners.map((w) => w.player.id)), [winners]);

  const punishmentLabel = useMemo(
    () =>
      formatDrink(
        getLoserPunishmentDrink(gameState.modoIntensidad, drinkPreset),
        drinkPreset,
        { withEmoji: false }
      ),
    [gameState.modoIntensidad, drinkPreset]
  );

  const finishSubtitle =
    gameState.finishReason === 'rondas_completadas' || gameState.finishReason === 'rondas'
      ? `Completadas las ${gameState.maxRounds} rondas`
      : gameState.finishReason === 'muerte_subita'
        ? 'Muerte Súbita completada tras agotarse las propiedades'
        : gameState.finishReason === 'abandono'
          ? `Fin por abandono en modo Libre (Ronda ${gameState.currentRound})`
          : `Partida finalizada en Ronda ${gameState.currentRound}`;

  const tieBreakNotice = useMemo(() => {
    if (!winner) return null;
    if (tieBreakReason === 'repartidos') {
      return `Desempate ganado por repartir más tragos (${winner.tragosRepartidos} pts repartidos).`;
    }
    if (tieBreakReason === 'alcohol') {
      return `Desempate ganado por mayor alcohol bebido (${winner.alcoholPts} pts).`;
    }
    if (tieBreakReason === 'empate_total') {
      return 'Empate absoluto en patrimonio, tragos repartidos y alcohol bebido.';
    }
    return null;
  }, [tieBreakReason, winner]);

  const loserNames = useMemo(() => {
    if (!showLoserPunishment) return '';
    const losers = rankedPlayers.filter((e) => !winnerIds.has(e.player.id) && !e.isAbandoned);
    if (losers.length === 0) return 'Nadie queda por debajo del ganador.';
    if (isAbsoluteTie) {
      return `Todos excepto los ganadores empatados cumplen el castigo de inmediato.`;
    }
    return `Todos excepto ${winner?.player.nombre} deben cumplir el castigo de inmediato.`;
  }, [showLoserPunishment, rankedPlayers, winnerIds, isAbsoluteTie, winner]);

  return (
    <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] px-4 py-6 pt-safe pb-safe">
      <div className="w-full max-w-lg mx-auto space-y-5 pb-8">
        {/* Header (no eyebrow/kicker above H1) */}
        <header className="space-y-2 pt-1">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5F1E6]">
            Podio final
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#B5B1A4]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#151B17] border border-[rgba(236,231,218,0.12)] font-semibold text-[#F5F1E6]">
              <span className="text-[#E5A93C]">{renderEndModeIcon(gameState.endMode)}</span>
              {endModeInfo.shortLabel}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#151B17] border border-[rgba(236,231,218,0.12)] font-semibold">
              {intensityInfo.label}
            </span>
            <span className="text-[#939083]">{finishSubtitle}</span>
          </div>
        </header>

        {/* Final Punishment Banner (ONLY when showLoserPunishment is true) */}
        {showLoserPunishment && (
          <section
            aria-label="Castigo final"
            className="rounded-3xl bg-[#E05252] text-[#F5F1E6] p-5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] space-y-2 animate-pop-in"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-black/20 flex items-center justify-center shrink-0">
                <Skull className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                Castigo final: cada perdedor bebe {punishmentLabel}
              </p>
            </div>
            <p className="text-xs font-medium text-[#F5F1E6]/90 leading-relaxed">
              {loserNames}
            </p>
          </section>
        )}

        {/* Abandon Banner */}
        {abandonedEntry && (
          <section className="rounded-2xl bg-[#151B17] border border-[#E05252]/45 p-4 space-y-1.5 animate-pop-in">
            <div className="inline-flex items-center gap-1.5 text-[#E05252] font-bold text-xs uppercase tracking-wider">
              <Flag className="w-4 h-4" aria-hidden="true" />
              Abandono de mesa
            </div>
            <p className="font-display text-lg font-bold text-[#F5F1E6] break-words">
              <span style={{ color: abandonedEntry.player.colorFicha }}>
                {abandonedEntry.player.nombre}
              </span>{' '}
              abandonó la mesa
            </p>
            <p className="text-xs text-[#B5B1A4]">
              Queda fuera del podio. Gana el jugador activo con mayor puntuación patrimonial.
            </p>
          </section>
        )}

        {/* Winner Hero Card (supports single winner OR absolute tie) */}
        {winner && (
          <section
            aria-label={isAbsoluteTie ? 'Ganadores empatados' : 'Ganador'}
            className="rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.20)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] overflow-hidden"
          >
            <div
              className="h-1.5 w-full"
              style={{
                backgroundColor: isAbsoluteTie ? '#E5A93C' : winner.player.colorFicha,
              }}
              aria-hidden="true"
            />
            <div className="p-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5A93C] text-[#12100B] text-xs font-extrabold uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                {isAbsoluteTie ? `Empate en la cima (${winners.length})` : 'Ganador de El Bebepoly'}
              </div>

              {isAbsoluteTie ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2">
                    {winners.map((w) => (
                      <div
                        key={w.player.id}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#1E2621] border border-[rgba(236,231,218,0.12)] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-extrabold text-base shrink-0"
                            style={{
                              backgroundColor: w.player.colorFicha,
                              color: getTokenTextColor(w.player.colorFicha),
                            }}
                          >
                            {w.player.nombre.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h2 className="font-display text-lg font-extrabold text-[#F5F1E6] truncate">
                              {w.player.nombre}
                            </h2>
                            <p className="text-xs text-[#B5B1A4] tabular-nums">
                              {w.propiedadesCount} prop · {w.garitos} Garitos · {w.discotecas} Discotecas
                            </p>
                          </div>
                        </div>
                        <span className="font-display font-extrabold text-base text-[#E5A93C] tabular-nums shrink-0">
                          {w.patrimonialScore} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center font-display font-extrabold text-xl shrink-0"
                      style={{
                        backgroundColor: winner.player.colorFicha,
                        color: getTokenTextColor(winner.player.colorFicha),
                      }}
                    >
                      {winner.player.nombre.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F1E6] leading-tight break-words">
                        {winner.player.nombre}
                      </h2>
                      <p className="text-sm font-bold text-[#E5A93C] mt-0.5 tabular-nums">
                        {winner.patrimonialScore} pts patrimoniales
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <MiniStat label="Propiedades" value={`${winner.propiedadesCount}`} sub="+1 pt c/u" />
                    <MiniStat label="Garitos" value={`${winner.garitos}`} sub="+1 pt c/u" />
                    <MiniStat label="Discotecas" value={`${winner.discotecas}`} sub="+2 pts c/u" />
                  </div>
                </>
              )}

              {tieBreakNotice && (
                <p className="text-xs font-semibold text-[#2D8A56] bg-[#2D8A56]/12 border border-[#2D8A56]/35 rounded-xl px-3.5 py-2 leading-relaxed">
                  {tieBreakNotice}
                </p>
              )}
            </div>
          </section>
        )}

        {/* The 3 Special Mentions */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4] px-1">
            Menciones de la noche
          </h3>

          {mentions.elPerdido && (
            <MentionCard
              icon={<DrinkIconByType type="chupitos" className="w-5 h-5 text-[#E05252]" />}
              title="El Perdido"
              subtitle="Mayor puntuación acumulada"
              player={mentions.elPerdido.player}
              highlight={`${mentions.elPerdido.alcoholPts} pts`}
              detail={
                <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <TragoIcon className="w-3.5 h-3.5 text-[#E5A93C]" />
                    {mentions.elPerdido.player.estadisticas.tragos} {presetInfo.units.tragos.plural.toLowerCase()} (×1)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MedioVasoIcon className="w-3.5 h-3.5 text-[#3E8EDE]" />
                    {mentions.elPerdido.player.estadisticas.mediosVasos} {presetInfo.units.mediosVasos.plural.toLowerCase()} (×3)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ChupitoIcon className="w-3.5 h-3.5 text-[#E05252]" />
                    {mentions.elPerdido.player.estadisticas.chupitos} {presetInfo.units.chupitos.plural.toLowerCase()} (×4)
                  </span>
                </span>
              }
            />
          )}

          {mentions.elGeneroso && (
            <MentionCard
              icon={<Gift className="w-5 h-5 text-[#2D8A56]" aria-hidden="true" />}
              title="El Generoso"
              subtitle="Más tragos repartidos a la mesa"
              player={mentions.elGeneroso.player}
              highlight={`${mentions.elGeneroso.tragosRepartidos} pts rep.`}
              detail="Incluye tragos, medios vasos y chupitos enviados a otros jugadores."
            />
          )}

          {mentions.elTibio && (
            <MentionCard
              icon={<Snowflake className="w-5 h-5 text-[#3E8EDE]" aria-hidden="true" />}
              title="El Tibio"
              subtitle="Menor interacción total en la partida"
              player={mentions.elTibio.player}
              highlight={`${mentions.elTibio.totalInteraction} pts totales`}
              detail={`Propiedades (${mentions.elTibio.propiedadesCount}) + Mejoras (${mentions.elTibio.totalMejoras}) + Consumo (${mentions.elTibio.alcoholPts}) + Repartidos (${mentions.elTibio.tragosRepartidos})`}
            />
          )}
        </section>

        {/* Full Patrimonial Classification */}
        <section className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
              Clasificación patrimonial
            </h3>
            <span className="text-[11px] font-semibold text-[#939083]">
              Prop (+1) · Garito (+1) · Disco (+2)
            </span>
          </div>

          <div className="space-y-2">
            {rankedPlayers.map((entry, idx) => {
              const isEntryWinner = winnerIds.has(entry.player.id);
              return (
                <div
                  key={entry.player.id}
                  className={`rounded-2xl p-3 border flex items-center justify-between gap-2.5 ${
                    isEntryWinner
                      ? 'bg-[#1E2621] border-[#E5A93C]/65'
                      : entry.isAbandoned
                        ? 'bg-[#0D110E]/70 border-[#E05252]/30 opacity-75'
                        : 'bg-[#0D110E]/70 border-[rgba(236,231,218,0.10)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 text-center font-display font-extrabold text-sm text-[#B5B1A4] tabular-nums shrink-0 flex items-center justify-center">
                      {entry.isAbandoned ? (
                        <Flag className="w-4 h-4 text-[#E05252]" aria-hidden="true" />
                      ) : isEntryWinner ? (
                        <Award className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                      ) : (
                        `#${idx + 1}`
                      )}
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: entry.player.colorFicha }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#F5F1E6] truncate">
                        {entry.player.nombre}
                      </p>
                      <p className="text-xs text-[#939083] tabular-nums">
                        {entry.propiedadesCount} prop · {entry.garitos}G · {entry.discotecas}D ·{' '}
                        {entry.tragosRepartidos} rep
                        {(entry.player.estadisticas?.retosCompletados || 0) > 0
                          ? ` · 🎲 ${entry.player.estadisticas.retosCompletados} ${
                              entry.player.estadisticas.retosCompletados === 1 ? 'reto' : 'retos'
                            }`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-display text-base font-extrabold text-[#E5A93C] tabular-nums">
                      {entry.patrimonialScore} pts
                    </p>
                    {entry.isAbandoned ? (
                      <span className="text-[11px] font-bold text-[#E05252] uppercase">
                        Abandonó
                      </span>
                    ) : !isEntryWinner && showLoserPunishment ? (
                      <span className="text-[11px] font-bold text-[#E05252]">
                        {punishmentLabel}
                      </span>
                    ) : isEntryWinner ? (
                      <span className="text-[11px] font-bold text-[#2D8A56] uppercase">
                        {isAbsoluteTie ? 'Empate' : 'Campeón'}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer Actions */}
        {isOnlineRoom ? (
          <div className="grid grid-cols-1 gap-2.5 pt-1">
            {isHost ? (
              <button
                type="button"
                disabled={busy}
                onClick={onRematch}
                className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] disabled:opacity-50 active:scale-[0.99] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
                <span>Nueva partida en esta sala</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.14)] px-4 py-4 text-center">
                <p className="text-sm font-semibold text-[#B5B1A4]">
                  Esperando a que el anfitrión inicie una nueva partida...
                </p>
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={onLeaveRoom}
              className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-50 border border-[rgba(236,231,218,0.14)] active:scale-[0.99] text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Salir de la sala</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onRematch}
              className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#ebb655] active:scale-[0.99] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              Revancha (mismos jugadores)
            </button>
            <button
              type="button"
              onClick={onBackToSetup}
              className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] active:scale-[0.99] text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Settings2 className="w-4 h-4" aria-hidden="true" />
              Volver al menú principal
            </button>
          </div>
        )}

        <div className="pt-1">
          <FeedbackButton variant="card" />
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] py-2.5 px-2 text-center">
      <p className="font-display text-xl font-extrabold text-[#F5F1E6] leading-none tabular-nums">
        {value}
      </p>
      <p className="text-xs font-semibold text-[#B5B1A4] mt-1">{label}</p>
      <p className="text-[11px] text-[#939083]">{sub}</p>
    </div>
  );
}

function MentionCard({ icon, title, subtitle, player, highlight, detail }) {
  return (
    <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#1E2621] border border-[rgba(236,231,218,0.12)] flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#939083]">{title}</p>
            <div className="flex items-center gap-2 mt-0.5 min-w-0">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: player.colorFicha }}
                aria-hidden="true"
              />
              <p className="font-display text-lg font-bold text-[#F5F1E6] truncate">
                {player.nombre}
              </p>
            </div>
            <p className="text-xs text-[#B5B1A4]">{subtitle}</p>
          </div>
        </div>

        <span className="px-2.5 py-1.5 rounded-xl bg-[#1E2621] border border-[rgba(236,231,218,0.14)] text-xs font-bold text-[#E5A93C] tabular-nums shrink-0">
          {highlight}
        </span>
      </div>

      <div className="text-xs text-[#B5B1A4] bg-[#0D110E] rounded-xl px-3 py-2 border border-[rgba(236,231,218,0.08)] leading-relaxed">
        {detail}
      </div>
    </div>
  );
}
