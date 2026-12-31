import { ICON_VIEWBOX, ICONS, type IconName } from '../lib/icons';

/**
 * Icone Material Symbols. Decorativo por padrao (aria-hidden);
 * passe `label` quando o icone for a unica informacao (ex.: botao so com icone).
 */
export function Icon({ name, size = 24, label, className = '' }: { name: IconName; size?: number; label?: string; className?: string }) {
  return (
    <svg
      viewBox={ICON_VIEWBOX}
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}
