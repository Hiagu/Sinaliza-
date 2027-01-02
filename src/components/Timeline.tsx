import { STATUS_ICON, STATUS_LABEL, STATUS_ORDER } from '../lib/categories';
import { formatDateTime } from '../lib/format';
import type { Report } from '../types';
import { Icon } from './Icon';

/** Linha do tempo publica: Recebido → Em analise → Resolvido (Banco Mundial: retorno ao cidadao). */
export function Timeline({ report }: { report: Report }) {
  const current = STATUS_ORDER.indexOf(report.status);
  return (
    <ol aria-label="Linha do tempo do relato">
      {STATUS_ORDER.map((status, i) => {
        const event = [...report.history].reverse().find((e) => e.status === status);
        const done = i <= current;
        const isCurrent = i === current;
        return (
          <li key={status} className="relative flex gap-4 pb-6 last:pb-0" aria-current={isCurrent ? 'step' : undefined}>
            {i < STATUS_ORDER.length - 1 && (
              <span
                className={`absolute top-12 left-[1.4375rem] h-[calc(100%-3rem)] w-0.5 rounded-full ${i < current ? 'bg-primary' : 'bg-outline-variant'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`grid size-12 shrink-0 place-items-center transition-[border-radius] duration-500 ease-spatial ${
                isCurrent
                  ? 'rounded-corner-lg bg-primary text-on-primary'
                  : done
                    ? 'rounded-full bg-primary-container text-on-primary-container'
                    : 'rounded-full border border-outline-variant text-on-surface-variant'
              }`}
              aria-hidden="true"
            >
              <Icon name={done && !isCurrent ? 'check' : STATUS_ICON[status]} />
            </span>
            <div className="min-w-0 pt-1">
              <p className={done ? 'type-title-medium-emphasized' : 'type-title-medium text-on-surface-variant'}>
                {STATUS_LABEL[status]}
                {isCurrent && <span className="sr-only"> (situação atual)</span>}
              </p>
              <p className="type-body-large text-on-surface-variant">{done && event ? formatDateTime(event.at) : 'Aguardando'}</p>
              {done && event?.note && <p className="mt-1 type-body-large wrap-anywhere">“{event.note}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
