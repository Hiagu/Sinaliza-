import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { getCategory, STATUS_ICON, STATUS_LABEL } from '../lib/categories';
import type { CategoryId, Status } from '../types';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-dark disabled:bg-outline/40',
  secondary: 'bg-primary-container text-primary-dark hover:brightness-95 disabled:opacity-50',
  ghost: 'bg-transparent text-primary hover:bg-primary-container/60 disabled:opacity-50',
  danger: 'bg-danger text-white hover:brightness-110 disabled:opacity-50',
};

/** Botao acessivel: alvo de toque >= 48px (RNF04). */
export function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ step, total }: { step: number; total: number }) {
  const pct = Math.round((step / total) * 100);
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-muted">
        Passo {step} de {total}
      </p>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-surface-dim"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-label={`Passo ${step} de ${total}`}
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CategoryBadge({ id, size = 'md' }: { id: CategoryId; size?: 'sm' | 'md' }) {
  const c = getCategory(id);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold text-white ${size === 'sm' ? 'px-2.5 py-0.5 text-sm' : 'px-3 py-1 text-base'}`}
      style={{ background: c.color }}
    >
      <span aria-hidden="true">{c.icon}</span>
      {c.label}
    </span>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  recebido: 'bg-surface-dim text-on-surface border-outline',
  em_analise: 'bg-[#fff4e0] text-warning border-warning',
  resolvido: 'bg-[#e6f4ea] text-success border-success',
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-semibold ${STATUS_STYLE[status]}`}>
      <span aria-hidden="true">{STATUS_ICON[status]}</span>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Chip({
  selected,
  onClick,
  children,
  color,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  color?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 text-base font-medium transition ${
        selected ? 'border-transparent text-white' : 'border-outline/40 bg-surface text-on-surface'
      }`}
      style={selected ? { background: color ?? 'var(--color-primary)' } : undefined}
    >
      {selected && <span aria-hidden="true">✓</span>}
      {children}
    </button>
  );
}

export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/30" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-outline/40" aria-hidden="true" />
        <div className="mb-2 flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="grid size-12 place-items-center rounded-full text-2xl hover:bg-surface-dim" aria-label="Fechar">
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 p-6 text-muted">
      <span className="size-6 animate-spin rounded-full border-4 border-primary border-t-transparent" aria-hidden="true" />
      {label}
    </div>
  );
}
