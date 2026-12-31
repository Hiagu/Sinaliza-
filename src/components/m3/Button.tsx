import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated';
export type ButtonSize = 'xs' | 's' | 'm' | 'l' | 'xl';

/**
 * Botao Material 3 Expressive (m3.material.io/components/buttons/specs):
 * tamanhos XS–XL, formato redondo ou quadrado e mudanca de forma ao pressionar.
 * XS e S tem area de toque estendida para 48dp.
 */
const SIZE: Record<ButtonSize, { box: string; icon: number; square: string; pressed: string }> = {
  xs: { box: 'h-8 px-3 gap-1 type-title-medium', icon: 20, square: 'rounded-corner-md', pressed: 'active:rounded-corner-sm' },
  s: { box: 'h-10 px-4 gap-2 type-title-medium', icon: 20, square: 'rounded-corner-md', pressed: 'active:rounded-corner-sm' },
  m: { box: 'h-14 px-6 gap-2 type-title-medium', icon: 24, square: 'rounded-corner-lg', pressed: 'active:rounded-corner-md' },
  l: { box: 'h-24 px-12 gap-3 type-headline-small', icon: 32, square: 'rounded-corner-xl', pressed: 'active:rounded-corner-lg' },
  xl: { box: 'h-34 px-16 gap-4 type-headline-large', icon: 40, square: 'rounded-corner-xl', pressed: 'active:rounded-corner-lg' },
};

const VARIANT: Record<ButtonVariant, string> = {
  filled: 'bg-primary text-on-primary',
  tonal: 'bg-secondary-container text-on-secondary-container',
  outlined: 'border border-outline-variant text-on-surface-variant',
  text: 'text-primary',
  elevated: 'bg-surface-container-low text-primary shadow-elevation-1',
};

const DISABLED: Record<ButtonVariant, string> = {
  filled: 'disabled:bg-on-surface/10 disabled:text-on-surface/38',
  tonal: 'disabled:bg-on-surface/10 disabled:text-on-surface/38',
  outlined: 'disabled:border-on-surface/12 disabled:text-on-surface/38',
  text: 'disabled:text-on-surface/38',
  elevated: 'disabled:bg-on-surface/10 disabled:text-on-surface/38 disabled:shadow-none',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: 'round' | 'square';
  icon?: IconName;
  trailingIcon?: IconName;
  fullWidth?: boolean;
  children: ReactNode;
}

export function buttonClasses({
  variant = 'filled',
  size = 's',
  shape = 'round',
  fullWidth = false,
}: Pick<ButtonProps, 'variant' | 'size' | 'shape' | 'fullWidth'>): string {
  const s = SIZE[size];
  const touch = size === 'xs' || size === 's' ? 'after:absolute after:inset-x-0 after:top-1/2 after:h-12 after:-translate-y-1/2' : '';
  return [
    'state-layer inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap',
    'transition-[border-radius,background-color,box-shadow] duration-350 ease-spatial-fast',
    'disabled:cursor-not-allowed',
    s.box,
    shape === 'round' ? 'rounded-full' : s.square,
    s.pressed,
    VARIANT[variant],
    DISABLED[variant],
    touch,
    fullWidth ? 'w-full' : '',
  ].join(' ');
}

export function Button({ variant, size = 's', shape, icon, trailingIcon, fullWidth, className = '', children, type = 'button', ...props }: ButtonProps) {
  const iconSize = SIZE[size].icon;
  return (
    <button type={type} className={`${buttonClasses({ variant, size, shape, fullWidth })} ${className}`} {...props}>
      {icon && <Icon name={icon} size={iconSize} />}
      <span>{children}</span>
      {trailingIcon && <Icon name={trailingIcon} size={iconSize} />}
    </button>
  );
}
