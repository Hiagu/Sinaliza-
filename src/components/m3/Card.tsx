import type { HTMLAttributes } from 'react';

/** Cards M3: filled (surface-container-highest), elevated e outlined; canto de 12dp. */
const VARIANT = {
  filled: 'bg-surface-container-highest',
  elevated: 'bg-surface-container-low shadow-elevation-1',
  outlined: 'border border-outline-variant bg-surface',
} as const;

export function Card({ variant = 'filled', className = '', ...props }: HTMLAttributes<HTMLDivElement> & { variant?: keyof typeof VARIANT }) {
  return <div className={`rounded-corner-md text-on-surface ${VARIANT[variant]} ${className}`} {...props} />;
}
