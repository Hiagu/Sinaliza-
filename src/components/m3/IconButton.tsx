import type { ButtonHTMLAttributes } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

/** Botao de icone M3: `label` obrigatorio (nome acessivel). Area de toque sempre >= 48dp. */
export function IconButton({
  icon,
  label,
  outlined,
  className = '',
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & {
  icon: IconName;
  label: string;
  outlined?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`state-layer relative inline-grid size-10 shrink-0 place-items-center rounded-full text-on-surface-variant transition-[border-radius] duration-350 ease-spatial-fast after:absolute after:-inset-1 active:rounded-corner-md disabled:text-on-surface/38 ${outlined ? 'border border-outline-variant' : ''} ${className}`}
      {...props}
    >
      <Icon name={icon} size={24} />
    </button>
  );
}
