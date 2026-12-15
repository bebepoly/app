import { useMemo, useState } from 'react';
import {
  ShoppingBag,
  ArrowUpCircle,
  AlertOctagon,
  Receipt,
  Sparkles,
  CheckCircle2,
  XCircle,
  Gift,
} from 'lucide-react';
import { BOARD_TILES, UPGRADE_NAMES } from '../data/boardData';
import {
  applyIntensity,
  formatDrink,
  getPropertyBuyPoints,
} from '../utils/drinkEngine';
import { getPlayerById, getPlayerDrunkScore } from '../utils/gameEngine';
import DistributeDrinksModal from './DistributeDrinksModal';

export default function ResolutionModal({
  gameState,
  onResolveBuy,
  onResolveUpgrade,
  onResolveRent,
  onResolveTax,
  onResolveDistribute,
  onResolveCard,
  onDismissInfo,
}) {
  const modal = gameState.modalQueue?.[0];
  if (!modal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-700/80 shadow-2xl p-5 animate-pop-in my-auto">
        <ModalContent
          key={`${modal.kind}_${modal.tileId ?? ''}_${modal.card?.id ?? ''}_${gameState.modalQueue.length}`}
          gameState={gameState}
          modal={modal}
          onResolveBuy={onResolveBuy}
          onResolveUpgrade={onResolveUpgrade}
          onResolveRent={onResolveRent}
          onResolveTax={onResolveTax}
          onResolveDistribute={onResolveDistribute}
          onResolveCard={onResolveCard}
          onDismissInfo={onDismissInfo}
        />
      </div>
    </div>
  );
}

