import { useMemo } from 'react';
import { Icon } from '../../components/Icon';
import { getCategory } from '../../lib/categories';
import type { IconName } from '../../lib/icons';
import { averageResolutionDays, countByCategory, weeklySeries } from '../../lib/managerStats';
import type { Report } from '../../types';
import { BarList } from './charts/BarList';
import { WeeklyChart } from './charts/WeeklyChart';

const WEEKS = 8;

function formatDays(d: number | null): string {
  if (d === null) return '—';
  if (d < 1) return 'menos de 1 dia';
  const n = Math.round(d);
  return n === 1 ? '1 dia' : `${n} dias`;
}

/** Aba Graficos: recebidos x resolvidos por semana, tipos de problema e tempo para resolver. */
export function ChartsPanel({ reports }: { reports: Report[] }) {
  const weeks = useMemo(() => weeklySeries(reports, WEEKS), [reports]);
  const byCategory = useMemo(() => countByCategory(reports), [reports]);
  const avg = useMemo(() => averageResolutionDays(reports), [reports]);
  const received = weeks.reduce((a, w) => a + w.received, 0);
  const resolved = weeks.reduce((a, w) => a + w.resolved, 0);

  const tiles: { label: string; value: string; icon: IconName }[] = [
    { label: `Recebidos nas últimas ${WEEKS} semanas`, value: String(received), icon: 'inbox' },
    { label: `Resolvidos nas últimas ${WEEKS} semanas`, value: String(resolved), icon: 'task_alt' },
    { label: 'Tempo médio para resolver', value: formatDays(avg), icon: 'timer' },
  ];

  return (
    <div className="space-y-3">
      <section aria-label="Números do período" className="grid gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="flex items-center gap-4 rounded-corner-xl bg-surface p-4">
            <Icon name={t.icon} size={28} className="text-on-surface-variant" />
            <div>
              <p className="type-headline-medium-emphasized">{t.value}</p>
              <p className="type-body-large text-on-surface-variant">{t.label}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="graf-semanas">
        <h2 id="graf-semanas" className="type-title-large-emphasized">
          Recebidos e resolvidos por semana
        </h2>
        <p className="mb-3 type-body-large text-on-surface-variant">Quando os resolvidos passam dos recebidos, a fila está diminuindo.</p>
        <WeeklyChart data={weeks} />
      </section>

      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="graf-tipos">
        <h2 id="graf-tipos" className="mb-3 type-title-large-emphasized">
          Relatos por tipo de problema
        </h2>
        {byCategory.length ? (
          <BarList
            label="Relatos por tipo de problema"
            items={byCategory.map((c) => ({
              key: c.category,
              value: c.count,
              label: (
                <span className="inline-flex items-center gap-2">
                  <Icon name={getCategory(c.category).icon} size={20} className="text-on-surface-variant" />
                  {c.label}
                </span>
              ),
            }))}
          />
        ) : (
          <p className="type-body-large text-on-surface-variant">Nenhum relato com estes filtros.</p>
        )}
      </section>
    </div>
  );
}
