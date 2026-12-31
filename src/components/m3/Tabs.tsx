import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Rotulo para telas estreitas (abaixo de 600dp), para todas as abas caberem sem rolar */
  shortLabel?: string;
  icon?: IconName;
}

/**
 * Abas primarias M3: 48dp (64dp com icone), indicador de 3dp com cantos
 * arredondados sob o rotulo, setas do teclado movem entre as abas (padrao ARIA).
 */
export function Tabs<T extends string>({
  label,
  items,
  value,
  onChange,
  children,
}: {
  label: string;
  items: TabItem<T>[];
  value: T;
  onChange: (v: T) => void;
  children: ReactNode;
}) {
  const base = useId();
  const refs = useRef(new Map<T, HTMLButtonElement>());

  function onKeyDown(e: KeyboardEvent) {
    const i = items.findIndex((t) => t.value === value);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const t = items[(next + items.length) % items.length];
    onChange(t.value);
    refs.current.get(t.value)?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex overflow-x-auto border-b border-outline-variant [scrollbar-width:none]">
        {items.map((t) => {
          const selected = t.value === value;
          return (
            <button
              key={t.value}
              ref={(el) => {
                if (el) refs.current.set(t.value, el);
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${t.value}`}
              aria-selected={selected}
              aria-controls={`${base}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(t.value)}
              aria-label={t.shortLabel ? t.label : undefined}
              className={`state-layer relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-2 type-title-medium sm:min-w-24 sm:px-4 ${
                t.icon ? 'h-16' : 'h-12'
              } ${selected ? 'text-primary' : 'text-on-surface-variant'}`}
            >
              {t.icon && <Icon name={t.icon} />}
              <span className="relative whitespace-nowrap">
                {t.shortLabel ? (
                  <>
                    <span className="sm:hidden">{t.shortLabel}</span>
                    <span className="max-sm:hidden">{t.label}</span>
                  </>
                ) : (
                  t.label
                )}
                {selected && <span aria-hidden="true" className={`absolute inset-x-0 h-[3px] rounded-t-full bg-primary ${t.icon ? '-bottom-[9px]' : '-bottom-[13px]'}`} />}
              </span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${value}`} tabIndex={-1}>
        {children}
      </div>
    </>
  );
}
