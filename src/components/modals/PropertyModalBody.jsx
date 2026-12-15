import {
  AlertOctagon,
  ArrowUpCircle,
  CheckCircle2,
  Disc3,
  Home,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import {
  BOARD_TILES,
  COLOR_GROUP_LABELS,
  PLAYER_COLORS,
  TILE_TYPE_LABELS,
  UPGRADE_NAMES,
} from '../../data/boardData';
import { formatDrink, formatTileDrink } from '../../utils/drinkEngine';
import { getPlayerById } from '../../utils/gameEngine';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function formatPlural(count, singular, plural) {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function PropertyDeedHeader({ tile, badge, owner, titleId }) {
  const categoryLabel = tile.group
    ? COLOR_GROUP_LABELS[tile.group]
    : TILE_TYPE_LABELS[tile.type] || tile.type;

  return (
    <div className="rounded-2xl overflow-hidden border border-[rgba(236,231,218,0.16)] bg-[#0D110E]">
      <div className="h-3 w-full" style={{ backgroundColor: tile.color }} />
      <div className="p-4 text-center space-y-1.5">
        <h2
          id={titleId}
          className="font-display text-xl font-extrabold text-[#F5F1E6] leading-tight"
        >
          {tile.name}
        </h2>
        <div className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#B5B1A4] tabular-nums flex-wrap">
          {owner && (
            <span
              className="w-4 h-4 rounded-sm inline-flex items-center justify-center text-[9px] font-extrabold shrink-0"
              style={{
                backgroundColor: owner.colorFicha,
                color: getTokenTextColor(owner.colorFicha),
              }}
            >
              {owner.nombre.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span>
            #{tile.id} · {categoryLabel} · {badge}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RentPreviewTable({ tile, intensity = 'normal', drinkPreset = 'clasico' }) {
  if (tile.type === 'calle' && Array.isArray(tile.rent)) {
    const upgradeCostLabel = formatTileDrink(tile.upgradeCost, intensity, drinkPreset, {
      isRentOrCard: false,
      withEmoji: false,
    });

    return (
      <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 text-xs space-y-2">
        <p className="font-bold uppercase tracking-wider text-[#939083] text-[10px]">
          Alquileres de esta escritura
        </p>
        <div className="space-y-1.5">
          {tile.rent.map((rentVal, idx) => {
            const rentLabel = formatTileDrink(rentVal, intensity, drinkPreset, {
              isRentOrCard: true,
              withEmoji: false,
            });
            const label =
              idx === 0
                ? 'Base (x2 con monopolio)'
                : idx === 1
                  ? `${formatPlural(1, 'garito', 'garitos')} (mejora: ${upgradeCostLabel})`
                  : `${formatPlural(1, 'discoteca', 'discotecas')} (mejora: ${upgradeCostLabel})`;
            return (
              <div key={idx} className="flex items-center justify-between gap-2">
                <span className="text-[#B5B1A4]">{label}</span>
                <span
                  className={`font-bold tabular-nums shrink-0 ${
                    idx === 2 ? 'text-[#E5A93C]' : 'text-[#F5F1E6]'
                  }`}
                >
                  {rentLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tile.type === 'estacion' && Array.isArray(tile.rent)) {
    return (
      <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 text-xs space-y-2">
        <p className="font-bold uppercase tracking-wider text-[#939083] text-[10px]">
          Alquiler según estaciones en propiedad
        </p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          {tile.rent.map((rentVal, idx) => (
            <div key={idx} className="flex items-center justify-between gap-1">
              <span className="text-[#B5B1A4]">
                {formatPlural(idx + 1, 'estación', 'estaciones')}
              </span>
              <span
                className={`font-bold tabular-nums ${
                  idx === tile.rent.length - 1 ? 'text-[#E5A93C]' : 'text-[#F5F1E6]'
                }`}
              >
                {formatTileDrink(rentVal, intensity, drinkPreset, {
                  isRentOrCard: true,
                  withEmoji: false,
                })}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tile.type === 'servicio') {
    return (
      <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 text-xs text-[#B5B1A4] leading-relaxed">
        {tile.actionText}
        {intensity === 'hardcore' ? ' (x2 en modo Hardcore).' : '.'}
      </div>
    );
  }

  return null;
}

export default function PropertyModalBody({
  gameState,
  modal,
  onResolveBuy,
  onResolveUpgrade,
  onResolveRent,
  titleId,
  haptics,
}) {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const intensity = gameState.modoIntensidad || 'normal';
  const drinkPreset = gameState.drinkPreset || 'clasico';
  const tile = BOARD_TILES[modal.tileId];

  if (modal.kind === 'buy') {
    const buyLabel = formatDrink(modal.drink, drinkPreset, { withEmoji: false });

    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}
        <PropertyDeedHeader tile={tile} badge="Propiedad libre" titleId={titleId} />

        <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.14)] p-4 text-center space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
            Coste de compra (pagas bebiendo)
          </p>
          <p className="font-display text-3xl font-extrabold text-[#E5A93C] tabular-nums">
            {buyLabel}
          </p>
        </div>

        <RentPreviewTable tile={tile} intensity={intensity} drinkPreset={drinkPreset} />

        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              haptics?.confirm();
              onResolveBuy(modal.tileId, modal.drink, true);
            }}
            className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#2D8A56] hover:bg-[#349b62] text-[#F5F1E6] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            <span>Beber y comprar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              onResolveBuy(modal.tileId, modal.drink, false);
            }}
            className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <XCircle className="w-4 h-4" aria-hidden="true" />
            <span>Pasar (no comprar)</span>
          </button>
        </div>
      </div>
    );
  }

  if (modal.kind === 'upgrade') {
    const nextName = UPGRADE_NAMES[modal.nextLevel];
    const upgradeCostLabel = formatDrink(modal.drink, drinkPreset, { withEmoji: false });
    const nextRentLabel = formatTileDrink(tile.rent[modal.nextLevel], intensity, drinkPreset, {
      isRentOrCard: true,
      withEmoji: false,
    });

    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}
        <PropertyDeedHeader
          tile={tile}
          badge={`Tu propiedad · ${UPGRADE_NAMES[modal.currentLevel]}`}
          owner={currentPlayer}
          titleId={titleId}
        />

        <div className="rounded-2xl bg-[#0D110E] border border-[#E5A93C]/40 p-4 text-center space-y-1.5">
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E5A93C]">
            {modal.nextLevel === 1 ? (
              <Home className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Disc3 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Mejorar a {nextName}</span>
          </div>
          <p className="font-display text-3xl font-extrabold text-[#E5A93C] tabular-nums">
            {upgradeCostLabel}
          </p>
          <p className="text-xs text-[#B5B1A4] tabular-nums">
            Nuevo alquiler: <strong className="text-[#F5F1E6]">{nextRentLabel}</strong>
          </p>
        </div>

        <RentPreviewTable tile={tile} intensity={intensity} drinkPreset={drinkPreset} />

        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => {
              haptics?.confirm();
              onResolveUpgrade(modal.tileId, modal.nextLevel, modal.drink, true);
            }}
            className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ArrowUpCircle className="w-5 h-5" aria-hidden="true" />
            <span>Beber y mejorar a {nextName}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              onResolveUpgrade(modal.tileId, modal.nextLevel, modal.drink, false);
            }}
            className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:text-[#F5F1E6] font-bold text-sm transition cursor-pointer"
          >
            No mejorar ahora
          </button>
        </div>
      </div>
    );
  }

  // modal.kind === 'rent'
  const owner = getPlayerById(gameState, modal.ownerId);
  const rentLabel = formatDrink(modal.drink, drinkPreset, { withEmoji: false });

  return (
    <div className="space-y-4">
      {modal.banner && <Banner text={modal.banner} />}
      <PropertyDeedHeader
        tile={tile}
        badge={`Propiedad de ${owner?.nombre || 'otro jugador'}`}
        owner={owner}
        titleId={titleId}
      />

      <div className="rounded-2xl bg-[#E05252]/15 border-2 border-[#E05252]/65 p-4 text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E05252]">
          <AlertOctagon className="w-4 h-4" aria-hidden="true" />
          <span>Toca pagar alquiler</span>
        </div>
        <p className="font-display text-3xl font-extrabold text-[#F5F1E6] tabular-nums">
          {rentLabel}
        </p>
        <p className="text-xs text-[#F5F1E6]/90">
          {currentPlayer.nombre} debe beber por caer en terreno de {owner?.nombre}.
        </p>
      </div>

      {modal.details?.length > 0 && (
        <ul className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] px-4 py-3 space-y-1 text-xs text-[#B5B1A4]">
          {modal.details.map((line, i) => (
            <li key={i} className="leading-relaxed">
              · {line}
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => {
          haptics?.penalty();
          onResolveRent(modal.tileId, modal.ownerId, modal.drink);
        }}
        className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#E05252] hover:bg-[#e56565] text-[#F5F1E6] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
      >
        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
        <span>Bebido · Continuar</span>
      </button>
    </div>
  );
}

function Banner({ text }) {
  return (
    <div className="rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 px-3 py-2 text-xs font-bold text-[#E5A93C] text-center">
      {text}
    </div>
  );
}
