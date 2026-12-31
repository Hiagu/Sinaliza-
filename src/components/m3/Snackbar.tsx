import { useEffect, useState } from 'react';
import { dismissSnackbar, subscribeSnackbar, type SnackbarMessage } from '../../lib/snackbar';

/** Host do snackbar M3: inverse-surface, canto de 4dp, anunciado por leitores de tela, some apos 6s. */
export function SnackbarHost() {
  const [msg, setMsg] = useState<SnackbarMessage | null>(null);
  useEffect(() => subscribeSnackbar(setMsg), []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(dismissSnackbar, msg.action ? 10000 : 6000);
    return () => clearTimeout(t);
  }, [msg]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[1100] flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {msg && (
        <div
          key={msg.id}
          className="pointer-events-auto flex min-h-12 w-full max-w-xl animate-[snz-sheet-in_350ms_var(--ease-spatial-fast)] items-center gap-2 rounded-corner-xs bg-inverse-surface py-1 pr-2 pl-4 text-inverse-on-surface shadow-elevation-3"
        >
          <p className="flex-1 py-2 type-body-large">{msg.text}</p>
          {msg.action && (
            <button
              type="button"
              className="state-layer min-h-12 rounded-full px-3 type-title-medium text-inverse-primary"
              onClick={() => {
                msg.action?.onClick();
                dismissSnackbar();
              }}
            >
              {msg.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
