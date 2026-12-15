import { useMemo } from 'react';
import {
  Building2,
  Disc3,
  Flag,
  Home,
  KeyRound,
  MapPin,
  PauseCircle,
  Repeat2,
} from 'lucide-react';
import {
  BOARD_TILES,
  COLOR_GROUP_HEX,
  COLOR_GROUP_LABELS,
  GROUP_TILE_IDS_MAP,
  PLAYER_COLORS,
  UPGRADE_NAMES,
  getGroupTileIds,
} from '../data/boardData';
import { hasMonopoly } from '../utils/gameEngine';
import { JailBarsIcon, UberCarIcon } from './icons/DrinkIcons';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

export default function PlayersView({ gameState, onOpenTrade, haptics }) {
  const currentPlayerId = gameState.players[gameState.currentPlayerIndex]?.id;

  const playerBreakdowns = useMemo(() => {
    const map = new Map();
    const colorGroups = Array.from(GROUP_TILE_IDS_MAP.keys()).filter(
      (g) => g !== 'estacion' && g !== 'servicio'
    );

    for (const player of gameState.players) {
      const monopolies = [];
      for (const group of colorGroups) {
        if (hasMonopoly(gameState.propertyStates, player.id, group)) {
          monopolies.push({
            group,
            label: COLOR_GROUP_LABELS[group] || group,
            color: COLOR_GROUP_HEX[group] || '#E5A93C',
            count: getGroupTileIds(group).length,
          });
        }
      }

      const monopolySet = new Set(monopolies.map((m) => m.group));
      const properties = (player.propiedades || []).map((propId) => {
        const tile = BOARD_TILES[propId];
        const propState = gameState.propertyStates[propId];
        return {
          id: propId,
          tile,
          level: propState?.level || 0,
          isMonopoly: Boolean(tile.group && monopolySet.has(tile.group)),
        };
      });

      map.set(player.id, { monopolies, properties });
    }

    return map;
  }, [gameState.players, gameState.propertyStates]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[#F5F1E6]">
            Jugadores y Locales
          </h2>
          <p className="text-xs text-[#B5B1A4]">
            Revisa propiedades, monopolios e intercambios.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            haptics?.tap();
            onOpenTrade();
          }}
          className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <Repeat2 className="w-4 h-4" aria-hidden="true" />
          <span>Intercambiar</span>
        </button>
      </div>

      <div className="space-y-3">
        {gameState.players.map((player) => {
          const isTurn = player.id === currentPlayerId;
          const isAbandoned = gameState.abandonedPlayerId === player.id;
          const tile = BOARD_TILES[player.posicion];
          const breakdown = playerBreakdowns.get(player.id) || {
            monopolies: [],
            properties: [],
          };

          return (
            <section
              key={player.id}
              aria-label={`Jugador ${player.nombre}`}
              className={`rounded-2xl p-4 border space-y-3 bg-[#151B17] ${
                isTurn
                  ? 'border-[#E5A93C]/75'
                  : 'border-[rgba(236,231,218,0.10)]'
              }`}
            >
              {/* Player Header */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-sm shrink-0 border border-black/20"
                    style={{
                      backgroundColor: player.colorFicha,
                      color: getTokenTextColor(player.colorFicha),
                    }}
                  >
                    {player.nombre.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-base text-[#F5F1E6] truncate">
                        {player.nombre}
                      </span>
                      {isTurn && (
                        <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[#12100B] text-[10px] font-extrabold uppercase tracking-wider">
                          Turno
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#B5B1A4] mt-0.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#939083] shrink-0" aria-hidden="true" />
                      <span className="truncate tabular-nums">
                        #{tile.id} {tile.name}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Badges */}
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {isAbandoned && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E05252]/15 border border-[#E05252]/40 text-[#E05252] text-[11px] font-bold">
                      <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      Abandonó
                    </span>
                  )}
                  {player.enCarcel && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E05252]/15 border border-[#E05252]/40 text-[#E05252] text-[11px] font-bold tabular-nums">
                      <JailBarsIcon className="w-3.5 h-3.5" />
                      Cárcel ({player.turnosEnCarcel}/3)
                    </span>
                  )}
                  {player.cartasSalirCarcel > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2D8A56]/15 border border-[#2D8A56]/40 text-[#2D8A56] text-[11px] font-bold tabular-nums">
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      Salir de cárcel ×{player.cartasSalirCarcel}
                    </span>
                  )}
                  {player.uberRondas > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#3E8EDE]/15 border border-[#3E8EDE]/40 text-[#3E8EDE] text-[11px] font-bold">
                      <UberCarIcon className="w-3.5 h-3.5" />
                      Modo Uber · Hasta su próximo turno
                    </span>
                  )}
                  {player.saltarTurno && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#E5A93C] text-[11px] font-bold">
                      <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Sin DNI · Pierde turno
                    </span>
                  )}
                </div>
              </div>

              {/* Monopolies Strip */}
              {breakdown.monopolies.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {breakdown.monopolies.map((mono) => (
                    <span
                      key={mono.group}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2D8A56]/15 border border-[#2D8A56]/40 text-[#F5F1E6] text-[11px] font-bold"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: mono.color }}
                        aria-hidden="true"
                      />
                      <span>Monopolio {mono.label}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Owned Properties */}
              <div className="space-y-2 pt-1 border-t border-[rgba(236,231,218,0.10)]">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#939083] tabular-nums">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Propiedades ({breakdown.properties.length})</span>
                </div>

                {breakdown.properties.length === 0 ? (
                  <p className="text-xs text-[#939083] italic">Todavía no tiene locales.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {breakdown.properties.map(({ id, tile: propTile, level, isMonopoly }) => (
                      <div
                        key={id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.12)] text-xs"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: propTile.color }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#F5F1E6]">{propTile.name}</span>
                        {propTile.type === 'calle' && level > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E5A93C]">
                            {level === 1 ? (
                              <Home className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Disc3 className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{UPGRADE_NAMES[level]}</span>
                          </span>
                        )}
                        {isMonopoly && level === 0 && (
                          <span className="text-[11px] font-extrabold text-[#2D8A56] tabular-nums">
                            x2
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
