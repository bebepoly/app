import { useState } from 'react';
import { Grid2X2, List, X } from 'lucide-react';
import { BOARD_TILES, UPGRADE_NAMES } from '../data/boardData';
import { getPlayerById } from '../utils/gameEngine';

/**
 * Maps tile index 0..39 to (row, col) on an 11x11 classic Monopoly perimeter grid (1-indexed for CSS Grid).
 */
function getGridCoords(id) {
  if (id >= 0 && id <= 10) return { row: 11, col: 11 - id };
  if (id >= 11 && id <= 19) return { row: 11 - (id - 10), col: 1 };
  if (id >= 20 && id <= 30) return { row: 1, col: 1 + (id - 20) };
  return { row: 1 + (id - 30), col: 11 };
}

function getTileShortIcon(tile) {
  switch (tile.type) {
    case 'salida':
      return '🏁';
    case 'comunidad':
      return '📦';
    case 'suerte':
      return '⚡';
    case 'impuesto':
      return '💸';
    case 'estacion':
      return '🚆';
    case 'servicio':
      return tile.id === 12 ? '🎧' : '🧊';
    case 'carcel':
      return '⛓️';
    case 'parking':
      return '🅿️';
    case 'ir_carcel':
      return '🚓';
    default:
      return null;
  }
}

