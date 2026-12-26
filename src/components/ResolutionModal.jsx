import { useId } from 'react';
import { CheckCircle2, Receipt } from 'lucide-react';
import { BOARD_TILES } from '../data/boardData';
import { formatDrink } from '../utils/drinkEngine';
import DistributeDrinksModal from './DistributeDrinksModal';
import ModalShell from './ModalShell';
import CardModalBody from './modals/CardModalBody';
import PropertyModalBody, { PropertyDeedHeader } from './modals/PropertyModalBody';
import { PotIcon } from './icons/DrinkIcons';

export default function ResolutionModal({
  gameState,
  haptics,
  isOnlineRoom = false,
  myPlayerId = null,
  busy = false,
  onResolveBuy,
  onResolveUpgrade,
  onResolveRent,
  onResolveTax,
  onResolveDistribute,
  onChooseC5Target,
  onResolveCard,
  onDismissInfo,
}) {
  const titleId = useId();
  const modal = gameState.modalQueue?.[0];
  if (!modal) return null;

  const modalKey =
    modal.id ||
    `${modal.kind}_${modal.tileId ?? ''}_${modal.card?.id ?? ''}_${gameState.modalQueue.length}`;

  return (
    <ModalShell
      isOpen
      dismissible={false}
      titleId={titleId}
      maxWidthClass="max-w-md"
    >
      <div className="p-5">
        <ModalContent
          key={modalKey}
          gameState={gameState}
          modal={modal}
          titleId={titleId}
          haptics={haptics}
          isOnlineRoom={isOnlineRoom}
          myPlayerId={myPlayerId}
          busy={busy}
          onResolveBuy={onResolveBuy}
          onResolveUpgrade={onResolveUpgrade}
          onResolveRent={onResolveRent}
          onResolveTax={onResolveTax}
          onResolveDistribute={onResolveDistribute}
          onChooseC5Target={onChooseC5Target}
          onResolveCard={onResolveCard}
          onDismissInfo={onDismissInfo}
        />
      </div>
    </ModalShell>
  );
}

function ModalContent({
  gameState,
  modal,
  titleId,
  haptics,
  isOnlineRoom,
  myPlayerId,
  busy,
  onResolveBuy,
  onResolveUpgrade,
  onResolveRent,
  onResolveTax,
  onResolveDistribute,
  onChooseC5Target,
  onResolveCard,
  onDismissInfo,
}) {
  const drinkPreset = gameState.drinkPreset || 'clasico';

  if (modal.kind === 'distribute') {
    return (
      <DistributeDrinksModal
        gameState={gameState}
        modal={modal}
        titleId={titleId}
        haptics={haptics}
        busy={busy}
        onConfirm={(allocations) => onResolveDistribute(modal, allocations)}
      />
    );
  }

  if (modal.kind === 'buy' || modal.kind === 'upgrade' || modal.kind === 'rent') {
    return (
      <PropertyModalBody
        gameState={gameState}
        modal={modal}
        titleId={titleId}
        haptics={haptics}
        isOnlineRoom={isOnlineRoom}
        myPlayerId={myPlayerId}
        busy={busy}
        onResolveBuy={onResolveBuy}
        onResolveUpgrade={onResolveUpgrade}
        onResolveRent={onResolveRent}
      />
    );
  }

  if (modal.kind === 'card') {
    return (
      <CardModalBody
        gameState={gameState}
        modal={modal}
        titleId={titleId}
        haptics={haptics}
        isOnlineRoom={isOnlineRoom}
        myPlayerId={myPlayerId}
        busy={busy}
        onChooseC5Target={onChooseC5Target}
        onResolve={(payload) => onResolveCard(modal, payload)}
      />
    );
  }

  if (modal.kind === 'tax') {
    const taxDrinkLabel = formatDrink(modal.drink, drinkPreset, { withEmoji: false });

    return (
      <div className="space-y-4">
        {modal.banner && <Banner text={modal.banner} />}

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#E05252]/15 border border-[#E05252]/40 text-[#E05252] flex items-center justify-center mx-auto">
            <Receipt className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2
            id={titleId}
            className="font-display text-2xl font-extrabold text-[#F5F1E6] leading-tight"
          >
            {modal.title}
          </h2>
          {modal.description && (
            <p className="text-sm text-[#B5B1A4]">{modal.description}</p>
          )}
        </div>

        <div className="rounded-2xl bg-[#0D110E] border border-[#E05252]/45 p-4 text-center space-y-2">
          <p className="font-display text-3xl font-extrabold text-[#F5F1E6] tabular-nums">
            {taxDrinkLabel}
          </p>
          <p className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#2D8A56] tabular-nums">
            <PotIcon className="w-4 h-4" />
            <span>+{modal.potAdd} al bote del Parking Gratuito</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            haptics?.penalty();
            onResolveTax(modal.tileId, modal.drink, modal.potAdd);
          }}
          className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-display font-extrabold text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <span>Bebido · Continuar</span>
        </button>
      </div>
    );
  }

  // Generic info modal (jail stay, visiting, skipped turn, 3 doubles, etc.)
  const tile = modal.tileId != null ? BOARD_TILES[modal.tileId] : null;
  const accentClasses =
    modal.accent === 'rose'
      ? 'border-[#E05252]/50 bg-[#E05252]/10'
      : modal.accent === 'emerald'
        ? 'border-[#2D8A56]/50 bg-[#2D8A56]/10'
        : modal.accent === 'amber'
          ? 'border-[#E5A93C]/50 bg-[#E5A93C]/10'
          : 'border-[rgba(236,231,218,0.14)] bg-[#0D110E]';

  return (
    <div className="space-y-4">
      {modal.banner && <Banner text={modal.banner} />}
      {tile && <PropertyDeedHeader tile={tile} badge={`Casilla #${tile.id}`} />}
      <div className={`rounded-2xl border p-4 text-center space-y-2 ${accentClasses}`}>
        <h2
          id={titleId}
          className="font-display text-xl font-extrabold text-[#F5F1E6] leading-tight"
        >
          {modal.title}
        </h2>
        <p className="text-sm text-[#B5B1A4] leading-relaxed">{modal.description}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          haptics?.tap();
          onDismissInfo();
        }}
        className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#E5A93C] hover:bg-[#eab555] text-[#12100B] font-display font-extrabold text-base transition cursor-pointer"
      >
        Continuar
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
