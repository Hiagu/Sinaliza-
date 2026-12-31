import { STATUS_ICON, STATUS_LABEL, STATUS_ORDER } from '../lib/categories';
import type { Report } from '../types';
import { formatDateTime } from './ui';

/** Linha do tempo publica: Recebido → Em analise → Resolvido (Banco Mundial: retorno ao cidadao). */
export function Timeline({ report }: { report: Report }) {
  const current = STATUS_ORDER.indexOf(report.status);
  return (
    <ol className="space-y-0" aria-label="Linha do tempo do relato">
      {STATUS_ORDER.map((status, i) => {
        const event = [...report.history].reverse().find((e) => e.status === status);
        const done = i <= current;
        const isCurrent = i === current;
        return (
          <li key={status} className="relative flex gap-3 pb-5 last:pb-0" aria-current={isCurrent ? 'step' : undefined}>
            {i < STATUS_ORDER.length - 1 && (
              <span className={`absolute top-10 left-5 h-[calc(100%-2.5rem)] w-0.5 ${i < current ? 'bg-primary' : 'bg-outline/30'}`} aria-hidden="true" />
            )}
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full border-2 text-lg ${
                done ? 'border-primary bg-primary-container' : 'border-outline/30 bg-surface grayscale'
              }`}
              aria-hidden="true"
            >
              {STATUS_ICON[status]}
            </span>
            <div className="pt-1.5">
              <p className={`font-semibold ${done ? '' : 'text-muted'}`}>
                {STATUS_LABEL[status]} {isCurrent && <span className="text-sm font-normal text-primary">(situação atual)</span>}
              </p>
              <p className="text-sm text-muted">{done && event ? formatDateTime(event.at) : 'Aguardando'}</p>
              {done && event?.note && <p className="mt-1 text-sm">“{event.note}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
