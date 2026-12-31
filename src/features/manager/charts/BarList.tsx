import type { ReactNode } from 'react';

export interface BarItem {
  key: string;
  label: ReactNode;
  value: number;
  /** Texto do valor, se diferente do numero (ex.: "12 abertos") */
  valueLabel?: string;
}

/**
 * Barras horizontais de uma serie so: barra fina (16px) com ponta arredondada saindo da
 * mesma linha de base e o valor na ponta, em cor de texto. `stacked` poe o rotulo numa
 * linha propria (nomes longos, como ruas, nao sao cortados).
 */
export function BarList({ items, label, stacked = false }: { items: BarItem[]; label: string; stacked?: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol aria-label={label} className={stacked ? 'space-y-3' : 'space-y-2'}>
      {items.map((i) => (
        <li
          key={i.key}
          className={stacked ? 'space-y-1' : 'grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,14rem)_1fr]'}
        >
          <span className={`block type-body-large text-on-surface ${stacked ? '' : 'truncate'}`}>{i.label}</span>
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="h-4 shrink-0 rounded-r-[4px]"
              style={{ width: `calc((100% - 6rem) * ${i.value / max})`, minWidth: i.value ? 4 : 0, background: 'var(--snz-chart-1)' }}
            />
            <span className="type-body-large whitespace-nowrap tabular-nums text-on-surface-variant">{i.valueLabel ?? i.value}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
