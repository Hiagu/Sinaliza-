import { getCategory, STATUS_ICON, STATUS_LABEL } from '../../lib/categories';
import type { CategoryId, Status } from '../../types';
import { Icon } from '../Icon';

/** Rotulo de categoria: icone + texto sobre o container da cor da categoria (nunca so cor). */
export function CategoryBadge({ id }: { id: CategoryId }) {
  const c = getCategory(id);
  return (
    <span
      className="inline-flex h-8 items-center gap-1.5 rounded-corner-sm pr-3 pl-2 type-title-medium"
      style={{ background: c.container, color: c.onContainer }}
    >
      <Icon name={c.icon} size={18} />
      {c.label}
    </span>
  );
}

const STATUS_STYLE: Record<Status, { bg: string; fg: string }> = {
  recebido: { bg: 'var(--md-sys-color-surface-container-highest)', fg: 'var(--md-sys-color-on-surface)' },
  em_analise: { bg: 'var(--md-cat-iluminacao-container)', fg: 'var(--md-cat-iluminacao-on-container)' },
  resolvido: { bg: 'var(--md-cat-lixo-container)', fg: 'var(--md-cat-lixo-on-container)' },
};

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS_STYLE[status];
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-corner-sm pr-3 pl-2 type-title-medium" style={{ background: s.bg, color: s.fg }}>
      <Icon name={STATUS_ICON[status]} size={18} />
      {STATUS_LABEL[status]}
    </span>
  );
}
