import { Trophy, RotateCcw, Settings2, Skull, Flag, Sparkles } from 'lucide-react';
import { END_GAME_MODES, INTENSITY_MODES } from '../data/boardData';
import { computeFinalPodium } from '../utils/gameEngine';

const RANK_ICONS = ['🏆', '🥈', '🥉'];

export default function PodiumScreen({ gameState, onRematch, onBackToSetup }) {
  const podium = computeFinalPodium(gameState);
  const { winner, wonByTieBreaker, abandonedEntry, showLoserPunishment, rankedPlayers, mentions } =
    podium;

  const endModeInfo = END_GAME_MODES[gameState.endMode] || END_GAME_MODES.rondas;
  const intensityInfo = INTENSITY_MODES[gameState.modoIntensidad] || INTENSITY_MODES.normal;

  const finishSubtitle =
    gameState.finishReason === 'rondas'
      ? `Completadas las ${gameState.maxRounds} rondas`
      : gameState.finishReason === 'muerte_subita'
        ? 'Muerte Súbita completada tras agotarse las propiedades'
        : gameState.finishReason === 'abandono'
          ? `Fin por abandono en Coma Etílico (Ronda ${gameState.currentRound})`
          : `Partida finalizada en Ronda ${gameState.currentRound}`;

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 px-4 py-6 pb-12">
      <div className="w-full max-w-lg mx-auto space-y-5">
        {/* Header */}
        <header className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            {endModeInfo.emoji} {endModeInfo.label} · {intensityInfo.emoji} {intensityInfo.label}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
            PODIO FINAL
          </h1>
          <p className="text-xs font-semibold text-zinc-400">{finishSubtitle}</p>
        </header>

        {/* Giant Punishment Banner for Por Rondas & Muerte Súbita */}
        {showLoserPunishment && (
          <div className="rounded-3xl bg-gradient-to-br from-rose-600 via-red-600 to-orange-600 p-5 border-2 border-rose-300/70 shadow-2xl shadow-rose-600/30 text-center space-y-2 animate-pop-in">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-black/25 text-white mx-auto">
              <Skull className="w-7 h-7" />
            </div>
            <p className="text-xl sm:text-2xl font-black text-white leading-tight tracking-tight">
              💀 CASTIGO FINAL: ¡Cada perdedor bebe 2 CHUPITOS! 🥃🥃
            </p>
            <p className="text-xs font-bold text-rose-100/90">
              Todos excepto {winner?.player.nombre} deben cumplir el castigo de inmediato.
            </p>
          </div>
        )}

        {/* Abandon Banner for Coma Etílico (Infinita) */}
        {abandonedEntry && (
          <div className="rounded-3xl bg-gradient-to-br from-rose-950 via-zinc-900 to-zinc-950 p-4 border-2 border-rose-500/60 text-center space-y-1.5 animate-pop-in">
            <div className="inline-flex items-center gap-2 text-rose-400 font-black text-xs uppercase tracking-wider">
              <Flag className="w-4 h-4" />
              Abandono de Mesa
            </div>
            <p className="text-lg font-black text-white">
              🏳️{' '}
              <span style={{ color: abandonedEntry.player.colorFicha }}>
                {abandonedEntry.player.nombre}
              </span>{' '}
              abandonó la mesa
            </p>
            <p className="text-xs text-zinc-400">
              Queda fuera del podio. Gana el jugador activo con mayor puntuación patrimonial.
            </p>
          </div>
        )}

        {/* Winner Hero Card */}
        {winner && (
          <section
            className="rounded-3xl bg-gradient-to-b from-amber-500/20 via-zinc-900 to-zinc-900 border-2 p-5 text-center space-y-3 shadow-xl"
            style={{ borderColor: winner.player.colorFicha }}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-zinc-950 text-xs font-black uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              🏆 Ganador de El Bebepoly
            </div>

            <div className="flex items-center justify-center gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-zinc-950 text-2xl shadow-lg"
                style={{ backgroundColor: winner.player.colorFicha }}
              >
                {winner.player.nombre.slice(0, 2).toUpperCase()}
              </div>
              <div className="text-left">
                <h2 className="text-2xl sm:text-3xl font-black text-white leading-none">
                  {winner.player.nombre}
                </h2>
                <p className="text-sm font-black text-amber-300 mt-1">
                  {winner.patrimonialScore} pts patrimoniales
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <MiniStat label="Propiedades" value={`${winner.propiedadesCount}`} sub="+1 pt c/u" />
              <MiniStat label="🏠 Garitos" value={`${winner.garitos}`} sub="+1 pt c/u" />
              <MiniStat label="🪩 Discotecas" value={`${winner.discotecas}`} sub="+2 pts c/u" />
            </div>

            {wonByTieBreaker && (
              <p className="text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-xl px-3 py-1.5">
                🎯 Desempate ganado por repartir más tragos ({winner.tragosRepartidos} pts repartidos)
              </p>
            )}
          </section>
        )}

        {/* The 3 Special Mentions */}
        <section className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 px-1">
            Menciones Especiales de la Noche
          </h3>

          {/* 1. El Perdido */}
          {mentions.elPerdido && (
            <MentionCard
              emoji="🥴"
              title="El Perdido"
              subtitle="Mayor puntuación de alcohol bebido"
              player={mentions.elPerdido.player}
              accentClass="border-rose-500/40 bg-rose-950/25"
              highlight={`${mentions.elPerdido.alcoholPts} pts`}
              detail={`Desglose: 🍺 ${mentions.elPerdido.player.estadisticas.tragos} tragos (×1) · 🥤 ${mentions.elPerdido.player.estadisticas.mediosVasos} medios vasos (×3) · 🥃 ${mentions.elPerdido.player.estadisticas.chupitos} chupitos (×4)`}
            />
          )}

          {/* 2. El Generoso */}
          {mentions.elGeneroso && (
            <MentionCard
              emoji="🎅"
              title="El Generoso"
              subtitle="Más tragos repartidos a la mesa"
              player={mentions.elGeneroso.player}
              accentClass="border-emerald-500/40 bg-emerald-950/25"
              highlight={`${mentions.elGeneroso.tragosRepartidos} repartidos`}
              detail="Incluye tragos, medios vasos y chupitos mandados a otros jugadores."
            />
          )}

          {/* 3. El Tibio */}
          {mentions.elTibio && (
            <MentionCard
              emoji="🧊"
              title="El Tibio"
              subtitle="Menor interacción total en la partida"
              player={mentions.elTibio.player}
              accentClass="border-sky-500/40 bg-sky-950/25"
              highlight={`${mentions.elTibio.totalInteraction} pts totales`}
              detail={`Propiedades (${mentions.elTibio.propiedadesCount}) + Mejoras (${mentions.elTibio.totalMejoras}) + Bebido (${mentions.elTibio.alcoholPts}) + Repartidos (${mentions.elTibio.tragosRepartidos})`}
            />
          )}
        </section>

        {/* Full Patrimonial Classification */}
        <section className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Clasificación Patrimonial
            </h3>
            <span className="text-[10px] font-bold text-zinc-500">
              Prop(1) · Garito(+1) · Disco(+2)
            </span>
          </div>

          <div className="space-y-2">
            {rankedPlayers.map((entry, idx) => {
              const isWinner = winner && entry.player.id === winner.player.id;
              return (
                <div
                  key={entry.player.id}
                  className={`rounded-2xl p-3 border flex items-center justify-between gap-2 ${
                    isWinner
                      ? 'bg-amber-500/15 border-amber-400/60'
                      : entry.isAbandoned
                        ? 'bg-zinc-950/60 border-rose-500/30 opacity-75'
                        : 'bg-zinc-950/80 border-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 text-center font-black text-base shrink-0">
                      {entry.isAbandoned ? '🏳️' : RANK_ICONS[idx] || `#${idx + 1}`}
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: entry.player.colorFicha }}
                    />
                    <div className="min-w-0">
                      <p className="font-black text-sm text-white truncate">
                        {entry.player.nombre}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {entry.propiedadesCount} prop · {entry.garitos}G · {entry.discotecas}D · 🎯{' '}
                        {entry.tragosRepartidos} rep
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-base font-black text-amber-300">
                      {entry.patrimonialScore} pts
                    </p>
                    {entry.isAbandoned ? (
                      <span className="text-[10px] font-black text-rose-400 uppercase">
                        Abandonó
                      </span>
                    ) : !isWinner && showLoserPunishment ? (
                      <span className="text-[10px] font-black text-rose-300">🥃🥃 2 chupitos</span>
                    ) : isWinner ? (
                      <span className="text-[10px] font-black text-emerald-400 uppercase">
                        Campeón
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer Actions */}
        <div className="grid grid-cols-1 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onRematch}
            className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 hover:brightness-110 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 shadow-xl shadow-orange-500/20 transition cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            REVANCHA (MISMOS JUGADORES)
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="w-full py-3.5 px-5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.98] text-zinc-200 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
            Volver al Menú Principal
          </button>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 py-2 px-2">
      <p className="text-lg font-black text-white leading-none">{value}</p>
      <p className="text-[11px] font-bold text-zinc-300 mt-1">{label}</p>
      <p className="text-[10px] text-zinc-500">{sub}</p>
    </div>
  );
}

function MentionCard({ emoji, title, subtitle, player, accentClass, highlight, detail }) {
  return (
    <div className={`rounded-2xl border p-4 space-y-2 ${accentClass}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-center text-2xl shrink-0">
            {emoji}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wider text-zinc-400">{title}</p>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: player.colorFicha }}
              />
              <p className="text-lg font-black text-white truncate">{player.nombre}</p>
            </div>
            <p className="text-[11px] text-zinc-400">{subtitle}</p>
          </div>
        </div>

        <span className="px-2.5 py-1.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-xs font-black text-amber-300 shrink-0">
          {highlight}
        </span>
      </div>

      <p className="text-[11px] text-zinc-300/90 bg-zinc-950/60 rounded-xl px-3 py-2 border border-zinc-800/70">
        {detail}
      </p>
    </div>
  );
}
