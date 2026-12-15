import { useState } from 'react';
import { Plus, Trash2, Play, RotateCcw, Flame, Sparkles, Users, Flag } from 'lucide-react';
import {
  END_GAME_MODES,
  INTENSITY_MODES,
  PLAYER_COLORS,
  ROUND_OPTIONS,
} from '../data/boardData';

export default function SetupScreen({ savedGame, onResumeGame, onStartGame, onClearSaved }) {
  const [players, setPlayers] = useState([
    { nombre: 'Jugador 1', colorFicha: PLAYER_COLORS[0].hex },
    { nombre: 'Jugador 2', colorFicha: PLAYER_COLORS[1].hex },
    { nombre: 'Jugador 3', colorFicha: PLAYER_COLORS[2].hex },
    { nombre: 'Jugador 4', colorFicha: PLAYER_COLORS[3].hex },
  ]);
  const [modoIntensidad, setModoIntensidad] = useState('normal');
  const [endMode, setEndMode] = useState('rondas');
  const [maxRounds, setMaxRounds] = useState(10);

  const handleAddPlayer = () => {
    if (players.length >= 8) return;
    const usedHexes = new Set(players.map((p) => p.colorFicha));
    const nextColor =
      PLAYER_COLORS.find((c) => !usedHexes.has(c.hex))?.hex ||
      PLAYER_COLORS[players.length % PLAYER_COLORS.length].hex;
    setPlayers([...players, { nombre: `Jugador ${players.length + 1}`, colorFicha: nextColor }]);
  };

  const handleRemovePlayer = (index) => {
    if (players.length <= 2) return;
    setPlayers(players.filter((_, i) => i !== index));
  };

  const handleNameChange = (index, value) => {
    setPlayers(players.map((p, i) => (i === index ? { ...p, nombre: value } : p)));
  };

  const handleCycleColor = (index) => {
    const currentIdx = PLAYER_COLORS.findIndex((c) => c.hex === players[index].colorFicha);
    const nextHex = PLAYER_COLORS[(currentIdx + 1) % PLAYER_COLORS.length].hex;
    setPlayers(players.map((p, i) => (i === index ? { ...p, colorFicha: nextHex } : p)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (players.length < 2) return;
    onStartGame(players, modoIntensidad, { mode: endMode, maxRounds });
  };

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col items-center px-4 py-6 pb-12">
      <div className="w-full max-w-md space-y-6">
        {/* Hero Header */}
        <header className="text-center space-y-2 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            40 Casillas · Dados Físicos
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
            EL BEBEPOLY
          </h1>
          <p className="text-sm text-zinc-400">
            🍺 Trago · 🥤 Medio vaso · 🥃 Chupito — Tira tus dados reales y conquista la noche.
          </p>
        </header>

        {/* Saved Game Resume Banner */}
        {savedGame && (
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950/80 to-zinc-900 border border-emerald-500/40 p-4 space-y-3 shadow-lg shadow-emerald-950/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {savedGame.phase === 'finished' ? 'Último Podio Final' : 'Partida guardada'}
                </p>
                <p className="text-sm text-zinc-200 font-semibold mt-0.5">
                  Ronda {savedGame.currentRound || 1} · {savedGame.players.length} jugadores ·{' '}
                  {END_GAME_MODES[savedGame.endMode || 'rondas']?.shortLabel || 'Rondas'} ·{' '}
                  {INTENSITY_MODES[savedGame.modoIntensidad]?.label || 'Normal'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClearSaved}
                className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                title="Descartar partida guardada"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={onResumeGame}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              {savedGame.phase === 'finished' ? 'VER PODIO FINAL' : 'CONTINUAR PARTIDA'}
            </button>
          </div>
        )}

        {/* Setup Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* End-Game Mode Dropdown */}
          <section className="space-y-3">
            <label
              htmlFor="end-mode-select"
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400"
            >
              <Flag className="w-4 h-4 text-amber-400" />
              Modalidad de Fin de Partida
            </label>

            <div className="space-y-2.5">
              <select
                id="end-mode-select"
                value={endMode}
                onChange={(e) => setEndMode(e.target.value)}
                className="w-full rounded-2xl bg-zinc-900 border-2 border-zinc-700 focus:border-amber-400 focus:outline-none px-4 py-3.5 text-base font-black text-zinc-100 cursor-pointer"
              >
                <option value="rondas">⏱️ Por Rondas (10, 12 o 15 rondas)</option>
                <option value="muerte_subita">⚡ Muerte Súbita (última propiedad libre)</option>
                <option value="infinita">♾️ Coma Etílico (Infinita)</option>
              </select>

              {endMode === 'rondas' && (
                <div className="grid grid-cols-3 gap-2">
                  {ROUND_OPTIONS.map((rounds) => {
                    const active = maxRounds === rounds;
                    return (
                      <button
                        key={rounds}
                        type="button"
                        onClick={() => setMaxRounds(rounds)}
                        className={`py-2.5 px-3 rounded-xl border-2 font-black text-sm transition active:scale-95 cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-zinc-950 border-amber-200 shadow-md shadow-amber-500/20'
                            : 'bg-zinc-900/70 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                        }`}
                      >
                        {rounds} rondas
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="text-xs text-zinc-400 bg-zinc-900/70 border border-zinc-800 rounded-xl px-3.5 py-2.5">
                {END_GAME_MODES[endMode].description}
              </p>
            </div>
          </section>

          {/* Intensity Mode */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
              <Flame className="w-4 h-4 text-orange-400" />
              Modo de Intensidad
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {Object.values(INTENSITY_MODES).map((mode) => {
                const selected = modoIntensidad === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setModoIntensidad(mode.id)}
                    className={`rounded-2xl p-3 text-left border-2 transition active:scale-95 cursor-pointer ${
                      selected
                        ? 'bg-zinc-900 border-amber-400 shadow-lg shadow-amber-500/15'
                        : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="text-2xl mb-1">{mode.emoji}</div>
                    <div className="font-extrabold text-sm text-zinc-100">{mode.label}</div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-zinc-400 bg-zinc-900/70 border border-zinc-800 rounded-xl px-3.5 py-2.5">
              {INTENSITY_MODES[modoIntensidad].description}
            </p>
          </section>

          {/* Players List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                <Users className="w-4 h-4 text-amber-400" />
                Jugadores ({players.length}/8)
              </div>
              {players.length < 8 && (
                <button
                  type="button"
                  onClick={handleAddPlayer}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 text-xs font-bold transition active:scale-95 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Añadir
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {players.map((player, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 bg-zinc-900 border border-zinc-800 rounded-2xl p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => handleCycleColor(idx)}
                    className="w-11 h-11 shrink-0 rounded-xl border-2 border-white/20 flex items-center justify-center font-black text-zinc-950 text-sm shadow-inner transition active:scale-90 cursor-pointer"
                    style={{ backgroundColor: player.colorFicha }}
                    title="Cambiar color de ficha"
                  >
                    {idx + 1}
                  </button>

                  <input
                    type="text"
                    value={player.nombre}
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    maxLength={18}
                    placeholder={`Jugador ${idx + 1}`}
                    className="flex-1 bg-zinc-950/70 border border-zinc-800 focus:border-amber-400 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 placeholder:text-zinc-600"
                  />

                  <button
                    type="button"
                    disabled={players.length <= 2}
                    onClick={() => handleRemovePlayer(idx)}
                    className="p-2.5 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer"
                    title="Eliminar jugador"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-zinc-500 text-center">
              Toca el cuadrado de color de cada jugador para cambiar el color de su ficha.
            </p>
          </section>

          <button
            type="submit"
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 hover:brightness-110 active:scale-[0.98] text-zinc-950 font-black text-lg tracking-wide flex items-center justify-center gap-2.5 shadow-xl shadow-orange-500/20 transition cursor-pointer"
          >
            <Play className="w-6 h-6 fill-current" />
            ¡EMPEZAR PARTIDA!
          </button>
        </form>
      </div>
    </div>
  );
}
