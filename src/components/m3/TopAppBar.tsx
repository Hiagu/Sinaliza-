import type { ReactNode } from 'react';

/** Top app bar pequena M3: 64dp, titulo title-large, acoes a direita, respeita a area segura do iOS. */
export function TopAppBar({ title, leading, actions, children }: { title: ReactNode; leading?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <header className="z-[500] bg-surface pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-1 px-1">
        {leading ?? <span className="w-3" />}
        <h1 className="min-w-0 flex-1 truncate px-1 type-title-large-emphasized text-on-surface">{title}</h1>
        {actions && <div className="flex items-center gap-1 pr-1">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