export default function BoardView({ gameState }) {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [inspectedTileId, setInspectedTileId] = useState(null);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const inspectedTile = inspectedTileId !== null ? BOARD_TILES[inspectedTileId] : null;
  const inspectedProp = inspectedTileId !== null ? gameState.propertyStates[inspectedTileId] : null;
  const inspectedOwner = inspectedProp?.ownerId ? getPlayerById(gameState, inspectedProp.ownerId) : null;

  return (
    <div className="space-y-3">
      {/* Mode switcher */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-zinc-400">
          Toca cualquier casilla para ver sus reglas y alquileres
        </p>
        <div className="inline-flex rounded-xl bg-zinc-900 border border-zinc-800 p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'grid' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5" />
            Tablero
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'list' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            40 Lista
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div
            className="grid grid-cols-11 grid-rows-11 gap-0.5 bg-zinc-800/80 p-1 rounded-2xl border border-zinc-700 min-w-[352px] aspect-square max-w-[540px] mx-auto relative"
          >
            {/* Center Board Branding & Pot */}
            <div
              className="col-start-2 col-end-11 row-start-2 row-end-11 bg-zinc-950/95 rounded-xl flex flex-col items-center justify-center p-3 text-center gap-2 border border-zinc-800/80"
            >
              <div className="text-2xl sm:text-3xl">🍺</div>
              <h3 className="text-base sm:text-xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
                EL BEBEPOLY
              </h3>
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  🅿️ Bote del Parking
                </p>
                <p className="text-lg sm:text-xl font-black text-emerald-400">
                  {gameState.boteParking} 🍺
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-400 mt-1">
                <span>Turno:</span>
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: currentPlayer.colorFicha }}
                />
                <span className="text-zinc-100">{currentPlayer.nombre}</span>
              </div>
            </div>

            {/* 40 Perimeter Tiles */}
            {BOARD_TILES.map((tile) => {
              const { row, col } = getGridCoords(tile.id);
              const propState = gameState.propertyStates[tile.id];
              const owner = propState?.ownerId ? getPlayerById(gameState, propState.ownerId) : null;
              const playersHere = gameState.players.filter((p) => p.posicion === tile.id);
              const isCurrentPos = currentPlayer.posicion === tile.id;
              const icon = getTileShortIcon(tile);

              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => setInspectedTileId(tile.id)}
                  style={{ gridRowStart: row, gridColumnStart: col }}
                  className={`relative bg-zinc-900 hover:bg-zinc-800 rounded-[4px] overflow-hidden flex flex-col justify-between p-0.5 text-left transition cursor-pointer ${
                    isCurrentPos ? 'ring-2 ring-amber-400 z-10' : ''
                  }`}
                  title={`#${tile.id} ${tile.name}`}
                >
                  {/* Color Strip */}
                  <div
                    className="h-1.5 w-full rounded-t-[2px] shrink-0"
                    style={{ backgroundColor: tile.color }}
                  />

                  {/* Tile Number / Icon */}
                  <div className="flex-1 flex flex-col items-center justify-center leading-none">
                    {icon ? (
                      <span className="text-[11px] sm:text-sm">{icon}</span>
                    ) : (
                      <span className="text-[8px] sm:text-[10px] font-black text-zinc-300">
                        {tile.id}
                      </span>
                    )}
                    {propState?.level > 0 && (
                      <span className="text-[8px] leading-none">
                        {propState.level === 1 ? '🏠' : '🪩'}
                      </span>
                    )}
                  </div>

                  {/* Owner indicator bar */}
                  {owner && (
                    <div
                      className="h-1 w-full rounded-full shrink-0"
                      style={{ backgroundColor: owner.colorFicha }}
                    />
                  )}

                  {/* Player tokens standing here */}
                  {playersHere.length > 0 && (
                    <div className="absolute inset-0 flex items-center justify-center flex-wrap gap-0.5 p-0.5 bg-black/35">
                      {playersHere.map((p) => (
                        <span
                          key={p.id}
                          className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-zinc-950 shadow ${
                            p.id === currentPlayer.id ? 'ring-1 ring-white scale-110' : ''
                          }`}
                          style={{ backgroundColor: p.colorFicha }}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Scrollable List of all 40 tiles */
        <div className="space-y-1.5">
          {BOARD_TILES.map((tile) => {
            const propState = gameState.propertyStates[tile.id];
            const owner = propState?.ownerId ? getPlayerById(gameState, propState.ownerId) : null;
            const playersHere = gameState.players.filter((p) => p.posicion === tile.id);
            const isCurrentPos = currentPlayer.posicion === tile.id;

            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => setInspectedTileId(tile.id)}
                className={`w-full rounded-2xl p-3 border text-left flex items-center justify-between gap-2.5 transition cursor-pointer ${
                  isCurrentPos
                    ? 'bg-amber-500/10 border-amber-400/60'
                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-2.5 h-10 rounded-full shrink-0"
                    style={{ backgroundColor: tile.color }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-zinc-500">#{tile.id}</span>
                      <span className="font-bold text-sm text-zinc-100 truncate">{tile.name}</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                      {owner ? (
                        <span>
                          Dueño: <strong style={{ color: owner.colorFicha }}>{owner.nombre}</strong>
                          {tile.type === 'calle' && ` · ${UPGRADE_NAMES[propState.level]}`}
                        </span>
                      ) : tile.buyCost ? (
                        <span>Libre · Compra: {tile.buyCost}</span>
                      ) : (
                        <span>{tile.actionText}</span>
                      )}
                    </div>
                  </div>
                </div>

                {playersHere.length > 0 && (
                  <div className="flex items-center -space-x-1 shrink-0">
                    {playersHere.map((p) => (
                      <span
                        key={p.id}
                        className="w-6 h-6 rounded-full border-2 border-zinc-950 flex items-center justify-center text-[10px] font-black text-zinc-950"
                        style={{ backgroundColor: p.colorFicha }}
                        title={p.nombre}
                      >
                        {p.nombre.slice(0, 1).toUpperCase()}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Tile Inspector Modal */}
      {inspectedTile && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setInspectedTileId(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-700 overflow-hidden shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-3 w-full" style={{ backgroundColor: inspectedTile.color }} />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Casilla #{inspectedTile.id} · {inspectedTile.type}
                  </span>
                  <h3 className="text-xl font-black text-white mt-0.5">{inspectedTile.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedTileId(null)}
                  className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {inspectedTile.actionText && (
                <p className="text-sm text-zinc-300 bg-zinc-950 rounded-xl p-3 border border-zinc-800">
                  {inspectedTile.actionText}
                </p>
              )}

              {inspectedProp && (
                <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Estado:</span>
                    {inspectedOwner ? (
                      <span className="font-black" style={{ color: inspectedOwner.colorFicha }}>
                        {inspectedOwner.nombre}{' '}
                        {inspectedTile.type === 'calle' && `(${UPGRADE_NAMES[inspectedProp.level]})`}
                      </span>
                    ) : (
                      <span className="font-bold text-emerald-400">Disponible</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Coste de compra:</span>
                    <span className="font-bold text-zinc-100">{inspectedTile.buyCost}</span>
                  </div>
                  {inspectedTile.upgradeCost && (
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Coste de mejora:</span>
                      <span className="font-bold text-zinc-100">{inspectedTile.upgradeCost}</span>
                    </div>
                  )}
                  {inspectedTile.rent && (
                    <div className="pt-2 border-t border-zinc-800 space-y-1">
                      <p className="font-bold text-zinc-400 uppercase text-[10px]">Alquileres</p>
                      {inspectedTile.type === 'calle' ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-zinc-400">Base (x2 monopolio):</span>
                            <span className="font-bold text-zinc-200">{inspectedTile.rent[0]}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-400">🏠 Garito:</span>
                            <span className="font-bold text-zinc-200">{inspectedTile.rent[1]}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-400">🪩 Discoteca:</span>
                            <span className="font-bold text-amber-300">{inspectedTile.rent[2]}</span>
                          </div>
                        </>
                      ) : (
                        inspectedTile.rent.map((r, i) => (
                          <div key={i} className="flex justify-between">
                            <span className="text-zinc-400">{i + 1} estación(es):</span>
                            <span className="font-bold text-zinc-200">{r}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
