import type { ButtonHTMLAttributes } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

/**
 * FAB estendido M3: 56dp de altura, canto de 16dp, padding de 16dp e icone de 24dp (spec padrao, usado no mapa).
 * Medium (80dp, canto 20) e large (96dp, canto 28) seguem a escala expressiva.
 * Usado para a acao principal da tela, na zona do polegar.
 */
const SIZE = {
  small: 'h-14 px-4 gap-2 rounded-corner-lg type-title-medium-emphasized',
  medium: 'h-20 px-6 gap-3 rounded-corner-lg-inc type-title-large-emphasized',
  large: 'h-24 px-7 gap-4 rounded-corner-xl type-headline-small-emphasized',
} as const;
const ICON = { small: 24, medium: 28, large: 36 } as const;

export function ExtendedFab({
  icon,
  children,
  size = 'small',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; size?: keyof typeof SIZE }) {
  return (
    <button
      type={type}
      className={`state-layer inline-flex items-center justify-center bg-primary-container text-on-primary-container shadow-elevation-3 transition-[box-shadow,transform] duration-350 ease-spatial-fast hover:shadow-elevation-3 active:scale-[0.98] ${SIZE[size]} ${className}`}
      {...props}
    >
      <Icon name={icon} size={ICON[size]} />
      <span>{children}</span>
    </button>
  );
}
