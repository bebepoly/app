import { useEffect, useRef } from 'react';

export default function ModalShell({
  isOpen = true,
  onClose,
  titleId,
  dismissible = true,
  maxWidthClass = 'max-w-md',
  children,
  className = '',
}) {
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    if (prevOverflow !== 'hidden') {
      document.body.style.overflow = 'hidden';
    }

    const focusTimer = requestAnimationFrame(() => {
      if (panelRef.current && !panelRef.current.contains(document.activeElement)) {
        panelRef.current.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && dismissible) {
        event.stopPropagation();
        onCloseRef.current?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      const prevEl = previousFocusRef.current;
      if (prevEl && typeof prevEl.focus === 'function' && document.contains(prevEl)) {
        prevEl.focus({ preventScroll: true });
      }
    };
  }, [isOpen, dismissible]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.20)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] pb-safe outline-none animate-sheet-up sm:animate-pop-in ${className}`}
      >
        {/* Subtle bottom-sheet grab handle on mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[rgba(236,231,218,0.20)]" />
        </div>
        {children}
      </div>
    </div>
  );
}
