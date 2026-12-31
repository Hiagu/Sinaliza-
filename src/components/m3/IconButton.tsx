import type { ButtonHTMLAttributes } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

type Variant = 'standard' | 'filled' | 'tonal' | 'outlined';

const VARIANT: Record<Variant, string> = {
  standard: 'text-on-surface-variant',
  filled: 'bg-primary text-on-primary',
  tonal: 'bg-secondary-container text-on-secondary-container',
  outlined: 'border border-outline-variant text-on-surface-variant',
};

/** Botao de icone M3: `label` obrigatorio (nome acessivel). Area de toque sempre >= 48dp. */
export function IconButton({
  icon,
  label,
  variant = 'standard',
  size = 's',
  selected,
  className = '',
  type = 'button',
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: IconName;
  label: string;
  variant?: Variant;
  size?: 's' | 'm';
  selected?: boolean;
}) {
  const box = size === 'm' ? 'size-14' : 'size-10 after:absolute after:-inset-1';
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={selected}
      className={`state-layer relative inline-grid shrink-0 place-items-center rounded-full transition-[border-radius] duration-350 ease-spatial-fast active:rounded-corner-md disabled:text-on-surface/38 ${box} ${VARIANT[variant]} ${className}`}
      {...props}
    >
      <Icon name={icon} size={24} />
    </button>
  );
}
