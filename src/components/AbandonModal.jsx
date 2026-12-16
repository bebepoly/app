import { useId, useState } from 'react';
import { AlertTriangle, Flag, X } from 'lucide-react';
import { PLAYER_COLORS } from '../data/boardData';
import ModalShell from './ModalShell';

function getTokenTextColor(hex) {
  return PLAYER_COLORS.find((c) => c.hex === hex)?.textColor || '#12100B';
}

export default function AbandonModal({
  gameState,
  onClose,
  onConfirmAbandon,
  haptics,
  isOnlineRoom = false,
  myPlayerId = null,
  busy = false,
}) {
  const titleId = useId();
  const [selectedPlayerId, setSelectedPlayerId] = useState(
    () =>
      (isOnlineRoom && myPlayerId) ||
      gameState.players[gameState.currentPlayerIndex]?.id ||
      gameState.players[0]?.id ||
      ''
  );
  const myPlayer = isOnlineRoom
    ? gameState.players.find((p) => p.id === myPlayerId) || null
    : null;
  const targetAbandonId = isOnlineRoom ? myPlayerId : selectedPlayerId;

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      titleId={titleId}
      dismissible={false}
      maxWidthClass="max-w-md"
      className="border-[#E05252]/50"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Flag className="w-5 h-5 text-[#E05252] shrink-0" aria-hidden="true" />
            <h2
              id={titleId}
              className="font-display text-lg font-extrabold text-[#F5F1E6] truncate"
            >
              {isOnlineRoom ? 'Abandonar partida' : 'Un jugador abandona'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              onClose();
            }}
            aria-label="Cerrar abandono"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E2621] hover:bg-[#27312B] text-[#B5B1A4] hover:text-[#F5F1E6] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#0D110E] border border-[#E05252]/40 p-3.5 text-xs text-[#B5B1A4] flex items-start gap-2.5 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            {isOnlineRoom
              ? 'Al abandonar tu plaza, tus propiedades quedarán fuera de cómputo, la partida terminará para toda la sala y ganará el jugador activo con mayor puntuación patrimonial.'
              : 'Al confirmar el abandono, sus propiedades quedan libres y fuera de cómputo, la partida termina de inmediato y gana el jugador activo con mayor puntuación patrimonial.'}
          </p>
        </div>

        {isOnlineRoom ? (
          myPlayer && (
            <div className="rounded-2xl p-3 border-2 bg-[#E05252]/15 border-[#E05252] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-xs font-extrabold shrink-0"
                  style={{
                    backgroundColor: myPlayer.colorFicha,
                    color: getTokenTextColor(myPlayer.colorFicha),
                  }}
                >
                  {myPlayer.nombre.slice(0, 2).toUpperCase()}
                </span>
                <span className="font-bold text-base truncate text-[#F5F1E6]">
                  {myPlayer.nombre}
                </span>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#E05252] text-[#F5F1E6] shrink-0">
                Tu plaza
              </span>
            </div>
          )
        ) : (
          <div className="space-y-2 max-h-[42dvh] overflow-y-auto pr-1">
            {gameState.players.map((player) => {
              const active = selectedPlayerId === player.id;
              return (
                <button
                  key={player.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    haptics?.tap();
                    setSelectedPlayerId(player.id);
                  }}
                  className={`w-full min-h-[52px] rounded-2xl p-3 border-2 flex items-center justify-between gap-3 transition cursor-pointer ${
                    active
                      ? 'bg-[#E05252]/15 border-[#E05252] text-[#F5F1E6]'
                      : 'bg-[#0D110E] border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:border-[rgba(236,231,218,0.22)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-xs font-extrabold shrink-0"
                      style={{
                        backgroundColor: player.colorFicha,
                        color: getTokenTextColor(player.colorFicha),
                      }}
                    >
                      {player.nombre.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-bold text-base truncate text-[#F5F1E6]">
                      {player.nombre}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                      active
                        ? 'bg-[#E05252] text-[#F5F1E6]'
                        : 'bg-[#1E2621] text-[#B5B1A4]'
                    }`}
                  >
                    {active ? 'Se retira' : 'Elegir'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            type="button"
            disabled={!targetAbandonId || busy}
            onClick={() => {
              haptics?.penalty();
              onConfirmAbandon(targetAbandonId);
            }}
            className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#E05252] hover:bg-[#e56565] disabled:bg-[#1E2621] disabled:text-[#939083] text-[#F5F1E6] font-display font-extrabold text-base transition cursor-pointer disabled:cursor-not-allowed"
          >
            {isOnlineRoom ? 'Abandonar partida' : 'Confirmar abandono y terminar'}
          </button>
          <button
            type="button"
            onClick={() => {
              haptics?.tap();
              onClose();
            }}
            className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#B5B1A4] hover:text-[#F5F1E6] font-bold text-sm transition cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
