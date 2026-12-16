import { useId } from 'react';
import { Check, Repeat2, X } from 'lucide-react';
import { BOARD_TILES, PLAYER_COLORS, UPGRADE_NAMES } from '../data/boardData';
import ModalShell from './ModalShell';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

function PropertyList({ title, propIds, propertyStates, accentColor }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: accentColor }}>
        {title}
      </p>
      {propIds.length === 0 ? (
        <div className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] px-3 py-2.5 text-xs text-[#939083]">
          Sin propiedades
        </div>
      ) : (
        <div className="space-y-1.5">
          {propIds.map((tileId) => {
            const tile = BOARD_TILES[tileId];
            if (!tile) return null;
            const level = propertyStates?.[tileId]?.level || 0;
            return (
              <div
                key={tileId}
                className="rounded-xl overflow-hidden bg-[#0D110E] border border-[rgba(236,231,218,0.12)]"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: tile.color }} />
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F5F1E6] truncate">{tile.name}</span>
                  {tile.type === 'calle' && level > 0 && (
                    <span className="text-[11px] font-bold text-[#E5A93C] shrink-0">
                      {UPGRADE_NAMES[level]}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PendingTradeModal({ gameState, myPlayerId, onRespond, busy = false }) {
  const titleId = useId();
  const pendingTrade = gameState?.pendingTrade;

  if (!pendingTrade) return null;
  if (pendingTrade.fromPlayerId === myPlayerId) return null;
  if (pendingTrade.toPlayerId !== myPlayerId) return null;

  const fromPlayer = gameState.players?.find((p) => p.id === pendingTrade.fromPlayerId);
  const fromName = fromPlayer?.nombre || 'Otro jugador';
  const fromColor = fromPlayer?.colorFicha || '#E5A93C';

  return (
    <ModalShell
      isOpen
      titleId={titleId}
      dismissible={false}
      maxWidthClass="max-w-md"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1E2621] border border-[rgba(236,231,218,0.14)] flex items-center justify-center text-[#E5A93C] shrink-0">
            <Repeat2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-display text-lg font-extrabold text-[#F5F1E6] leading-snug"
            >
              Propuesta de intercambio
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-[#B5B1A4]">
              <span
                className="w-4 h-4 rounded-md inline-flex items-center justify-center text-[10px] font-extrabold shrink-0"
                style={{
                  backgroundColor: fromColor,
                  color: getTokenTextColor(fromColor),
                }}
              >
                {fromName.slice(0, 1).toUpperCase()}
              </span>
              <span className="truncate">
                <strong className="text-[#F5F1E6] font-semibold">{fromName}</strong> quiere negociar contigo
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[42dvh] overflow-y-auto pr-0.5">
          <PropertyList
            title={`Recibes de ${fromName}`}
            propIds={pendingTrade.fromPropIds || []}
            propertyStates={gameState.propertyStates}
            accentColor="#2D8A56"
          />
          <PropertyList
            title="Entregas tú"
            propIds={pendingTrade.toPropIds || []}
            propertyStates={gameState.propertyStates}
            accentColor="#E5A93C"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => onRespond?.(false)}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.14)] text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Rechazar</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRespond?.(true)}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#2D8A56] hover:bg-[#349b62] text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Aceptar intercambio</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
