import type { ReactNode } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

/**
 * Chip de filtro M3: 32dp visuais, area de toque de 48dp, canto de 8dp,
 * padding de 16dp (8dp do lado do icone), icone de 18dp.
 * Selecionado usa secondary-container + icone de check (nunca so cor).
 */
export function FilterChip({
  selected,
  onClick,
  icon,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: IconName;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`state-layer relative inline-flex h-8 shrink-0 items-center gap-2 rounded-corner-sm type-title-medium transition-colors duration-200 ease-effects after:absolute after:inset-x-0 after:top-1/2 after:h-12 after:-translate-y-1/2 ${
        selected ? 'bg-secondary-container text-on-secondary-container' : 'border border-outline-variant text-on-surface-variant'
      } ${selected || icon ? 'pr-4 pl-2' : 'px-4'
      }`}
    >
      {selected ? <Icon name="check" size={18} /> : icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}
