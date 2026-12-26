import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  CheckCircle2,
  CircleParking,
  Crosshair,
  Disc3,
  Flag,
  Grid2X2,
  List,
  Lock,
  Package,
  Receipt,
  ShieldAlert,
  Snowflake,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import {
  BOARD_TILES,
  COLOR_GROUP_LABELS,
  GROUP_TILE_IDS_MAP,
  PLAYER_COLORS,
  TILE_TYPE_LABELS,
  UPGRADE_NAMES,
  getGroupTileIds,
} from '../data/boardData';
import { formatDrink, formatTileDrink, getSalidaRewardTragos } from '../utils/drinkEngine';
import { calculateTileRent, getUpgradeEligibility } from '../utils/gameEngine';
import ModalShell from './ModalShell';
import { BrandEmblem, JailBarsIcon, PotIcon } from './icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function formatPlural(count, singular, plural) {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

/**
 * Maps tile index 0..39 to (row, col) on an 11x11 classic Monopoly perimeter grid (1-indexed for CSS Grid).
 */
function getGridCoords(id) {
  if (id >= 0 && id <= 10) return { row: 11, col: 11 - id };
  if (id >= 11 && id <= 19) return { row: 11 - (id - 10), col: 1 };
  if (id >= 20 && id <= 30) return { row: 1, col: 1 + (id - 20) };
  return { row: 1 + (id - 30), col: 11 };
}

function renderTileIcon(tile, className = 'w-3 h-3') {
  switch (tile.type) {
    case 'salida':
      return <Flag className={`${className} text-[#F5F1E6]`} aria-hidden="true" />;
    case 'comunidad':
      return <Package className={`${className} text-[#3E8EDE]`} aria-hidden="true" />;
    case 'suerte':
      return <Sparkles className={`${className} text-[#D97736]`} aria-hidden="true" />;
    case 'impuesto':
      return <Receipt className={`${className} text-[#B5B1A4]`} aria-hidden="true" />;
    case 'estacion':
      return <TrainFront className={`${className} text-[#B5B1A4]`} aria-hidden="true" />;
    case 'servicio':
      return tile.id === 12 ? (
        <Disc3 className={`${className} text-[#2D8A56]`} aria-hidden="true" />
      ) : (
        <Snowflake className={`${className} text-[#3E8EDE]`} aria-hidden="true" />
      );
    case 'carcel':
      return <JailBarsIcon className={`${className} text-[#E05252]`} />;
    case 'parking':
      return <CircleParking className={`${className} text-[#2D8A56]`} aria-hidden="true" />;
    case 'ir_carcel':
      return <ShieldAlert className={`${className} text-[#E05252]`} aria-hidden="true" />;
    default:
      return null;
  }
}

