import { useState } from 'react';
import { Button } from '../../../components/m3/Button';
import type { WeekPoint } from '../../../lib/managerStats';
import { niceTicks } from './scale';

const SERIES = [
  { key: 'received', label: 'Recebidos', color: 'var(--snz-chart-1)' },
  { key: 'resolved', label: 'Resolvidos', color: 'var(--snz-chart-2)' },
] as const;

const dayMonth = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/**
 * Colunas agrupadas por semana (recebidos x resolvidos). Barras finas (ate 24px) com ponta
 * arredondada, legenda sempre visivel, detalhe ao passar o mouse ou focar e opcao de tabela.
 */
export function WeeklyChart({ data }: { data: WeekPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const ticks = niceTicks(Math.max(...data.flatMap((p) => [p.received, p.resolved])));
  const top = ticks[ticks.length - 1];
  const describe = (p: WeekPoint) => `Semana de ${dayMonth(p.start)}: ${p.received} recebidos, ${p.resolved} resolvidos`;

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ul className="flex gap-4 type-body-large text-on-surface-variant" aria-label="Legenda">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-[3px]" style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
        <Button variant="text" size="s" icon={asTable ? 'bar_chart' : 'table_view'} onClick={() => setAsTable(!asTable)}>
          {asTable ? 'Ver gráfico' : 'Ver tabela'}
        </Button>
      </div>

      {asTable ? (
        <table className="w-full type-body-large">
          <thead className="text-left text-on-surface-variant">
            <tr>
              <th className="py-2 font-medium">Semana de</th>
              {SERIES.map((s) => (
                <th key={s.key} className="py-2 text-right font-medium">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {data.map((p) => (
              <tr key={p.start.toISOString()} className="border-t border-outline-variant">
                <td className="py-2">{dayMonth(p.start)}</td>
                <td className="py-2 text-right">{p.received}</td>
                <td className="py-2 text-right">{p.resolved}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex gap-2">
          {/* Eixo Y: marcas limpas, texto em cor de texto */}
          <div className="relative h-48 w-6 shrink-0 text-right text-[0.75rem] tabular-nums text-on-surface-variant" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>
                {t}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-48">
              {ticks.map((t) => (
                <span key={t} aria-hidden="true" className="absolute inset-x-0 h-px bg-outline-variant" style={{ bottom: `${(t / top) * 100}%` }} />
              ))}
              <ol className="absolute inset-0 flex" aria-label="Relatos por semana">
                {data.map((p, i) => (
                  <li key={p.start.toISOString()} className="relative flex flex-1 justify-center">
                    {/* Alvo do toque/foco e a coluna inteira, maior que as barras */}
                    <button
                      type="button"
                      aria-label={describe(p)}
                      onPointerEnter={() => setActive(i)}
                      onPointerLeave={() => setActive(null)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      className={`flex h-full w-full max-w-16 items-end justify-center gap-[2px] rounded-corner-xs focus-visible:outline-3 focus-visible:outline-primary ${
                        active === i ? 'bg-on-surface/5' : ''
                      }`}
                    >
                      {SERIES.map((s) => (
                        <span
                          key={s.key}
                          aria-hidden="true"
                          className="w-full max-w-6 rounded-t-[4px]"
                          style={{ height: `${(p[s.key] / top) * 100}%`, background: s.color }}
                        />
                      ))}
                    </button>
                    {active === i && (
                      <div
                        role="presentation"
                        className={`pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-corner-sm bg-inverse-surface px-3 py-2 text-inverse-on-surface shadow-elevation-2 ${
                          i > data.length / 2 ? 'right-0' : 'left-0'
                        }`}
                      >
                        <p className="type-body-large">Semana de {dayMonth(p.start)}</p>
                        {SERIES.map((s) => (
                          <p key={s.key} className="flex items-center gap-2 type-body-large">
                            <span aria-hidden="true" className="h-[2px] w-3" style={{ background: s.color }} />
                            <strong className="font-medium tabular-nums">{p[s.key]}</strong> {s.label.toLowerCase()}
                          </p>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <ol className="mt-1 flex text-[0.75rem] text-on-surface-variant" aria-hidden="true">
              {data.map((p, i) => (
                <li key={p.start.toISOString()} className="flex-1 text-center">
                  {/* Em telas estreitas, rotulo em semanas alternadas para nao encavalar */}
                  <span className={i % 2 && data.length > 6 ? 'max-sm:invisible' : ''}>{dayMonth(p.start)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </figure>
  );
}
