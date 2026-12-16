import { useId, useState } from 'react';
import { ExternalLink, MessageSquarePlus, X } from 'lucide-react';
import ModalShell from './ModalShell';

const rawFeedbackUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_FEEDBACK_URL
    : '';

export const FEEDBACK_FORM_URL =
  typeof rawFeedbackUrl === 'string' ? rawFeedbackUrl.trim() : '';

export default function FeedbackButton({ variant = 'subtle', onAction }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const titleId = useId();
  const hasUrl = Boolean(FEEDBACK_FORM_URL);

  const handleFallbackClick = () => {
    onAction?.();
    setInfoOpen(true);
  };

  let trigger = null;

  if (variant === 'menu') {
    const className =
      'w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] flex items-center justify-between gap-3 text-left transition cursor-pointer';
    const content = (
      <>
        <span className="flex items-center gap-2.5 text-sm font-semibold text-[#F5F1E6]">
          <MessageSquarePlus className="w-4 h-4 text-[#E5A93C]" aria-hidden="true" />
          <span>Sugerencias / Reportar fallo</span>
        </span>
        <ExternalLink className="w-4 h-4 text-[#939083] shrink-0" aria-hidden="true" />
      </>
    );

    trigger = hasUrl ? (
      <a
        href={FEEDBACK_FORM_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onAction}
        className={className}
      >
        {content}
      </a>
    ) : (
      <button type="button" onClick={handleFallbackClick} className={className}>
        {content}
      </button>
    );
  } else if (variant === 'card') {
    const className =
      'w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.14)] text-[#B5B1A4] hover:text-[#F5F1E6] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer';
    const content = (
      <>
        <MessageSquarePlus className="w-4 h-4 text-[#E5A93C] shrink-0" aria-hidden="true" />
        <span>¿Qué mejorarías? Enviar sugerencia o fallo</span>
        {hasUrl && <ExternalLink className="w-3.5 h-3.5 text-[#939083] shrink-0" aria-hidden="true" />}
      </>
    );

    trigger = hasUrl ? (
      <a
        href={FEEDBACK_FORM_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onAction}
        className={className}
      >
        {content}
      </a>
    ) : (
      <button type="button" onClick={handleFallbackClick} className={className}>
        {content}
      </button>
    );
  } else {
    const className =
      'w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#151B17] hover:bg-[#1E2621] border border-[rgba(236,231,218,0.10)] text-[#B5B1A4] hover:text-[#F5F1E6] font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer';
    const content = (
      <>
        <MessageSquarePlus className="w-4 h-4 text-[#E5A93C] shrink-0" aria-hidden="true" />
        <span>Sugerencias / Reportar fallo</span>
        {hasUrl && <ExternalLink className="w-3.5 h-3.5 text-[#939083] shrink-0" aria-hidden="true" />}
      </>
    );

    trigger = hasUrl ? (
      <a
        href={FEEDBACK_FORM_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onAction}
        className={className}
      >
        {content}
      </a>
    ) : (
      <button type="button" onClick={handleFallbackClick} className={className}>
        {content}
      </button>
    );
  }

  return (
    <>
      {trigger}

      {!hasUrl && (
        <ModalShell
          isOpen={infoOpen}
          onClose={() => setInfoOpen(false)}
          titleId={titleId}
          dismissible
          maxWidthClass="max-w-sm"
        >
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-[#E5A93C] flex items-center justify-center shrink-0">
                  <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3
                  id={titleId}
                  className="font-display text-lg font-bold text-[#F5F1E6] leading-tight"
                >
                  Sugerencias y fallos
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                aria-label="Cerrar"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E2621] hover:bg-[#27312B] text-[#B5B1A4] hover:text-[#F5F1E6] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-[#B5B1A4] leading-relaxed">
              El enlace al formulario de feedback todavía no está configurado en este despliegue.
              Añade <code className="text-xs font-mono text-[#F5F1E6]">VITE_FEEDBACK_URL</code> en
              las variables de entorno de Vercel para abrir tu Google Form directamente.
            </p>

            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E5A93C] hover:bg-[#ebb655] text-[#12100B] font-bold text-sm transition cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
}
