import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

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
  role = 'alertdialog',
  blur = false,
  icon,
}: {
  /** Dialogo com icone (M3): icone no topo e titulo centralizado. */
  icon?: IconName;
  role?: 'alertdialog' | 'dialog';
  /** Desfoca o fundo: usado quando o dialogo e o unico foco da tela (ex.: tutorial). */
  blur?: boolean;
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();
  // onClose costuma ser uma funcao nova a cada render: guardada numa ref, o efeito abaixo
  // roda so ao abrir/fechar. Antes, cada letra digitada devolvia o foco ao primeiro botao (o X).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // preventDefault na fase de captura: um bottom sheet por baixo ve a tecla ja tratada e nao fecha junto
        e.preventDefault();
        onCloseRef.current();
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
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  // Portal no body: dentro de um bottom sheet (que rola e anima com transform), o "fixed" ficaria preso a ele
  return createPortal(
    <div className="fixed inset-0 z-[1100] grid place-items-center p-6 max-[359px]:p-3">
      <div className={`absolute inset-0 animate-[snz-fade_200ms_var(--ease-effects)] ${blur ? 'bg-scrim/40 backdrop-blur-md' : 'bg-scrim/32'}`} onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[560px] min-w-[280px] flex-col animate-[snz-dialog-in_350ms_var(--ease-spatial-fast)] rounded-corner-xl bg-surface-container-high p-6 text-on-surface shadow-elevation-3 max-[359px]:p-4"
      >
        <div className="min-h-0 overflow-y-auto">
          {icon && (
            <span className="mx-auto mb-4 grid size-16 place-items-center rounded-corner-lg bg-primary-container text-on-primary-container [@media(max-height:600px)]:hidden" aria-hidden="true">
              <Icon name={icon} size={32} />
            </span>
          )}
          <h2 id={titleId} className={`mb-4 type-headline-small ${icon ? 'text-center' : ''}`}>
            {title}
          </h2>
          <div id={bodyId} className="type-body-large text-on-surface-variant">
            {children}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2 pt-4">{actions}</div>
      </div>
    </div>,
    document.body,
  );
}
