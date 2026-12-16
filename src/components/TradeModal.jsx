import { useId, useState } from 'react';
import { Check, Repeat2, X } from 'lucide-react';
import { BOARD_TILES, PLAYER_COLORS, UPGRADE_NAMES } from '../data/boardData';
import ModalShell from './ModalShell';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

export default function TradeModal({
  gameState,
  onClose,
  onConfirmTrade,
  haptics,
  isOnlineRoom = false,
  myPlayerId = null,
  busy = false,
}) {
  const titleId = useId();
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const initialProposerId =
    isOnlineRoom && myPlayerId ? myPlayerId : currentPlayer?.id || gameState.players[0]?.id || '';
  const otherDefault =
    gameState.players.find(
      (p) => p.id !== initialProposerId && p.id !== gameState.abandonedPlayerId
    )?.id || '';

  const [playerAId, setPlayerAId] = useState(initialProposerId);
  const [playerBId, setPlayerBId] = useState(otherDefault);
  const [propsA, setPropsA] = useState([]);
  const [propsB, setPropsB] = useState([]);

  const effectivePlayerAId = isOnlineRoom && myPlayerId ? myPlayerId : playerAId;
  const playerA = gameState.players.find((p) => p.id === effectivePlayerAId);
  const playerB = gameState.players.find((p) => p.id === playerBId);

  const handleSelectA = (id) => {
    if (isOnlineRoom) return;
    haptics?.tap();
    if (id === playerBId) {
      setPlayerBId(playerAId);
      setPropsB([]);
    }
    setPlayerAId(id);
    setPropsA([]);
  };

  const handleSelectB = (id) => {
    haptics?.tap();
    if (id === effectivePlayerAId) {
      if (isOnlineRoom) return;
      setPlayerAId(playerBId);
      setPropsA([]);
    }
    setPlayerBId(id);
    setPropsB([]);
  };

  const togglePropA = (id) => {
    haptics?.tap();
    setPropsA((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const togglePropB = (id) => {
    haptics?.tap();
    setPropsB((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const canConfirm =
    Boolean(playerA) &&
    Boolean(playerB) &&
    playerA.id !== playerB.id &&
    (propsA.length > 0 || propsB.length > 0) &&
    !busy;

  const recipientCandidates = isOnlineRoom
    ? gameState.players.filter(
        (p) => p.id !== effectivePlayerAId && p.id !== gameState.abandonedPlayerId
      )
    : gameState.players;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    haptics?.confirm();
    const res = await onConfirmTrade(effectivePlayerAId, playerBId, propsA, propsB);
    if (res?.ok !== false) {
      onClose();
    }
  };

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      titleId={titleId}
      dismissible={false}
      maxWidthClass="max-w-md"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Repeat2 className="w-5 h-5 text-[#E5A93C] shrink-0" aria-hidden="true" />
            <h2
              id={titleId}
              className="font-display text-lg font-extrabold text-[#F5F1E6] truncate"
            >
              Intercambiar o regalar
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              onClose();
            }}
            aria-label="Cerrar intercambio"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E2621] hover:bg-[#27312B] text-[#B5B1A4] hover:text-[#F5F1E6] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar</span>
          </button>
        </div>

        <p className="text-xs text-[#B5B1A4] leading-relaxed">
          {isOnlineRoom
            ? 'Elige con quién quieres negociar y marca las propiedades que ofreces o pides.'
            : 'Elige los dos jugadores y marca las propiedades que cambian de dueño.'}
        </p>

        {/* Tactile Player Selectors (replaces <select>) */}
        <div className="space-y-3">
          {!isOnlineRoom && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
                Jugador A
              </p>
              <div className="flex flex-wrap gap-1.5">
                {gameState.players.map((p) => {
                  const selected = effectivePlayerAId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectA(p.id)}
                      className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer tabular-nums ${
                        selected
                          ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                          : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:bg-[#1E2621]'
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
                      <span className="max-w-[96px] truncate">{p.nombre}</span>
                      <span className="text-[#939083]">({p.propiedades.length})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#939083]">
              {isOnlineRoom ? 'Destinatario' : 'Jugador B'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {recipientCandidates.map((p) => {
                const selected = playerBId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectB(p.id)}
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer tabular-nums ${
                      selected
                        ? 'bg-[#1E2621] border-[#2D8A56] text-[#F5F1E6]'
                        : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:bg-[#1E2621]'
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
                    <span className="max-w-[96px] truncate">{p.nombre}</span>
                    <span className="text-[#939083]">({p.propiedades.length})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Property Columns */}
        {effectivePlayerAId === playerBId ? (
          <p className="text-xs text-[#E05252] text-center py-4 font-bold">
            Elige dos jugadores distintos.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 max-h-[34dvh] overflow-y-auto pr-1">
            {/* Player A Properties */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#E5A93C] truncate">
                {isOnlineRoom ? 'Tus propiedades:' : `Da ${playerA?.nombre}:`}
              </p>
              {playerA?.propiedades.length === 0 ? (
                <p className="text-xs text-[#939083] italic">Sin locales</p>
              ) : (
                playerA?.propiedades.map((id) => {
                  const tile = BOARD_TILES[id];
                  const lvl = gameState.propertyStates[id]?.level || 0;
                  const active = propsA.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePropA(id)}
                      className={`w-full min-h-[44px] rounded-xl overflow-hidden border text-left text-xs transition cursor-pointer ${
                        active
                          ? 'bg-[#1E2621] border-[#E5A93C] text-[#F5F1E6]'
                          : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                      }`}
                    >
                      <div className="h-1.5 w-full" style={{ backgroundColor: tile.color }} />
                      <div className="p-2 space-y-0.5">
                        <p className="font-bold truncate text-[#F5F1E6]">{tile.name}</p>
                        {tile.type === 'calle' && lvl > 0 && (
                          <p className="text-[10px] font-bold text-[#E5A93C]">
                            {UPGRADE_NAMES[lvl]}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Player B Properties */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#2D8A56] truncate">
                Da {playerB?.nombre}:
              </p>
              {playerB?.propiedades.length === 0 ? (
                <p className="text-xs text-[#939083] italic">Sin locales</p>
              ) : (
                playerB?.propiedades.map((id) => {
                  const tile = BOARD_TILES[id];
                  const lvl = gameState.propertyStates[id]?.level || 0;
                  const active = propsB.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePropB(id)}
                      className={`w-full min-h-[44px] rounded-xl overflow-hidden border text-left text-xs transition cursor-pointer ${
                        active
                          ? 'bg-[#1E2621] border-[#2D8A56] text-[#F5F1E6]'
                          : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4]'
                      }`}
                    >
                      <div className="h-1.5 w-full" style={{ backgroundColor: tile.color }} />
                      <div className="p-2 space-y-0.5">
                        <p className="font-bold truncate text-[#F5F1E6]">{tile.name}</p>
                        {tile.type === 'calle' && lvl > 0 && (
                          <p className="text-[10px] font-bold text-[#2D8A56]">
                            {UPGRADE_NAMES[lvl]}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!canConfirm}
          onClick={handleConfirm}
          className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
        >
          <Check className="w-5 h-5" aria-hidden="true" />
          <span>
            {isOnlineRoom ? 'Enviar propuesta de intercambio' : 'Confirmar intercambio'}
          </span>
        </button>
      </div>
    </ModalShell>
  );
}