function ModalContent({
  gameState,
  modal,
  onResolveBuy,
  onResolveUpgrade,
  onResolveRent,
  onResolveTax,
  onResolveDistribute,
  onResolveCard,
  onDismissInfo,
}) {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];

  if (modal.kind === 'distribute') {
    return (
      <DistributeDrinksModal
        gameState={gameState}
        modal={modal}
        onConfirm={(allocations) => onResolveDistribute(modal, allocations)}
      />
    );
  }

  if (modal.kind === 'buy') {
    const tile = BOARD_TILES[modal.tileId];
    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}
        <TileHeader tile={tile} badge="Propiedad Libre" />

        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 text-center space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Coste de compra (Pagas bebiendo)
          </p>
          <p className="text-3xl font-black text-amber-300">{formatDrink(modal.drink)}</p>
        </div>

        <RentPreviewTable tile={tile} />

        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onResolveBuy(modal.tileId, modal.drink, true)}
            className="w-full py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            BEBER Y COMPRAR
          </button>
          <button
            type="button"
            onClick={() => onResolveBuy(modal.tileId, modal.drink, false)}
            className="w-full py-3 px-5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.98] text-zinc-300 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            Pasar (no comprar)
          </button>
        </div>
      </div>
    );
  }

  if (modal.kind === 'upgrade') {
    const tile = BOARD_TILES[modal.tileId];
    const nextName = UPGRADE_NAMES[modal.nextLevel];
    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}
        <TileHeader tile={tile} badge={`Tu propiedad · Nivel ${UPGRADE_NAMES[modal.currentLevel]}`} />

        <div className="rounded-2xl bg-zinc-950 border border-amber-500/30 p-4 text-center space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
            Mejorar a {nextName} {modal.nextLevel === 1 ? '🏠' : '🪩'}
          </p>
          <p className="text-3xl font-black text-amber-300">{formatDrink(modal.drink)}</p>
          <p className="text-xs text-zinc-400">
            Nuevo alquiler: <strong className="text-zinc-100">{tile.rent[modal.nextLevel]}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => onResolveUpgrade(modal.tileId, modal.nextLevel, modal.drink, true)}
            className="w-full py-4 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ArrowUpCircle className="w-5 h-5" />
            BEBER Y MEJORAR A {nextName.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => onResolveUpgrade(modal.tileId, modal.nextLevel, modal.drink, false)}
            className="w-full py-3 px-5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.98] text-zinc-300 font-bold text-sm transition cursor-pointer"
          >
            No mejorar ahora
          </button>
        </div>
      </div>
    );
  }

  if (modal.kind === 'rent') {
    const tile = BOARD_TILES[modal.tileId];
    const owner = getPlayerById(gameState, modal.ownerId);
    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}
        <TileHeader tile={tile} badge={`Propiedad de ${owner?.nombre}`} ownerColor={owner?.colorFicha} />

        <div className="rounded-2xl bg-rose-950/60 border-2 border-rose-500/60 p-4 text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-300">
            <AlertOctagon className="w-4 h-4" />
            ¡Toca pagar alquiler!
          </div>
          <p className="text-3xl font-black text-white">{formatDrink(modal.drink)}</p>
          <p className="text-xs text-rose-200/80">
            {currentPlayer.nombre} debe beber por caer en terreno de {owner?.nombre}.
          </p>
        </div>

        {modal.details?.length > 0 && (
          <ul className="rounded-2xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 space-y-1 text-xs text-zinc-400">
            {modal.details.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => onResolveRent(modal.tileId, modal.ownerId, modal.drink)}
          className="w-full py-4 px-5 rounded-2xl bg-rose-500 hover:bg-rose-400 active:scale-[0.98] text-white font-black text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5" />
          ¡BEBIDO! CONTINUAR
        </button>
      </div>
    );
  }

  if (modal.kind === 'tax') {
    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
            <Receipt className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-zinc-100">{modal.title}</h2>
          <p className="text-sm text-zinc-400">{modal.description}</p>
        </div>

        <div className="rounded-2xl bg-rose-950/50 border border-rose-500/40 p-4 text-center space-y-1">
          <p className="text-3xl font-black text-white">{formatDrink(modal.drink)}</p>
          <p className="text-xs font-bold text-emerald-400">
            +🅿️ {modal.potAdd} tragos al bote del Parking Gratuito
          </p>
        </div>

        <button
          type="button"
          onClick={() => onResolveTax(modal.tileId, modal.drink, modal.potAdd)}
          className="w-full py-4 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5" />
          ¡BEBIDO! CONTINUAR
        </button>
      </div>
    );
  }

  if (modal.kind === 'card') {
    return (
      <CardResolutionBody
        gameState={gameState}
        modal={modal}
        onResolve={(payload) => onResolveCard(modal, payload)}
      />
    );
  }

  // Generic info modal (jail stay, visiting, skipped turn, 3 doubles, etc.)
  const tile = modal.tileId != null ? BOARD_TILES[modal.tileId] : null;
  const accentClasses =
    modal.accent === 'rose'
      ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
      : modal.accent === 'emerald'
        ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
        : modal.accent === 'amber'
          ? 'border-amber-500/50 bg-amber-950/40 text-amber-200'
          : 'border-zinc-700 bg-zinc-950 text-zinc-200';

  return (
    <div className="space-y-4">
      {modal.banner && <Banner text={modal.banner} />}
      {tile && <TileHeader tile={tile} badge={`Casilla #${tile.id}`} />}
      <div className={`rounded-2xl border p-4 text-center space-y-2 ${accentClasses}`}>
        <h2 className="text-xl font-black">{modal.title}</h2>
        <p className="text-sm opacity-90">{modal.description}</p>
      </div>
      <button
        type="button"
        onClick={onDismissInfo}
        className="w-full py-4 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 font-black text-base transition cursor-pointer"
      >
        CONTINUAR
      </button>
    </div>
  );
}