export default function BoardView({
  gameState,
  viewMode: controlledViewMode,
  onViewModeChange,
  onUpgradeProperty,
  haptics,
  isOnlineRoom = false,
  myPlayerId = null,
  isMyTurn = true,
}) {
  const [internalViewMode, setInternalViewMode] = useState('grid');
  const [listFilter, setListFilter] = useState('all'); // 'all' | 'free' | 'mine' | 'one_away'
  const [inspectedTileId, setInspectedTileId] = useState(null);
  const [upgradeFeedback, setUpgradeFeedback] = useState(null); // { tileId, levelName }
  const [pendingScrollToMine, setPendingScrollToMine] = useState(false);

  const myTileRef = useRef(null);
  const inspectorTitleId = useId();

  const viewMode = controlledViewMode ?? internalViewMode;
  const setViewMode = (nextMode) => {
    haptics?.tap();
    if (onViewModeChange) {
      onViewModeChange(nextMode);
    } else {
      setInternalViewMode(nextMode);
    }
  };

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const intensity = gameState.modoIntensidad || 'normal';
  const drinkPreset = gameState.drinkPreset || 'clasico';

  const playersById = useMemo(() => {
    const map = new Map();
    for (const p of gameState.players) {
      map.set(p.id, p);
    }
    return map;
  }, [gameState.players]);

  const referencePlayer =
    isOnlineRoom && myPlayerId
      ? playersById.get(myPlayerId) || currentPlayer
      : currentPlayer;

  const playersByTile = useMemo(() => {
    const map = new Map();
    for (const p of gameState.players) {
      const list = map.get(p.posicion) || [];
      list.push(p);
      map.set(p.posicion, list);
    }
    return map;
  }, [gameState.players]);

  const oneAwayGroups = useMemo(() => {
    const groups = new Set();
    for (const [group] of GROUP_TILE_IDS_MAP.entries()) {
      if (group === 'estacion' || group === 'servicio') continue;
      const ids = getGroupTileIds(group);
      if (ids.length < 2) continue;
      let owned = 0;
      for (const id of ids) {
        if (gameState.propertyStates[id]?.ownerId === referencePlayer.id) {
          owned += 1;
        }
      }
      if (owned === ids.length - 1) {
        groups.add(group);
      }
    }
    return groups;
  }, [gameState.propertyStates, referencePlayer.id]);

  const filteredTiles = useMemo(() => {
    if (listFilter === 'all') return BOARD_TILES;
    return BOARD_TILES.filter((tile) => {
      const prop = gameState.propertyStates[tile.id];
      if (!prop) return false;
      if (listFilter === 'free') return prop.ownerId === null;
      if (listFilter === 'mine') return prop.ownerId === referencePlayer.id;
      if (listFilter === 'one_away') {
        return (
          Boolean(tile.group) &&
          oneAwayGroups.has(tile.group) &&
          prop.ownerId !== referencePlayer.id
        );
      }
      return true;
    });
  }, [listFilter, gameState.propertyStates, referencePlayer.id, oneAwayGroups]);

  useEffect(() => {
    if (pendingScrollToMine && viewMode === 'list') {
      myTileRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPendingScrollToMine(false);
    }
  }, [pendingScrollToMine, viewMode, listFilter]);

  const handleGoToMyTile = () => {
    haptics?.tap();
    const isVisible = filteredTiles.some((t) => t.id === referencePlayer.posicion);
    if (!isVisible) {
      setListFilter('all');
      setPendingScrollToMine(true);
      return;
    }
    myTileRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const inspectedTile = inspectedTileId !== null ? BOARD_TILES[inspectedTileId] : null;
  const inspectedProp =
    inspectedTileId !== null ? gameState.propertyStates[inspectedTileId] : null;
  const inspectedOwner = inspectedProp?.ownerId
    ? playersById.get(inspectedProp.ownerId) || null
    : null;
  const upgradeActorId = isOnlineRoom ? myPlayerId : currentPlayer.id;
  const inspectedEligibility =
    inspectedTileId !== null && upgradeActorId
      ? getUpgradeEligibility(gameState, upgradeActorId, inspectedTileId)
      : null;
  const canDirectUpgrade = Boolean(
    inspectedEligibility?.canUpgrade &&
      onUpgradeProperty &&
      (!isOnlineRoom || (isMyTurn && inspectedProp?.ownerId === myPlayerId))
  );

  const upgradableCount = useMemo(
    () =>
      (referencePlayer.propiedades || []).filter(
        (propId) => getUpgradeEligibility(gameState, referencePlayer.id, propId).canUpgrade
      ).length,
    [gameState, referencePlayer]
  );

  const handleOpenInspector = (tileId) => {
    haptics?.tap();
    setInspectedTileId(tileId);
    setUpgradeFeedback(null);
  };

  const handleCloseInspector = () => {
    setInspectedTileId(null);
    setUpgradeFeedback(null);
  };

  const handleUpgrade = () => {
    if (!inspectedTile || !canDirectUpgrade || !onUpgradeProperty) return;
    const targetName = UPGRADE_NAMES[inspectedEligibility.nextLevel];
    haptics?.confirm();
    onUpgradeProperty(inspectedTile.id);
    setUpgradeFeedback({ tileId: inspectedTile.id, levelName: targetName });
  };

  const filterChips = [
    { id: 'all', label: 'Todas' },
    { id: 'free', label: 'Libres' },
    { id: 'mine', label: 'Mías' },
    { id: 'one_away', label: 'A 1 del monopolio' },
  ];

  return (
    <div className="space-y-3">
      {/* Mode switcher */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#B5B1A4]">
          {upgradableCount > 0
            ? isOnlineRoom && !isMyTurn
              ? `Tienes ${formatPlural(upgradableCount, 'calle mejorable', 'calles mejorables')} (disponible en tu turno)`
              : `Tienes ${formatPlural(upgradableCount, 'calle mejorable', 'calles mejorables')}: tócala para edificar`
            : 'Toca una casilla para ver su escritura o mejorar tus calles'}
        </p>
        <div className="inline-flex rounded-xl bg-[#151B17] border border-[rgba(236,231,218,0.12)] p-1 gap-1 shrink-0">
          <button
            type="button"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#E5A93C] text-[#12100B]'
                : 'text-[#B5B1A4] hover:text-[#F5F1E6] hover:bg-[#1E2621]'
            }`}
          >
            <Grid2X2 className="w-4 h-4" aria-hidden="true" />
            <span>Tablero</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#E5A93C] text-[#12100B]'
                : 'text-[#B5B1A4] hover:text-[#F5F1E6] hover:bg-[#1E2621]'
            }`}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span>Lista</span>
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="w-full max-w-[540px] mx-auto">
          <div className="grid grid-cols-11 grid-rows-11 gap-[2px] bg-[#1E2621] p-1 rounded-2xl border border-[rgba(236,231,218,0.14)] w-full aspect-square relative">
            {/* Center Tapete Nocturno Felt */}
            <div className="col-start-2 col-end-11 row-start-2 row-end-11 bg-[#112419] rounded-xl flex flex-col items-center justify-center p-2.5 sm:p-4 text-center gap-2 border border-[#2D8A56]/35">
              <BrandEmblem className="w-7 h-7 sm:w-9 sm:h-9" />
              <h3 className="font-display text-sm sm:text-lg font-extrabold tracking-tight text-[#F5F1E6]">
                EL BEBEPOLY
              </h3>

              <div className="rounded-xl bg-[#0D110E]/85 border border-[#2D8A56]/45 px-3 py-1.5 space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#B5B1A4]">
                  Bote del Parking
                </p>
                <p className="font-display text-base sm:text-lg font-extrabold text-[#F5F1E6] flex items-center justify-center gap-1.5 tabular-nums">
                  <PotIcon className="w-4 h-4 text-[#2D8A56]" />
                  <span>{gameState.boteParking}</span>
                </p>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#B5B1A4] max-w-full px-2">
                <span>Turno:</span>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#0D110E]"
                  style={{ backgroundColor: currentPlayer.colorFicha }}
                />
                <span className="text-[#F5F1E6] font-bold truncate">
                  {currentPlayer.nombre}
                </span>
              </div>
            </div>

            {/* 40 Perimeter Tiles */}
            {BOARD_TILES.map((tile) => {
              const { row, col } = getGridCoords(tile.id);
              const propState = gameState.propertyStates[tile.id];
              const owner = propState?.ownerId ? playersById.get(propState.ownerId) : null;
              const playersHere = playersByTile.get(tile.id) || [];
              const isCurrentPos = currentPlayer.posicion === tile.id;
              const icon = renderTileIcon(tile, 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5');

              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleOpenInspector(tile.id)}
                  style={{ gridRowStart: row, gridColumnStart: col }}
                  className={`relative bg-[#151B17] hover:bg-[#27312B] rounded-[3px] overflow-hidden flex flex-col justify-between text-left transition cursor-pointer ${
                    isCurrentPos ? 'ring-2 ring-[#E5A93C] z-10' : ''
                  }`}
                  aria-label={`Casilla ${tile.id}: ${tile.name}`}
                  title={`#${tile.id} ${tile.name}`}
                >
                  {/* Top Deed Color Band */}
                  <div
                    className="h-[4px] sm:h-1.5 w-full shrink-0"
                    style={{ backgroundColor: tile.color }}
                  />

                  {/* Tile Number / Icon & Upgrade Level */}
                  <div className="flex-1 flex flex-col items-center justify-start pt-[2px] leading-none px-0.5">
                    {icon ? (
                      icon
                    ) : (
                      <span className="text-[8px] sm:text-[10px] font-bold text-[#F5F1E6] tabular-nums">
                        {tile.id}
                      </span>
                    )}
                    {propState?.level > 0 && (
                      <span className="text-[7px] sm:text-[8px] font-extrabold text-[#E5A93C] leading-none mt-[1px] tabular-nums">
                        {propState.level === 1 ? 'G1' : 'D'}
                      </span>
                    )}
                  </div>

                  {/* Bottom Corner: Tokens & Owner Bar (never covers center) */}
                  <div className="w-full shrink-0 flex flex-col gap-[1px]">
                    {playersHere.length > 0 && (
                      <div className="flex flex-wrap-reverse justify-end gap-[1px] px-[2px] pb-[1px]">
                        {playersHere.map((p) => (
                          <span
                            key={p.id}
                            className={`w-[6px] h-[6px] sm:w-2 sm:h-2 rounded-full border border-[#0D110E] ${
                              p.id === currentPlayer.id ? 'ring-1 ring-[#F5F1E6]' : ''
                            }`}
                            style={{ backgroundColor: p.colorFicha }}
                          />
                        ))}
                      </div>
                    )}
                    {owner && (
                      <div
                        className="h-[2px] sm:h-[3px] w-full shrink-0"
                        style={{ backgroundColor: owner.colorFicha }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Scrollable List View */
        <div className="space-y-3">
          {/* Quick Action + Filter Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleGoToMyTile}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.16)] text-[#F5F1E6] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Crosshair className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
                <span>Ir a mi casilla (#{referencePlayer.posicion})</span>
              </button>
              <span className="text-xs font-semibold text-[#939083] tabular-nums">
                {filteredTiles.length} casillas
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar casillas">
              {filterChips.map((chip) => {
                const active = listFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      haptics?.tap();
                      setListFilter(chip.id);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#E5A93C] border-[#E5A93C] text-[#12100B]'
                        : 'bg-[#151B17] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:bg-[#1E2621] hover:text-[#F5F1E6]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredTiles.length === 0 ? (
            <div className="rounded-2xl bg-[#151B17] border border-[rgba(236,231,218,0.10)] p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#F5F1E6]">
                No hay casillas en este filtro
              </p>
              <p className="text-xs text-[#939083]">
                Prueba con otra categoría para ver el resto del tablero.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTiles.map((tile) => {
                const propState = gameState.propertyStates[tile.id];
                const owner = propState?.ownerId ? playersById.get(propState.ownerId) : null;
                const playersHere = playersByTile.get(tile.id) || [];
                const isCurrentPos = referencePlayer.posicion === tile.id;
                const canUpgradeTile =
                  owner?.id === referencePlayer.id &&
                  (!isOnlineRoom || isMyTurn) &&
                  getUpgradeEligibility(gameState, referencePlayer.id, tile.id).canUpgrade;

                let subtitleText = tile.actionText || '';
                if (tile.type === 'salida') {
                  const passText = formatDrink(
                    {
                      tragos: getSalidaRewardTragos(false, intensity, drinkPreset),
                      mediosVasos: 0,
                      chupitos: 0,
                    },
                    drinkPreset,
                    { withEmoji: false }
                  );
                  const exactText = formatDrink(
                    {
                      tragos: getSalidaRewardTragos(true, intensity, drinkPreset),
                      mediosVasos: 0,
                      chupitos: 0,
                    },
                    drinkPreset,
                    { withEmoji: false }
                  );
                  subtitleText = `Pasar: repartes ${passText} · Caer exacto: ${exactText}`;
                } else if (propState && !owner && tile.buyCost) {
                  const buyLabel = formatTileDrink(tile.buyCost, intensity, drinkPreset, {
                    context: 'buy',
                    withEmoji: false,
                  });
                  subtitleText = `Libre · Compra: ${buyLabel}`;
                } else if (propState && owner) {
                  if (tile.type === 'servicio') {
                    subtitleText = `${UPGRADE_NAMES[propState.level]} · Alquiler según tirada${
                      intensity === 'hardcore' ? ' (reforzado Hardcore)' : ''
                    }`;
                  } else {
                    const { drink } = calculateTileRent(gameState, tile, 7, 1);
                    const rentLabel = formatDrink(drink, drinkPreset, { withEmoji: false });
                    const levelTag =
                      tile.type === 'calle' && propState.level > 0
                        ? ` · ${UPGRADE_NAMES[propState.level]}`
                        : '';
                    subtitleText = `Alquiler: ${rentLabel}${levelTag}`;
                  }
                } else if (tile.type === 'impuesto' && tile.drinkPenalty) {
                  const taxLabel = formatTileDrink(tile.drinkPenalty, intensity, drinkPreset, {
                    context: 'tax',
                    withEmoji: false,
                  });
                  subtitleText = `Bebes ${taxLabel} (+${tile.potAdd} al bote)`;
                }

                return (
                  <button
                    key={tile.id}
                    ref={isCurrentPos ? myTileRef : undefined}
                    type="button"
                    onClick={() => handleOpenInspector(tile.id)}
                    className={`content-auto w-full min-h-[60px] rounded-2xl p-3 border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                      isCurrentPos
                        ? 'bg-[#1E2621] border-[#E5A93C]'
                        : 'bg-[#151B17] border-[rgba(236,231,218,0.10)] hover:bg-[#1E2621] hover:border-[rgba(236,231,218,0.20)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {tile.group ? (
                        <span
                          className="w-3.5 h-3.5 rounded-md shrink-0 border border-black/30"
                          style={{ backgroundColor: tile.color }}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-lg bg-[#0D110E] border border-[rgba(236,231,218,0.12)] flex items-center justify-center shrink-0">
                          {renderTileIcon(tile, 'w-3.5 h-3.5')}
                        </span>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#939083] tabular-nums shrink-0">
                            #{tile.id}
                          </span>
                          <span className="font-bold text-sm text-[#F5F1E6] truncate">
                            {tile.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-[#B5B1A4] mt-0.5 min-w-0">
                          {owner && (
                            <span
                              className="inline-flex items-center justify-center w-4 h-4 rounded-sm text-[9px] font-extrabold shrink-0"
                              style={{
                                backgroundColor: owner.colorFicha,
                                color: getTokenTextColor(owner.colorFicha),
                              }}
                              title={owner.nombre}
                            >
                              {owner.nombre.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <span className="truncate">{subtitleText}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {canUpgradeTile && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#E5A93C] text-[10px] font-bold">
                          <ArrowUpCircle className="w-3 h-3" aria-hidden="true" />
                          Mejorable
                        </span>
                      )}
                      {playersHere.length > 0 && (
                        <div className="flex items-center -space-x-1">
                          {playersHere.map((p) => (
                            <span
                              key={p.id}
                              className="w-6 h-6 rounded-lg border-2 border-[#0D110E] flex items-center justify-center text-[10px] font-extrabold"
                              style={{
                                backgroundColor: p.colorFicha,
                                color: getTokenTextColor(p.colorFicha),
                              }}
                              title={p.nombre}
                            >
                              {p.nombre.slice(0, 1).toUpperCase()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tile Inspector Modal (Monopoly Deed Card) */}
      <ModalShell
        isOpen={Boolean(inspectedTile)}
        onClose={handleCloseInspector}
        titleId={inspectorTitleId}
        dismissible
        maxWidthClass="max-w-sm"
      >
        {inspectedTile && (
          <div>
            {/* Top Deed Color Band */}
            <div className="h-3 w-full" style={{ backgroundColor: inspectedTile.color }} />

            <div className="p-5 space-y-4">
              {/* Deed Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    id={inspectorTitleId}
                    className="font-display text-xl font-extrabold text-[#F5F1E6] leading-tight"
                  >
                    {inspectedTile.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#B5B1A4] mt-0.5 tabular-nums">
                    Casilla #{inspectedTile.id} ·{' '}
                    {inspectedTile.group
                      ? COLOR_GROUP_LABELS[inspectedTile.group]
                      : TILE_TYPE_LABELS[inspectedTile.type] || inspectedTile.type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseInspector}
                  aria-label="Cerrar escritura"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] text-[#B5B1A4] hover:text-[#F5F1E6] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {inspectedTile.type === 'salida' ? (
                <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 text-sm text-[#B5B1A4] leading-relaxed">
                  Al pasar repartes{' '}
                  <strong className="text-[#F5F1E6]">
                    {formatDrink(
                      {
                        tragos: getSalidaRewardTragos(false, intensity, drinkPreset),
                        mediosVasos: 0,
                        chupitos: 0,
                      },
                      drinkPreset,
                      { withEmoji: false }
                    )}
                  </strong>
                  . Si caes exacto, repartes{' '}
                  <strong className="text-[#E5A93C]">
                    {formatDrink(
                      {
                        tragos: getSalidaRewardTragos(true, intensity, drinkPreset),
                        mediosVasos: 0,
                        chupitos: 0,
                      },
                      drinkPreset,
                      { withEmoji: false }
                    )}
                  </strong>
                  .
                </div>
              ) : inspectedTile.type === 'impuesto' && inspectedTile.drinkPenalty ? (
                <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] p-3.5 text-sm text-[#B5B1A4]">
                  Bebes{' '}
                  <strong className="text-[#F5F1E6]">
                    {formatTileDrink(inspectedTile.drinkPenalty, intensity, drinkPreset, {
                      context: 'tax',
                      withEmoji: false,
                    })}
                  </strong>{' '}
                  (+{inspectedTile.potAdd} al bote del Parking).
                </div>
              ) : (
                inspectedTile.actionText && (
                  <p className="text-sm text-[#B5B1A4] bg-[#0D110E] rounded-2xl p-3.5 border border-[rgba(236,231,218,0.12)] leading-relaxed">
                    {inspectedTile.actionText}
                  </p>
                )
              )}

              {inspectedProp && (
                <div className="rounded-2xl bg-[#0D110E] border border-[rgba(236,231,218,0.14)] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#939083] font-semibold">Estado</span>
                    {inspectedOwner ? (
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#F5F1E6]">
                        <span
                          className="w-4 h-4 rounded-sm inline-flex items-center justify-center text-[9px] font-extrabold"
                          style={{
                            backgroundColor: inspectedOwner.colorFicha,
                            color: getTokenTextColor(inspectedOwner.colorFicha),
                          }}
                        >
                          {inspectedOwner.nombre.slice(0, 1).toUpperCase()}
                        </span>
                        <span>
                          {inspectedOwner.nombre}
                          {inspectedTile.type === 'calle' &&
                            ` (${UPGRADE_NAMES[inspectedProp.level]})`}
                        </span>
                      </span>
                    ) : (
                      <span className="font-bold text-[#2D8A56]">Disponible</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#939083] font-semibold">Coste de compra</span>
                    <span className="font-bold text-[#F5F1E6] tabular-nums">
                      {formatTileDrink(inspectedTile.buyCost, intensity, drinkPreset, {
                        context: 'buy',
                        withEmoji: false,
                      })}
                    </span>
                  </div>

                  {inspectedTile.upgradeCost && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#939083] font-semibold">Coste de mejora</span>
                      <span className="font-bold text-[#F5F1E6] tabular-nums">
                        {formatTileDrink(inspectedTile.upgradeCost, intensity, drinkPreset, {
                          context: 'upgrade',
                          withEmoji: false,
                        })}
                      </span>
                    </div>
                  )}

                  {inspectedTile.rent && (
                    <div className="pt-2.5 border-t border-[rgba(236,231,218,0.10)] space-y-1.5">
                      <p className="font-bold text-[#939083] uppercase tracking-wider text-[10px]">
                        Alquileres ({intensity === 'hardcore' ? 'Hardcore' : intensity === 'suave' ? 'Modo Suave' : 'Normal'})
                      </p>

                      {inspectedTile.type === 'calle' ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[#B5B1A4]">Base (x2 monopolio)</span>
                            <span className="font-bold text-[#F5F1E6] tabular-nums">
                              {formatTileDrink(inspectedTile.rent[0], intensity, drinkPreset, {
                                context: 'rent',
                                withEmoji: false,
                              })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#B5B1A4]">{formatPlural(1, 'garito', 'garitos')}</span>
                            <span className="font-bold text-[#F5F1E6] tabular-nums">
                              {formatTileDrink(inspectedTile.rent[1], intensity, drinkPreset, {
                                context: 'rent',
                                withEmoji: false,
                              })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#B5B1A4]">{formatPlural(1, 'discoteca', 'discotecas')}</span>
                            <span className="font-bold text-[#E5A93C] tabular-nums">
                              {formatTileDrink(inspectedTile.rent[2], intensity, drinkPreset, {
                                context: 'rent',
                                withEmoji: false,
                              })}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {inspectedTile.rent.map((rentVal, idx) => (
                            <div key={idx} className="flex items-center justify-between">
                              <span className="text-[#B5B1A4]">
                                {formatPlural(idx + 1, 'estación', 'estaciones')}
                              </span>
                              <span className="font-bold text-[#F5F1E6] tabular-nums">
                                {formatTileDrink(rentVal, intensity, drinkPreset, {
                                  context: 'rent',
                                  withEmoji: false,
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Upgrade confirmation toast inside inspector */}
              {upgradeFeedback && upgradeFeedback.tileId === inspectedTile.id && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl bg-[#2D8A56]/15 border border-[#2D8A56]/45 px-3.5 py-2.5 text-xs font-bold text-[#F5F1E6] flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2D8A56] shrink-0" aria-hidden="true" />
                  <span>¡Edificado a {upgradeFeedback.levelName}!</span>
                </div>
              )}

              {/* Direct Upgrade Controls during active player's turn */}
              {inspectedTile.type === 'calle' && inspectedOwner && (
                <>
                  {canDirectUpgrade && (
                      <div className="rounded-2xl bg-[#1E2621] border border-[#E5A93C]/45 p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#E5A93C]">
                            Edificar {UPGRADE_NAMES[inspectedEligibility.nextLevel]}
                          </span>
                          <span className="font-bold text-[#F5F1E6] tabular-nums">
                            {formatDrink(inspectedEligibility.drink, drinkPreset, {
                              withEmoji: false,
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-[#B5B1A4]">
                          Nuevo alquiler:{' '}
                          <strong className="text-[#F5F1E6] tabular-nums">
                            {formatTileDrink(
                              inspectedTile.rent[inspectedEligibility.nextLevel],
                              intensity,
                              drinkPreset,
                              { context: 'rent', withEmoji: false }
                            )}
                          </strong>
                        </p>
                        <button
                          type="button"
                          onClick={handleUpgrade}
                          className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#E5A93C] hover:bg-[#ebb655] active:scale-[0.98] text-[#12100B] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          <ArrowUpCircle className="w-5 h-5" aria-hidden="true" />
                          <span>
                            Beber y mejorar a {UPGRADE_NAMES[inspectedEligibility.nextLevel]}
                          </span>
                        </button>
                      </div>
                    )}

                  {isOnlineRoom &&
                    inspectedOwner.id === myPlayerId &&
                    !isMyTurn &&
                    inspectedEligibility?.canUpgrade && (
                      <p className="text-xs text-center text-[#939083]">
                        Solo puedes edificar esta calle durante tu turno.
                      </p>
                    )}

                  {inspectedOwner.id === upgradeActorId &&
                    inspectedEligibility?.reason === 'requires_monopoly' && (
                      <div className="rounded-2xl bg-[#0D110E] border border-[#E5A93C]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#B5B1A4] leading-relaxed">
                        <Lock className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong className="text-[#F5F1E6]">Modo Coma Etílico:</strong> necesitas
                          tener las{' '}
                          <strong className="text-[#F5F1E6]">
                            {inspectedEligibility.totalInGroup} calles
                          </strong>{' '}
                          del grupo{' '}
                          <strong className="text-[#F5F1E6]">
                            {inspectedEligibility.groupLabel}
                          </strong>{' '}
                          (tienes {inspectedEligibility.ownedInGroup}/
                          {inspectedEligibility.totalInGroup}) para edificar Garitos o Discotecas.
                        </span>
                      </div>
                    )}

                  {inspectedOwner.id === upgradeActorId &&
                    inspectedEligibility?.reason === 'max_level' && (
                      <div className="rounded-xl bg-[#2D8A56]/12 border border-[#2D8A56]/35 px-3 py-2 text-center text-xs font-bold text-[#F5F1E6]">
                        Discoteca al nivel máximo
                      </div>
                    )}

                  {inspectedOwner.id !== upgradeActorId && (inspectedProp?.level || 0) < 2 && (
                    <p className="text-xs text-center text-[#939083]">
                      Solo <strong className="text-[#F5F1E6]">{inspectedOwner.nombre}</strong> puede
                      mejorar esta calle durante su turno.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
