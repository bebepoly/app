import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Gift,
  Package,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BOARD_TILES, PLAYER_COLORS, UPGRADE_NAMES } from '../../data/boardData';
import { getCardEffectiveDetails } from '../../data/cardsData';
import {
  applyIntensity,
  formatDrink,
  getPropertyBuyPoints,
  scaleCardTragos,
} from '../../utils/drinkEngine';
import { getPlayerById, getPlayerDrunkScore } from '../../utils/gameEngine';
import { SuddenDeathIcon, UberCarIcon } from '../icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function formatPlural(count, singular, plural) {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export default function CardModalBody({
  gameState,
  modal,
  onResolve,
  onChooseC5Target,
  isOnlineRoom = false,
  myPlayerId = null,
  busy = false,
  titleId,
  haptics,
}) {
  const { card, deck, banner } = modal;
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const intensity = gameState.modoIntensidad || 'normal';
  const drinkPreset = gameState.drinkPreset || 'clasico';
  const isSuerte = deck === 'suerte';

  const effective = useMemo(
    () => getCardEffectiveDetails(card, intensity, drinkPreset),
    [card, intensity, drinkPreset]
  );

  // Strip any leading emoji from cardsData badgeText so UI uses pure SVG icons
  const cleanBadgeText = useMemo(() => {
    if (!effective.scales || !effective.badgeText) return '';
    return effective.badgeText.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  }, [effective]);

  // Interactive local states for special cards
  const [c5TargetId, setC5TargetId] = useState(
    () => gameState.players.find((p) => p.id !== currentPlayer.id)?.id || ''
  );
  const [c5Action, setC5Action] = useState('drink');
  const [c5PropId, setC5PropId] = useState('');
  const [c11LastPlayerId, setC11LastPlayerId] = useState('');

  // Precompute least drunk players for C8
  const leastDrunkPlayers = useMemo(() => {
    const scores = gameState.players.map((p) => ({
      player: p,
      score: getPlayerDrunkScore(p),
    }));
    const minScore = Math.min(...scores.map((s) => s.score));
    return scores.filter((s) => s.score === minScore).map((s) => s.player);
  }, [gameState.players]);

  const [c8TargetId, setC8TargetId] = useState(
    () => leastDrunkPlayers[0]?.id || currentPlayer.id
  );

  // C12: read deterministic chosenPropertyId prepared by gameEngine (NEVER Math.random in render)
  const chosenPropertyId = modal.chosenPropertyId ?? null;
  const chosenPropertyTile =
    chosenPropertyId !== null ? BOARD_TILES[chosenPropertyId] || null : null;

  const c5Target = getPlayerById(gameState, c5TargetId);
  const c5TargetProps = c5Target?.propiedades || [];

  const chupitoDrink = applyIntensity(
    { tragos: 0, mediosVasos: 0, chupitos: 1 },
    intensity,
    { isRentOrCard: true, drinkPreset }
  );
  const medioVasoCardDrink = applyIntensity(
    { tragos: 0, mediosVasos: 1, chupitos: 0 },
    intensity,
    { isRentOrCard: true, drinkPreset }
  );

  // C6 upgrades count
  const upgradeTotals = useMemo(() => {
    let garitos = 0;
    let discotecas = 0;
    for (const id of currentPlayer.propiedades) {
      const lvl = gameState.propertyStates[id]?.level || 0;
      if (lvl === 1) garitos += 1;
      if (lvl === 2) discotecas += 1;
    }
    const rawTotal = garitos * (card.garito || 2) + discotecas * (card.discoteca || 4);
    return { garitos, discotecas, rawTotal };
  }, [currentPlayer.propiedades, gameState.propertyStates, card.garito, card.discoteca]);

  // C10 cheapest property
  const cheapestPropTile = useMemo(() => {
    if (currentPlayer.propiedades.length === 0) return null;
    const sorted = [...currentPlayer.propiedades].sort(
      (a, b) => getPropertyBuyPoints(BOARD_TILES[a]) - getPropertyBuyPoints(BOARD_TILES[b])
    );
    return BOARD_TILES[sorted[0]];
  }, [currentPlayer.propiedades]);

  const perPropLabel = formatDrink(
    {
      tragos: scaleCardTragos(currentPlayer.propiedades.length * (card.amount || 1), intensity, drinkPreset),
      mediosVasos: 0,
      chupitos: 0,
    },
    drinkPreset,
    { withEmoji: false }
  );

  const upgradeDrinkLabel = formatDrink(
    {
      tragos: scaleCardTragos(upgradeTotals.rawTotal, intensity, drinkPreset),
      mediosVasos: 0,
      chupitos: 0,
    },
    drinkPreset,
    { withEmoji: false }
  );

  const skipDrinkLabel = formatDrink(
    {
      tragos: scaleCardTragos(card.drinkAmount || 3, intensity, drinkPreset),
      mediosVasos: 0,
      chupitos: 0,
    },
    drinkPreset,
    { withEmoji: false }
  );

  const uberPayDrinkLabel = formatDrink(
    {
      tragos: scaleCardTragos(card.drinkAmount || 4, intensity, drinkPreset),
      mediosVasos: 0,
      chupitos: 0,
    },
    drinkPreset,
    { withEmoji: false }
  );

  const leastDrunkDrinkLabel = formatDrink(
    {
      tragos: scaleCardTragos(card.amount || 3, intensity, drinkPreset),
      mediosVasos: 0,
      chupitos: 0,
    },
    drinkPreset,
    { withEmoji: false }
  );

  const extraAllDrinkLabel = formatDrink(
    {
      tragos: scaleCardTragos(1, intensity, drinkPreset),
      mediosVasos: 0,
      chupitos: 0,
    },
    drinkPreset,
    { withEmoji: false }
  );

  const deckColor = isSuerte ? '#D97736' : '#3E8EDE';

  return (
    <div className="space-y-4">
      {banner && (
        <div className="rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 px-3 py-2 text-xs font-bold text-[#E5A93C] text-center">
          {banner}
        </div>
      )}

      {/* Card Visual — Tapete Nocturno (solid card, top deck band, zero gradients) */}
      <div
        className="rounded-2xl overflow-hidden border-2 bg-[#0D110E]"
        style={{ borderColor: deckColor }}
      >
        <div className="h-2.5 w-full" style={{ backgroundColor: deckColor }} />
        <div className="p-5 text-center space-y-2.5">
          <h2
            id={titleId}
            className="font-display text-2xl font-extrabold text-[#F5F1E6] leading-tight"
          >
            {card.title}
          </h2>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider text-[#12100B]"
              style={{ backgroundColor: deckColor }}
            >
              {isSuerte ? (
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Package className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isSuerte ? 'Suerte' : 'Caja de Comunidad'} · {card.id}
              </span>
            </span>

            {effective.scales && cleanBadgeText && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                  intensity === 'hardcore'
                    ? 'bg-[#E05252]/15 border-[#E05252]/45 text-[#E05252]'
                    : 'bg-[#2D8A56]/15 border-[#2D8A56]/45 text-[#2D8A56]'
                }`}
              >
                {intensity === 'hardcore' ? (
                  <SuddenDeathIcon className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{cleanBadgeText}</span>
              </span>
            )}
          </div>

          <p className="text-sm text-[#B5B1A4] leading-relaxed">
            {effective.effectiveSummary}
          </p>
        </div>
      </div>

      {/* Effect-specific UI */}
      {card.effect === 'PARTY_CHALLENGE' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#1A1525] border-2 border-[#9D7CE8]/55 p-4 text-center space-y-2.5">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#9D7CE8]/25 border border-[#9D7CE8]/55 text-[11px] font-extrabold uppercase tracking-wider text-[#EDE9FE]">
                ⚡ RETO DE PREVIA
              </span>
              {card.category && (
                <span className="px-2.5 py-1 rounded-full bg-[#E5A93C]/20 border border-[#E5A93C]/45 text-[11px] font-bold text-[#FDE68A]">
                  {card.category}
                </span>
              )}
            </div>
            <p className="text-base sm:text-lg font-bold text-[#F5F1E6] leading-snug">
              {card.text}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                haptics?.confirm();
                onResolve({ choice: 'complete_challenge' });
              }}
              className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-[#2D8A56] hover:bg-[#349b62] disabled:opacity-50 text-[#F5F1E6] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
            >
              ✅ Reto cumplido
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                haptics?.penalty();
                onResolve({ choice: 'drink_fallback' });
              }}
              className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-[#E05252] hover:bg-[#e56565] disabled:opacity-50 text-[#F5F1E6] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
            >
              🍺 Paso / Fallé — Bebo {effective.fallbackText}
            </button>
          </div>
        </div>
      )}

      {card.effect === 'DRINK_PER_PROPERTY' && (
        <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-4 text-center space-y-1">
          <p className="text-xs text-[#B5B1A4] tabular-nums">
            Tienes <strong className="text-[#F5F1E6]">{currentPlayer.propiedades.length}</strong>{' '}
            {currentPlayer.propiedades.length === 1 ? 'propiedad' : 'propiedades'}
          </p>
          <p className="font-display text-2xl font-extrabold text-[#E5A93C] tabular-nums">
            {currentPlayer.propiedades.length > 0 ? perPropLabel : 'Te libras (0)'}
          </p>
        </div>
      )}

      {card.effect === 'DRINK_PER_UPGRADE' && (
        <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-4 text-center space-y-1">
          <p className="text-xs text-[#B5B1A4] tabular-nums">
            {formatPlural(upgradeTotals.garitos, 'garito', 'garitos')} ·{' '}
            {formatPlural(upgradeTotals.discotecas, 'discoteca', 'discotecas')}
          </p>
          <p className="font-display text-2xl font-extrabold text-[#E5A93C] tabular-nums">
            {upgradeTotals.rawTotal > 0 ? upgradeDrinkLabel : 'Te libras (0)'}
          </p>
        </div>
      )}

      {card.effect === 'CHOICE_SKIP_OR_DRINK' && (
        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => {
              haptics?.penalty();
              onResolve({ choice: 'drink' });
            }}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-bold text-sm transition cursor-pointer"
          >
            Beber {skipDrinkLabel} y librarme
          </button>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              onResolve({ choice: 'skip' });
            }}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] font-bold text-sm transition cursor-pointer"
          >
            Perder mi próximo turno
          </button>
        </div>
      )}

      {card.effect === 'INFO_RULE_OR_DRINK' && (
        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => {
              haptics?.confirm();
              onResolve({ choice: 'uber' });
            }}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#3E8EDE] hover:bg-[#519ce6] text-[#12100B] font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <UberCarIcon className="w-4 h-4" />
            <span>Hacer de Uber 1 ronda (hasta tu próximo turno)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics?.penalty();
              onResolve({ choice: 'drink' });
            }}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-extrabold text-sm transition cursor-pointer"
          >
            Pagar {uberPayDrinkLabel} ahora
          </button>
        </div>
      )}

      {card.effect === 'CHOICE_LOSE_PROP_OR_MEDIO_VASO' && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              haptics?.penalty();
              onResolve({ choice: 'drink' });
            }}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-extrabold text-sm transition cursor-pointer"
          >
            Beber {formatDrink(medioVasoCardDrink, drinkPreset, { withEmoji: false })} y conservar locales
          </button>
          {cheapestPropTile ? (
            <button
              type="button"
              onClick={() => {
                haptics?.penalty();
                onResolve({ choice: 'lose_property' });
              }}
              className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#E05252]/15 border border-[#E05252]/55 hover:bg-[#E05252]/25 text-[#F5F1E6] font-bold text-sm transition cursor-pointer"
            >
              Perder {cheapestPropTile.name} (tu más barata)
            </button>
          ) : (
            <p className="text-xs text-center text-[#939083]">
              No tienes propiedades que perder; toca beber.
            </p>
          )}
        </div>
      )}

      {card.effect === 'TARGET_CHUPITO_OR_PROPERTY' && (() => {
        const chupitoLabel = formatDrink(chupitoDrink, drinkPreset, { withEmoji: false });

        if (isOnlineRoom && !modal.awaitingTargetPlayerId) {
          const rivals = gameState.players.filter(
            (p) => p.id !== currentPlayer.id && p.id !== gameState.abandonedPlayerId
          );
          return (
            <div className="space-y-3.5">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
                  1. Elige jugador retado
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {rivals.map((p) => {
                    const selected = c5TargetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={busy}
                        onClick={() => {
                          haptics?.tap();
                          setC5TargetId(p.id);
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-sm font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-50 ${
                          selected
                            ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                            : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:border-[rgba(236,231,218,0.22)]'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[10px] font-extrabold shrink-0"
                          style={{
                            backgroundColor: p.colorFicha,
                            color: getTokenTextColor(p.colorFicha),
                          }}
                        >
                          {p.nombre.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="truncate">{p.nombre}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={!c5Target || busy}
                onClick={() => {
                  haptics?.confirm();
                  onChooseC5Target?.(c5TargetId);
                }}
                className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#12100B] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
              >
                {c5Target ? `Enviar reto a ${c5Target.nombre}` : 'Elige un jugador'}
              </button>
            </div>
          );
        }

        if (isOnlineRoom && modal.awaitingTargetPlayerId) {
          const challenger = getPlayerById(gameState, modal.playerId ?? currentPlayer.id);
          const targetPlayer = getPlayerById(gameState, modal.awaitingTargetPlayerId);

          if (modal.awaitingTargetPlayerId !== myPlayerId) {
            return (
              <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.14)] p-4 text-center text-xs font-semibold text-[#B5B1A4]">
                Esperando respuesta de{' '}
                <strong className="text-[#F5F1E6]">{targetPlayer?.nombre || 'otro jugador'}</strong>...
              </div>
            );
          }

          const myProps = targetPlayer?.propiedades || [];
          const effectiveCedeId =
            c5PropId && myProps.some((id) => String(id) === String(c5PropId))
              ? String(c5PropId)
              : myProps[0] != null
                ? String(myProps[0])
                : '';

          return (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-[#0D110E] border border-[#E5A93C]/45 p-4 text-center space-y-1">
                <p className="text-sm font-bold text-[#F5F1E6]">
                  <span style={{ color: challenger?.colorFicha || '#E5A93C' }}>
                    {challenger?.nombre || 'Un rival'}
                  </span>{' '}
                  te reta a beber {chupitoLabel}
                </p>
                <p className="text-xs text-[#B5B1A4]">
                  Elige si aceptas el trago o cedes una de tus propiedades.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  haptics?.penalty();
                  onResolve({
                    targetId: myPlayerId,
                    targetAcceptedDrink: true,
                    refusalPropertyId: null,
                  });
                }}
                className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#2D8A56] hover:bg-[#349b62] disabled:opacity-50 text-[#F5F1E6] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
              >
                Beber {chupitoLabel}
              </button>

              {myProps.length > 0 && (
                <div className="space-y-2.5 pt-1 border-t border-[rgba(236,231,218,0.10)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
                    O elige qué propiedad ceder
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {myProps.map((propId) => {
                      const propTile = BOARD_TILES[propId];
                      const lvl = gameState.propertyStates[propId]?.level || 0;
                      const isPropPicked = String(propId) === effectiveCedeId;
                      return (
                        <button
                          key={propId}
                          type="button"
                          aria-pressed={isPropPicked}
                          disabled={busy}
                          onClick={() => {
                            haptics?.tap();
                            setC5PropId(String(propId));
                          }}
                          className={`min-h-[44px] w-full px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                            isPropPicked
                              ? 'bg-[#1E2621] border-[#E05252] text-[#F5F1E6]'
                              : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-sm shrink-0"
                              style={{ backgroundColor: propTile.color }}
                            />
                            <span className="truncate">{propTile.name}</span>
                          </span>
                          {propTile.type === 'calle' && lvl > 0 && (
                            <span className="text-[11px] text-[#E5A93C] shrink-0">
                              {UPGRADE_NAMES[lvl]}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!effectiveCedeId || busy}
                    onClick={() => {
                      haptics?.confirm();
                      onResolve({
                        targetId: myPlayerId,
                        targetAcceptedDrink: false,
                        refusalPropertyId: Number(effectiveCedeId),
                      });
                    }}
                    className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#E05252] hover:bg-[#e56565] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#F5F1E6] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
                  >
                    Ceder propiedad
                  </button>
                </div>
              )}
            </div>
          );
        }

        return (
        <div className="space-y-3.5">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
              1. Elige jugador retado
            </p>
            <div className="grid grid-cols-2 gap-2">
              {gameState.players
                .filter((p) => p.id !== currentPlayer.id)
                .map((p) => {
                  const selected = c5TargetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        haptics?.tap();
                        setC5TargetId(p.id);
                        setC5Action('drink');
                        setC5PropId(p.propiedades[0] != null ? String(p.propiedades[0]) : '');
                      }}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                        selected
                          ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                          : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:border-[rgba(236,231,218,0.22)]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[10px] font-extrabold shrink-0"
                        style={{
                          backgroundColor: p.colorFicha,
                          color: getTokenTextColor(p.colorFicha),
                        }}
                      >
                        {p.nombre.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate">{p.nombre}</span>
                    </button>
                  );
                })}
            </div>
          </div>

          {c5Target && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B5B1A4]">
                2. Decisión de {c5Target.nombre}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={c5Action === 'drink'}
                  onClick={() => {
                    haptics?.tap();
                    setC5Action('drink');
                  }}
                  className={`min-h-[44px] py-2.5 px-3 rounded-xl border font-bold text-xs cursor-pointer transition ${
                    c5Action === 'drink'
                      ? 'bg-[#2D8A56]/20 border-[#2D8A56] text-[#F5F1E6]'
                      : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                  }`}
                >
                  Acepta {chupitoLabel}
                </button>
                <button
                  type="button"
                  aria-pressed={c5Action === 'cede'}
                  disabled={c5TargetProps.length === 0}
                  onClick={() => {
                    haptics?.tap();
                    setC5Action('cede');
                    if (!c5PropId && c5TargetProps[0] != null) {
                      setC5PropId(String(c5TargetProps[0]));
                    }
                  }}
                  className={`min-h-[44px] py-2.5 px-3 rounded-xl border font-bold text-xs cursor-pointer transition disabled:opacity-35 disabled:cursor-not-allowed ${
                    c5Action === 'cede'
                      ? 'bg-[#E05252]/20 border-[#E05252] text-[#F5F1E6]'
                      : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                  }`}
                >
                  Se niega (cede local)
                </button>
              </div>

              {/* Tactile Property Selector (replaces <select>) */}
              {c5Action === 'cede' && c5TargetProps.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
                    Elige qué propiedad cede
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {c5TargetProps.map((propId) => {
                      const propTile = BOARD_TILES[propId];
                      const lvl = gameState.propertyStates[propId]?.level || 0;
                      const isPropPicked = String(propId) === String(c5PropId);
                      return (
                        <button
                          key={propId}
                          type="button"
                          aria-pressed={isPropPicked}
                          onClick={() => {
                            haptics?.tap();
                            setC5PropId(String(propId));
                          }}
                          className={`min-h-[44px] w-full px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                            isPropPicked
                              ? 'bg-[#1E2621] border-[#E05252] text-[#F5F1E6]'
                              : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-sm shrink-0"
                              style={{ backgroundColor: propTile.color }}
                            />
                            <span className="truncate">{propTile.name}</span>
                          </span>
                          {propTile.type === 'calle' && lvl > 0 && (
                            <span className="text-[11px] text-[#E5A93C] shrink-0">
                              {UPGRADE_NAMES[lvl]}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!c5Target || (c5Action === 'cede' && !c5PropId)}
            onClick={() => {
              haptics?.confirm();
              onResolve({
                targetId: c5TargetId,
                refusalPropertyId: c5Action === 'cede' ? Number(c5PropId) : null,
              });
            }}
            className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#12100B] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
          >
            Confirmar reto
          </button>
        </div>
        );
      })()}

      {card.effect === 'LEAST_DRUNK_PLAYER_DRINKS' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 space-y-2.5">
            <p className="text-xs font-bold text-[#B5B1A4] text-center">
              {leastDrunkPlayers.length > 1
                ? 'Hay empate en los más sobrios. Elige quién bebe:'
                : 'Jugador que menos ha bebido:'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {leastDrunkPlayers.map((p) => {
                const selected = c8TargetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      haptics?.tap();
                      setC8TargetId(p.id);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 cursor-pointer transition tabular-nums ${
                      selected
                        ? 'bg-[#E5A93C] text-[#12100B] border-[#E5A93C]'
                        : 'bg-[#151B17] text-[#F5F1E6] border-[rgba(236,231,218,0.14)] hover:bg-[#1E2621]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-md inline-flex items-center justify-center text-[10px] font-extrabold shrink-0"
                      style={{
                        backgroundColor: p.colorFicha,
                        color: getTokenTextColor(p.colorFicha),
                      }}
                    >
                      {p.nombre.slice(0, 1).toUpperCase()}
                    </span>
                    <span>
                      {p.nombre} ({getPlayerDrunkScore(p)} pts)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics?.confirm();
              onResolve({ targetId: c8TargetId });
            }}
            className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-display font-extrabold text-base transition cursor-pointer"
          >
            Bebe {leastDrunkDrinkLabel}
          </button>
        </div>
      )}

      {card.effect === 'ALL_DRINK' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 space-y-2.5">
            <p className="text-xs font-bold text-[#B5B1A4]">
              ¿Quién fue el último en apoyar el vaso? (+{extraAllDrinkLabel} extra, opcional)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={c11LastPlayerId === ''}
                onClick={() => {
                  haptics?.tap();
                  setC11LastPlayerId('');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition ${
                  c11LastPlayerId === ''
                    ? 'bg-[#F5F1E6] text-[#12100B] border-[#F5F1E6]'
                    : 'bg-[#151B17] text-[#B5B1A4] border-[rgba(236,231,218,0.12)] hover:bg-[#1E2621]'
                }`}
              >
                Nadie / Empate
              </button>
              {gameState.players.map((p) => {
                const selected = c11LastPlayerId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      haptics?.tap();
                      setC11LastPlayerId(p.id);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 cursor-pointer transition ${
                      selected
                        ? 'bg-[#E5A93C] text-[#12100B] border-[#E5A93C]'
                        : 'bg-[#151B17] text-[#F5F1E6] border-[rgba(236,231,218,0.12)] hover:bg-[#1E2621]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-md inline-flex items-center justify-center text-[10px] font-extrabold shrink-0"
                      style={{
                        backgroundColor: p.colorFicha,
                        color: getTokenTextColor(p.colorFicha),
                      }}
                    >
                      {p.nombre.slice(0, 1).toUpperCase()}
                    </span>
                    <span>{p.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics?.confirm();
              onResolve({ lastPlayerId: c11LastPlayerId || null });
            }}
            className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            <span>Brindis hecho</span>
          </button>
        </div>
      )}

      {card.effect === 'CLAIM_RANDOM_FREE_PROPERTY' && (
        <div className="space-y-3">
          {chosenPropertyTile ? (
            <div className="rounded-2xl overflow-hidden bg-[#0D110E] border border-[#2D8A56]/50">
              <div
                className="h-2.5 w-full"
                style={{ backgroundColor: chosenPropertyTile.color }}
              />
              <div className="p-4 text-center space-y-1">
                <p className="font-display text-lg font-extrabold text-[#F5F1E6]">
                  {chosenPropertyTile.name}
                </p>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D8A56]">
                  <Gift className="w-4 h-4" aria-hidden="true" />
                  <span>Propiedad asignada gratis</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-center text-[#939083]">
              No quedan propiedades libres en el tablero.
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              haptics?.confirm();
              onResolve({ chosenPropertyId });
            }}
            className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[#2D8A56] hover:bg-[#349b62] text-[#F5F1E6] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Gift className="w-5 h-5" aria-hidden="true" />
            <span>{chosenPropertyTile ? 'Reclamar propiedad' : 'Continuar'}</span>
          </button>
        </div>
      )}

      {/* Default single confirm button for non-choice cards */}
      {![
        'PARTY_CHALLENGE',
        'CHOICE_SKIP_OR_DRINK',
        'INFO_RULE_OR_DRINK',
        'CHOICE_LOSE_PROP_OR_MEDIO_VASO',
        'TARGET_CHUPITO_OR_PROPERTY',
        'LEAST_DRUNK_PLAYER_DRINKS',
        'ALL_DRINK',
        'CLAIM_RANDOM_FREE_PROPERTY',
      ].includes(card.effect) && (
        <button
          type="button"
          onClick={() => {
            haptics?.confirm();
            onResolve({});
          }}
          className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span>Aplicar tarjeta</span>
        </button>
      )}
    </div>
  );
}
