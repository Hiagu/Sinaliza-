/**
 * Indicadores M3 Expressive.
 * LoadingIndicator: forma de 38dp em conteiner de 48dp que gira e muda de contorno (esperas curtas).
 * LinearProgress: trilho com folga de 4dp e ponto de parada no fim (stop indicator).
 */
export function LoadingIndicator({ label = 'Carregando…', inline = false }: { label?: string; inline?: boolean }) {
  return (
    <div role="status" className={`flex items-center gap-3 text-on-surface-variant ${inline ? '' : 'justify-center p-8'}`}>
      <span className="grid size-12 place-items-center" aria-hidden="true">
        <span className="snz-loading size-[38px] bg-primary" />
      </span>
      <span className="type-body-large">{label}</span>
    </div>
  );
}

export function LinearProgress({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label} className="relative flex h-1 w-full items-center gap-1">
      <span className="h-full rounded-full bg-primary transition-[width] duration-500 ease-spatial" style={{ width: `${pct}%` }} />
      <span className="h-full flex-1 rounded-full bg-secondary-container" />
      <span className="absolute right-0 size-1 rounded-full bg-primary" />
    </div>
  );
}
