import { useState } from 'react';
import { CheckCircle2, Minus, Plus, Sparkles } from 'lucide-react';
import { DRINK_PRESETS, PLAYER_COLORS } from '../data/boardData';
import { applyIntensity, formatDrink } from '../utils/drinkEngine';
import { DrinkIconByType } from './icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

export default function DistributeDrinksModal({
  gameState,
  modal,
  onConfirm,
  titleId,
  haptics,
  busy = false,
}) {
  const { players, modoIntensidad } = gameState;
  const drinkPreset = gameState.drinkPreset || 'clasico';
  const presetInfo = DRINK_PRESETS[drinkPreset] || DRINK_PRESETS.clasico;

  const {
    title,
    subtitle,
    drinkType = 'trago',
    amount = 1,
    mode = 'free',
    banner,
    alreadyScaled = false,
  } = modal;

  const [allocations, setAllocations] = useState({});
  const [selectedTargets, setSelectedTargets] = useState([]);

  const effectiveIconType =
    drinkType === 'chupito' && modoIntensidad === 'suave' ? 'medio_vaso' : drinkType;

  const unitInfo =
    drinkType === 'medio_vaso'
      ? presetInfo.units.mediosVasos
      : drinkType === 'chupito'
        ? modoIntensidad === 'suave'
          ? presetInfo.units.mediosVasos
          : presetInfo.units.chupitos
        : presetInfo.units.tragos;

  const totalAssigned = Object.values(allocations).reduce((acc, v) => acc + v, 0);
  const remaining = amount - totalAssigned;

  const handleAdjust = (playerId, delta) => {
    if (busy) return;
    haptics?.tap();
    setAllocations((prev) => {
      const assigned = Object.values(prev).reduce((acc, v) => acc + v, 0);
      const rem = amount - assigned;
      const current = prev[playerId] || 0;
      const nextVal = current + delta;
      if (nextVal < 0) return prev;
      if (delta > 0 && rem <= 0) return prev;
      return { ...prev, [playerId]: nextVal };
    });
  };

  const handleToggleTarget = (playerId) => {
    if (busy) return;
    haptics?.tap();
    if (mode === 'single_target') {
      setSelectedTargets([playerId]);
      return;
    }
    if (mode === 'two_targets') {
      setSelectedTargets((prev) => {
        if (prev.includes(playerId)) {
          return prev.filter((id) => id !== playerId);
        }
        if (prev.length < 2) {
          return [...prev, playerId];
        }
        return prev;
      });
    }
  };

  const handleConfirm = () => {
    if (busy) return;
    haptics?.confirm();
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
      const first = Math.ceil(amount / 2);
      const second = amount - first;
      onConfirm({
        [selectedTargets[0]]: first,
        [selectedTargets[1]]: second,
      });
    }
  };

  const isReady =
    mode === 'free'
      ? remaining === 0
      : mode === 'single_target'
        ? selectedTargets.length === 1
        : selectedTargets.length === 2;

  const rawPreviewDrink =
    drinkType === 'medio_vaso'
      ? { tragos: 0, mediosVasos: amount, chupitos: 0 }
      : drinkType === 'chupito'
        ? { tragos: 0, mediosVasos: 0, chupitos: amount }
        : { tragos: amount, mediosVasos: 0, chupitos: 0 };

  const effectivePreviewDrink = modal.unitDrink
    ? modal.unitDrink
    : alreadyScaled
      ? rawPreviewDrink
      : applyIntensity(rawPreviewDrink, modoIntensidad, {
          isRentOrCard: Boolean(modal.isRentOrCard),
          drinkPreset,
        });

  const previewDrinkLabel = formatDrink(effectivePreviewDrink, drinkPreset, {
    withEmoji: false,
  });

  const perTwoTargetLabel = formatDrink(
    { tragos: Math.max(1, Math.floor(amount / 2)), mediosVasos: 0, chupitos: 0 },
    drinkPreset,
    { withEmoji: false }
  );

  return (
    <div className="space-y-4">
      {banner && (
        <div className="rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 px-3 py-2 text-xs font-bold text-[#E5A93C] text-center">
          {banner}
        </div>
      )}

      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2D8A56]/15 border border-[#2D8A56]/40 text-[#2D8A56] text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reparto de bebida</span>
        </div>
        <h2
          id={titleId}
          className="font-display text-2xl font-extrabold text-[#F5F1E6] leading-tight"
        >
          {title}
        </h2>
        {subtitle && <p className="text-sm text-[#B5B1A4]">{subtitle}</p>}
      </div>

      {/* Counter bar */}
      <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.14)] px-4 py-3 flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#939083]">
          {mode === 'free'
            ? 'Por repartir'
            : mode === 'two_targets'
              ? 'Selecciona 2 jugadores'
              : 'Selecciona 1 jugador'}
        </span>
        {mode === 'free' ? (
          <span
            className={`font-display text-base font-extrabold flex items-center gap-1.5 tabular-nums ${
              remaining === 0 ? 'text-[#2D8A56]' : 'text-[#E5A93C]'
            }`}
          >
            {remaining === 0 ? (
              'Listo para repartir'
            ) : (
              <>
                <DrinkIconByType type={effectiveIconType} className="w-4 h-4" />
                <span>
                  {remaining} {remaining === 1 ? unitInfo.singular : unitInfo.plural}
                </span>
              </>
            )}
          </span>
        ) : (
          <span className="text-sm font-extrabold text-[#E5A93C] tabular-nums">
            {mode === 'two_targets'
              ? `${selectedTargets.length}/2 elegidos`
              : previewDrinkLabel}
          </span>
        )}
      </div>

      {/* Player Selector List */}
      <div className="space-y-2 max-h-[44dvh] overflow-y-auto pr-1">
        {players.map((p) => {
          const isSelf = p.id === modal.sourcePlayerId;

          if (mode === 'free') {
            const count = allocations[p.id] || 0;
            return (
              <div
                key={p.id}
                className={`rounded-2xl p-3 border flex items-center justify-between gap-2 transition ${
                  count > 0
                    ? 'bg-[#1E2621] border-[#E5A93C]/65'
                    : 'bg-[#0D110E] border-[rgba(236,231,218,0.10)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-xs font-extrabold shrink-0"
                    style={{
                      backgroundColor: p.colorFicha,
                      color: getTokenTextColor(p.colorFicha),
                    }}
                  >
                    {p.nombre.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="font-bold text-sm text-[#F5F1E6] truncate">
                    {p.nombre}
                    {isSelf && <span className="text-xs text-[#939083] ml-1">(tú)</span>}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy || count <= 0}
                    onClick={() => handleAdjust(p.id, -1)}
                    aria-label={`Quitar a ${p.nombre}`}
                    className="min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#1E2621] hover:bg-[#27312B] disabled:opacity-30 disabled:pointer-events-none border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] flex items-center justify-center transition cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-7 text-center font-display font-extrabold text-xl text-[#E5A93C] tabular-nums">
                    {count}
                  </span>
                  <button
                    type="button"
                    disabled={busy || remaining <= 0}
                    onClick={() => handleAdjust(p.id, 1)}
                    aria-label={`Asignar a ${p.nombre}`}
                    className="min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#E5A93C] hover:bg-[#eab555] disabled:opacity-30 disabled:pointer-events-none text-[#12100B] flex items-center justify-center transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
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
              disabled={busy}
              aria-pressed={isPicked}
              onClick={() => handleToggleTarget(p.id)}
              className={`w-full min-h-[52px] rounded-2xl p-3 border-2 flex items-center justify-between gap-3 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isPicked
                  ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                  : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:border-[rgba(236,231,218,0.25)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-xs font-extrabold shrink-0"
                  style={{
                    backgroundColor: p.colorFicha,
                    color: getTokenTextColor(p.colorFicha),
                  }}
                >
                  {p.nombre.slice(0, 2).toUpperCase()}
                </span>
                <span className="font-bold text-base truncate text-[#F5F1E6]">
                  {p.nombre}
                  {isSelf && <span className="text-xs text-[#939083] ml-1">(tú)</span>}
                </span>
              </div>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums shrink-0 ${
                  isPicked
                    ? 'bg-[#E5A93C] text-[#12100B]'
                    : 'bg-[#1E2621] text-[#B5B1A4]'
                }`}
              >
                {isPicked
                  ? mode === 'two_targets'
                    ? perTwoTargetLabel
                    : 'Elegido'
                  : 'Elegir'}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={busy || !isReady}
        onClick={handleConfirm}
        className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#2D8A56] hover:bg-[#349b62] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#F5F1E6] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
      >
        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
        <span>Repartir</span>
      </button>
    </div>
  );
}
