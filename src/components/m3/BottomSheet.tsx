import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './IconButton';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet modal M3: cantos superiores de 28dp, alca de arraste, scrim 32%.
 * Acessivel: Esc fecha, foco fica preso dentro e volta ao elemento de origem ao fechar.
 */
export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  // onClose costuma ser uma funcao nova a cada render: guardada numa ref, o efeito abaixo
  // roda so ao abrir/fechar. Antes, cada letra digitada devolvia o foco ao primeiro botao (o X).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const sheet = ref.current;
    (sheet?.querySelector<HTMLElement>(FOCUSABLE) ?? sheet)?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Um dialogo aberto por cima (ex.: confirmacao) ja tratou a tecla
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !sheet) return;
      const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center">
      <div className="absolute inset-0 animate-[snz-fade_200ms_var(--ease-effects)] bg-scrim/32" onClick={onClose} aria-hidden="true" />
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[88dvh] w-full max-w-xl animate-[snz-sheet-in_500ms_var(--ease-spatial)] overflow-y-auto rounded-t-corner-xl bg-surface-container-low px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-on-surface shadow-elevation-1 focus:outline-none"
      >
        <div className="flex justify-center py-4" aria-hidden="true">
          <span className="h-1 w-8 rounded-full bg-on-surface-variant/40" />
        </div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 id={titleId} className="type-title-large-emphasized">
            {title}
          </h2>
          <IconButton icon="close" label="Fechar" onClick={onClose} />
        </div>
        {children}
      </section>
    </div>
  );
}
