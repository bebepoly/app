import { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import ModalShell from './ModalShell';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
}) {
  const titleId = useId();
  const isDanger = tone === 'danger';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleId={titleId}
      dismissible
      maxWidthClass="max-w-sm"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              isDanger
                ? 'bg-[#E05252]/15 border-[#E05252]/35 text-[#E05252]'
                : 'bg-[#E5A93C]/15 border-[#E5A93C]/35 text-[#E5A93C]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id={titleId}
              className="font-display text-lg font-bold text-[#F5F1E6] leading-snug"
            >
              {title}
            </h3>
            {description && (
              <p className="text-sm text-[#B5B1A4] mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] font-semibold text-sm transition cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer ${
              isDanger
                ? 'bg-[#E05252] hover:bg-[#ea6666] text-[#F5F1E6]'
                : 'bg-[#E5A93C] hover:bg-[#ebb655] text-[#12100B]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