function CardResolutionBody({ gameState, modal, onResolve }) {
  const { card, deck, banner } = modal;
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isHardcore = gameState.modoIntensidad === 'hardcore';
  const cardMult = isHardcore ? 2 : 1;

  // Interactive local states for special cards
  const [c5TargetId, setC5TargetId] = useState(
    gameState.players.find((p) => p.id !== currentPlayer.id)?.id || ''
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

  const [c8TargetId, setC8TargetId] = useState(leastDrunkPlayers[0]?.id || currentPlayer.id);

  // Precompute random free property for C12
  const randomFreePropertyId = useMemo(() => {
    if (card.effect !== 'CLAIM_RANDOM_FREE_PROPERTY') return null;
    const freeIds = Object.entries(gameState.propertyStates)
      .filter(([, prop]) => prop.ownerId === null)
      .map(([id]) => Number(id));
    if (freeIds.length === 0) return null;
    return freeIds[Math.floor(Math.random() * freeIds.length)];
  }, [card.effect, gameState.propertyStates]);

  const isSuerte = deck === 'suerte';

  // Computed helpers for display
  const c5Target = getPlayerById(gameState, c5TargetId);
  const c5TargetProps = c5Target?.propiedades || [];
  const chupitoDrink = applyIntensity(
    { tragos: 0, mediosVasos: 0, chupitos: 1 },
    gameState.modoIntensidad,
    { isRentOrCard: true }
  );
  const medioVasoCardDrink = applyIntensity(
    { tragos: 0, mediosVasos: 1, chupitos: 0 },
    gameState.modoIntensidad,
    { isRentOrCard: true }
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
    return {
      garitos,
      discotecas,
      total: (garitos * (card.garito || 2) + discotecas * (card.discoteca || 4)) * cardMult,
    };
  }, [currentPlayer.propiedades, gameState.propertyStates, card.garito, card.discoteca, cardMult]);

  // C10 cheapest property
  const cheapestPropTile = useMemo(() => {
    if (currentPlayer.propiedades.length === 0) return null;
    const sorted = [...currentPlayer.propiedades].sort(
      (a, b) => getPropertyBuyPoints(BOARD_TILES[a]) - getPropertyBuyPoints(BOARD_TILES[b])
    );
    return BOARD_TILES[sorted[0]];
  }, [currentPlayer.propiedades]);

  return (
    <div className="space-y-4">
      {banner && <Banner text={banner} />}

      {/* Card Visual */}
      <div
        className={`rounded-2xl p-5 border-2 text-center space-y-2.5 ${
          isSuerte
            ? 'bg-gradient-to-br from-amber-500/20 via-orange-600/15 to-zinc-950 border-amber-400'
            : 'bg-gradient-to-br from-sky-500/20 via-cyan-600/15 to-zinc-950 border-sky-400'
        }`}
      >
        <div className="flex items-center justify-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest ${
              isSuerte ? 'bg-amber-400 text-zinc-950' : 'bg-sky-400 text-zinc-950'
            }`}
          >
            {isSuerte ? '⚡ SUERTE' : '📦 CAJA DE COMUNIDAD'} · {card.id}
          </span>
          {isHardcore && (
            <span className="px-2 py-1 rounded-full bg-rose-500/30 border border-rose-400/50 text-rose-200 text-[10px] font-black uppercase">
              🔥 x2
            </span>
          )}
        </div>
        <h2 className="text-2xl font-black text-white">{card.title}</h2>
        <p className="text-sm text-zinc-200 leading-relaxed">{card.text}</p>
      </div>

      {/* Effect-specific UI */}
      {card.effect === 'DRINK_PER_PROPERTY' && (
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 text-center">
          <p className="text-xs text-zinc-400">
            Tienes <strong className="text-zinc-100">{currentPlayer.propiedades.length}</strong> propiedades
          </p>
          <p className="text-2xl font-black text-amber-300 mt-1">
            {currentPlayer.propiedades.length > 0
              ? `🍺 ${currentPlayer.propiedades.length * card.amount * cardMult} tragos`
              : '✨ ¡Te libras! 0 tragos'}
          </p>
        </div>
      )}

      {card.effect === 'DRINK_PER_UPGRADE' && (
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 text-center">
          <p className="text-xs text-zinc-400">
            {upgradeTotals.garitos} Garito(s) · {upgradeTotals.discotecas} Discoteca(s)
          </p>
          <p className="text-2xl font-black text-amber-300 mt-1">
            {upgradeTotals.total > 0 ? `🍺 ${upgradeTotals.total} tragos` : '✨ ¡Te libras! 0 tragos'}
          </p>
        </div>
      )}

      {card.effect === 'CHOICE_SKIP_OR_DRINK' && (
        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => onResolve({ choice: 'drink' })}
            className="w-full py-3.5 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-sm transition cursor-pointer"
          >
            🍺 Beber {card.drinkAmount * cardMult} tragos y librarme
          </button>
          <button
            type="button"
            onClick={() => onResolve({ choice: 'skip' })}
            className="w-full py-3.5 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-sm transition cursor-pointer"
          >
            🪪 Perder mi próximo turno
          </button>
        </div>
      )}

      {card.effect === 'INFO_RULE_OR_DRINK' && (
        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => onResolve({ choice: 'uber' })}
            className="w-full py-3.5 px-4 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 font-black text-sm transition cursor-pointer"
          >
            🚕 Hacer de Uber 1 ronda (auto +1 🍺 cuando beban)
          </button>
          <button
            type="button"
            onClick={() => onResolve({ choice: 'drink' })}
            className="w-full py-3.5 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-sm transition cursor-pointer"
          >
            🍺 Pagar {card.drinkAmount * cardMult} tragos ahora
          </button>
        </div>
      )}

      {card.effect === 'CHOICE_LOSE_PROP_OR_MEDIO_VASO' && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onResolve({ choice: 'drink' })}
            className="w-full py-3.5 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-sm transition cursor-pointer"
          >
            Beber {formatDrink(medioVasoCardDrink)} y quedarme mis locales
          </button>
          {cheapestPropTile ? (
            <button
              type="button"
              onClick={() => onResolve({ choice: 'lose_property' })}
              className="w-full py-3.5 px-4 rounded-2xl bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 text-rose-200 font-bold text-sm transition cursor-pointer"
            >
              🚫 Perder {cheapestPropTile.name} (tu más barata)
            </button>
          ) : (
            <p className="text-xs text-center text-zinc-500">
              No tienes propiedades que perder, toca beber.
            </p>
          )}
        </div>
      )}

      {card.effect === 'TARGET_CHUPITO_OR_PROPERTY' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              1. Elige jugador retado
            </label>
            <div className="grid grid-cols-2 gap-2">
              {gameState.players
                .filter((p) => p.id !== currentPlayer.id)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setC5TargetId(p.id);
                      setC5Action('drink');
                      setC5PropId(p.propiedades[0] != null ? String(p.propiedades[0]) : '');
                    }}
                    className={`p-2.5 rounded-xl border text-left text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                      c5TargetId === p.id
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.colorFicha }} />
                    <span className="truncate">{p.nombre}</span>
                  </button>
                ))}
            </div>
          </div>

          {c5Target && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                2. Decisión de {c5Target.nombre}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setC5Action('drink')}
                  className={`py-2.5 px-3 rounded-xl border font-bold text-xs cursor-pointer ${
                    c5Action === 'drink'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Acepta {formatDrink(chupitoDrink)}
                </button>
                <button
                  type="button"
                  disabled={c5TargetProps.length === 0}
                  onClick={() => {
                    setC5Action('cede');
                    if (!c5PropId && c5TargetProps[0] != null) setC5PropId(String(c5TargetProps[0]));
                  }}
                  className={`py-2.5 px-3 rounded-xl border font-bold text-xs cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    c5Action === 'cede'
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Se niega (cede local)
                </button>
              </div>

              {c5Action === 'cede' && c5TargetProps.length > 0 && (
                <select
                  value={c5PropId}
                  onChange={(e) => setC5PropId(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm font-bold text-zinc-100"
                >
                  {c5TargetProps.map((propId) => (
                    <option key={propId} value={propId}>
                      {BOARD_TILES[propId].name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!c5Target || (c5Action === 'cede' && !c5PropId)}
            onClick={() =>
              onResolve({
                targetId: c5TargetId,
                refusalPropertyId: c5Action === 'cede' ? Number(c5PropId) : null,
              })
            }
            className="w-full py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-base transition cursor-pointer"
          >
            CONFIRMAR RETO
          </button>
        </div>
      )}

      {card.effect === 'LEAST_DRUNK_PLAYER_DRINKS' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 space-y-2">
            <p className="text-xs font-bold text-zinc-400 text-center">
              {leastDrunkPlayers.length > 1
                ? 'Hay empate en los más sobrios. Elige quién bebe:'
                : 'Jugador que menos ha bebido:'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {leastDrunkPlayers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setC8TargetId(p.id)}
                  className={`px-3.5 py-2 rounded-xl border text-sm font-black flex items-center gap-2 cursor-pointer ${
                    c8TargetId === p.id
                      ? 'bg-amber-400 text-zinc-950 border-amber-300'
                      : 'bg-zinc-900 text-zinc-200 border-zinc-700'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.colorFicha }} />
                  {p.nombre} ({getPlayerDrunkScore(p)} pts)
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResolve({ targetId: c8TargetId })}
            className="w-full py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-base transition cursor-pointer"
          >
            🍺 BEBE {card.amount * cardMult} TRAGOS
          </button>
        </div>
      )}

      {card.effect === 'ALL_DRINK' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 space-y-2">
            <p className="text-xs font-bold text-zinc-400">
              ¿Quién fue el último en apoyar el vaso? (+{1 * cardMult} 🍺 extra, opcional)
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setC11LastPlayerId('')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  c11LastPlayerId === ''
                    ? 'bg-zinc-200 text-zinc-950 border-white'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                }`}
              >
                Nadie / Empate
              </button>
              {gameState.players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setC11LastPlayerId(p.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                    c11LastPlayerId === p.id
                      ? 'bg-amber-400 text-zinc-950 border-amber-300'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.colorFicha }} />
                  {p.nombre}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResolve({ lastPlayerId: c11LastPlayerId || null })}
            className="w-full py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-base transition cursor-pointer"
          >
            🍻 ¡BRINDIS HECHO!
          </button>
        </div>
      )}

      {card.effect === 'CLAIM_RANDOM_FREE_PROPERTY' && (
        <div className="space-y-3">
          {randomFreePropertyId !== null ? (
            <div className="rounded-2xl bg-emerald-950/50 border border-emerald-500/40 p-3.5 text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <Gift className="w-4 h-4" />
                Propiedad asignada gratis
              </div>
              <p className="text-lg font-black text-white">
                {BOARD_TILES[randomFreePropertyId].name}
              </p>
            </div>
          ) : (
            <p className="text-xs text-center text-zinc-400">
              No quedan propiedades libres en el tablero.
            </p>
          )}
          <button
            type="button"
            onClick={() => onResolve({ chosenPropertyId: randomFreePropertyId })}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-base transition cursor-pointer"
          >
            {randomFreePropertyId !== null ? '🎁 RECLAMAR PROPIEDAD' : 'CONTINUAR'}
          </button>
        </div>
      )}

      {/* Default single confirm button for non-choice cards */}
      {![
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
          onClick={() => onResolve({})}
          className="w-full py-4 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Sparkles className="w-5 h-5" />
          APLICAR TARJETA
        </button>
      )}
    </div>
  );
}

function Banner({ text }) {
  return (
    <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs font-bold text-amber-200 text-center">
      {text}
    </div>
  );
}

function TileHeader({ tile, badge, ownerColor }) {
  return (
    <div className="rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950">
      <div className="h-3 w-full" style={{ backgroundColor: tile.color }} />
      <div className="p-3.5 text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          {ownerColor && (
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ownerColor }} />
          )}
          {badge} · #{tile.id}
        </div>
        <h2 className="text-xl font-black text-zinc-100">{tile.name}</h2>
      </div>
    </div>
  );
}

