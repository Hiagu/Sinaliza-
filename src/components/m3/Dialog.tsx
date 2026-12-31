import { useEffect, useId, useRef, type ReactNode } from 'react';

const FOCUSABLE = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])';

/**
 * Dialogo basico M3 (m3.material.io/components/dialogs): canto de 28dp, padding de 24dp,
 * surface-container-high, titulo headline-small e acoes alinhadas ao fim —
 * dispensar a esquerda, confirmar mais perto da borda. Esc fecha; foco preso e devolvido.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab' && box) {
        const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] grid place-items-center p-6">
      <div className="absolute inset-0 animate-[snz-fade_200ms_var(--ease-effects)] bg-scrim/32" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative w-full max-w-[560px] min-w-[280px] animate-[snz-dialog-in_350ms_var(--ease-spatial-fast)] rounded-corner-xl bg-surface-container-high p-6 text-on-surface shadow-elevation-3"
      >
        <h2 id={titleId} className="mb-4 type-headline-small">
          {title}
        </h2>
        <div id={bodyId} className="type-body-large text-on-surface-variant">
          {children}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}
