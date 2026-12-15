import { useState } from 'react';
import { Minus, Plus, CheckCircle2, Sparkles } from 'lucide-react';
import { formatDrink, applyIntensity } from '../utils/drinkEngine';

export default function DistributeDrinksModal({ gameState, modal, onConfirm }) {
  const { players, modoIntensidad } = gameState;
  const { title, subtitle, drinkType = 'trago', amount = 1, mode = 'free', banner } = modal;

  const [allocations, setAllocations] = useState({});
  const [selectedTargets, setSelectedTargets] = useState([]);

  const unitLabel =
    drinkType === 'medio_vaso'
      ? '🥤 Medio vaso'
      : drinkType === 'chupito'
        ? modoIntensidad === 'suave'
          ? '🥤 Medio vaso'
          : '🥃 Chupito'
        : '🍺 Trago';

  const totalAssigned = Object.values(allocations).reduce((acc, v) => acc + v, 0);
  const remaining = amount - totalAssigned;

  const handleAdjust = (playerId, delta) => {
    const current = allocations[playerId] || 0;
    const nextVal = current + delta;
    if (nextVal < 0) return;
    if (delta > 0 && remaining <= 0) return;
    setAllocations({ ...allocations, [playerId]: nextVal });
  };

  const handleToggleTarget = (playerId) => {
    if (mode === 'single_target') {
      setSelectedTargets([playerId]);
      return;
    }
    if (mode === 'two_targets') {
      if (selectedTargets.includes(playerId)) {
        setSelectedTargets(selectedTargets.filter((id) => id !== playerId));
      } else if (selectedTargets.length < 2) {
        setSelectedTargets([...selectedTargets, playerId]);
      }
    }
  };

  const handleConfirm = () => {
    if (mode === 'free') {
      if (remaining !== 0) return;
      onConfirm(allocations);
      return;
    }
    if (mode === 'single_target') {
      if (selectedTargets.length !== 1) return;
      onConfirm({ [selectedTargets[0]]: amount });
      return;
    }
    if (mode === 'two_targets') {
      if (selectedTargets.length !== 2) return;
      const perPlayer = Math.max(1, Math.floor(amount / 2));
      onConfirm({
        [selectedTargets[0]]: perPlayer,
        [selectedTargets[1]]: perPlayer,
      });
    }
  };

  const isReady =
    mode === 'free'
      ? remaining === 0
      : mode === 'single_target'
        ? selectedTargets.length === 1
        : selectedTargets.length === 2;

  const previewDrinkLabel = formatDrink(
    applyIntensity(
      drinkType === 'medio_vaso'
        ? { tragos: 0, mediosVasos: amount, chupitos: 0 }
        : drinkType === 'chupito'
          ? { tragos: 0, mediosVasos: 0, chupitos: amount }
          : { tragos: amount, mediosVasos: 0, chupitos: 0 },
      modoIntensidad
    )
  );

  return (
    <div className="space-y-4">
      {banner && (
        <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs font-bold text-amber-200 text-center">
          {banner}
        </div>
      )}

      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Reparto de bebida
        </div>
        <h2 className="text-2xl font-black text-zinc-100">{title}</h2>
        <p className="text-sm text-zinc-400">{subtitle}</p>
      </div>

      {/* Counter bar */}
      <div className="rounded-2xl bg-zinc-950 border border-zinc-800 px-4 py-3 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          {mode === 'free'
            ? 'Por repartir'
            : mode === 'two_targets'
              ? 'Selecciona 2 jugadores'
              : 'Selecciona 1 jugador'}
        </span>
        {mode === 'free' ? (
          <span
            className={`text-lg font-black ${
              remaining === 0 ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {remaining === 0 ? '¡Listo!' : `${remaining} × ${unitLabel}`}
          </span>
        ) : (
          <span className="text-sm font-black text-amber-300">
            {mode === 'two_targets'
              ? `${selectedTargets.length}/2 elegidos`
              : previewDrinkLabel}
          </span>
        )}
      </div>

      {/* Player Selector List */}
      <div className="space-y-2 max-h-[46dvh] overflow-y-auto pr-1">
        {players.map((p) => {
          const isSelf = p.id === modal.sourcePlayerId;

          if (mode === 'free') {
            const count = allocations[p.id] || 0;
            return (
              <div
                key={p.id}
                className={`rounded-2xl p-3 border flex items-center justify-between gap-2 transition ${
                  count > 0
                    ? 'bg-amber-500/10 border-amber-400/50'
                    : 'bg-zinc-950/80 border-zinc-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: p.colorFicha }}
                  />
                  <span className="font-bold text-sm text-zinc-100 truncate">
                    {p.nombre}
                    {isSelf && <span className="text-xs text-zinc-500 ml-1">(tú)</span>}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={count <= 0}
                    onClick={() => handleAdjust(p.id, -1)}
                    className="w-11 h-11 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-100 flex items-center justify-center active:scale-90 transition cursor-pointer"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="w-8 text-center font-black text-xl text-amber-300">{count}</span>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => handleAdjust(p.id, 1)}
                    className="w-11 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-30 text-zinc-950 flex items-center justify-center active:scale-90 transition cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          }

          const isPicked = selectedTargets.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleToggleTarget(p.id)}
              className={`w-full rounded-2xl p-3.5 border-2 flex items-center justify-between gap-3 transition active:scale-[0.98] cursor-pointer ${
                isPicked
                  ? 'bg-amber-500/15 border-amber-400 text-zinc-100'
                  : 'bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:border-zinc-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ backgroundColor: p.colorFicha }}
                />
                <span className="font-bold text-base truncate">
                  {p.nombre}
                  {isSelf && <span className="text-xs text-zinc-500 ml-1">(tú)</span>}
                </span>
              </div>
              <span
                className={`text-xs font-black px-2.5 py-1 rounded-lg ${
                  isPicked ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {isPicked
                  ? mode === 'two_targets'
                    ? `🍺 ${Math.floor(amount / 2)} tragos`
                    : 'Elegido'
                  : 'Elegir'}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!isReady}
        onClick={handleConfirm}
        className="w-full py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
      >
        <CheckCircle2 className="w-5 h-5" />
        CONFIRMAR REPARTO
      </button>
    </div>
  );
}