function RentPreviewTable({ tile }) {
  if (tile.type === 'calle') {
    return (
      <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 text-xs space-y-1.5">
        <p className="font-bold uppercase tracking-wider text-zinc-500 text-[10px]">
          Alquileres de esta calle
        </p>
        <div className="flex justify-between">
          <span className="text-zinc-400">Base (x2 si monopolio):</span>
          <span className="font-bold text-zinc-200">{tile.rent[0]}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">🏠 Garito (Mejora: {tile.upgradeCost}):</span>
          <span className="font-bold text-zinc-200">{tile.rent[1]}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">🪩 Discoteca (Mejora: {tile.upgradeCost}):</span>
          <span className="font-bold text-amber-300">{tile.rent[2]}</span>
        </div>
      </div>
    );
  }
  if (tile.type === 'estacion') {
    return (
      <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 text-xs space-y-1">
        <p className="font-bold uppercase tracking-wider text-zinc-500 text-[10px]">
          Alquiler según estaciones
        </p>
        <div className="grid grid-cols-2 gap-1.5 text-zinc-300">
          <span>1 estación: <strong>1 trago</strong></span>
          <span>2 estaciones: <strong>2 tragos</strong></span>
          <span>3 estaciones: <strong>4 tragos</strong></span>
          <span>4 estaciones: <strong className="text-amber-300">1 Chupito</strong></span>
        </div>
      </div>
    );
  }
  if (tile.type === 'servicio') {
    return (
      <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 text-xs text-zinc-300">
        {tile.actionText}
      </div>
    );
  }
  return null;
}
