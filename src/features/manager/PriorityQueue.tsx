import { Icon } from '../../components/Icon';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { Button } from '../../components/m3/Button';
import { formatDate } from '../../lib/format';
import { isHot } from '../../lib/managerFilters';
import { isContested, priorityScore } from '../../lib/score';
import type { Report } from '../../types';

/** Fila com score de prioridade transparente (RF12). */
export function PriorityQueue({
  reports,
  selectedId,
  onSelect,
  onAnalyze,
  onResolve,
  onReopen,
}: {
  reports: Report[];
  selectedId: string | null;
  onSelect: (r: Report) => void;
  onAnalyze: (r: Report) => void;
  onResolve: (r: Report) => void;
  onReopen: (r: Report) => void;
}) {
  const now = new Date();
  if (!reports.length)
    return (
      <p className="flex items-center gap-3 p-4 type-body-large text-on-surface-variant">
        <Icon name="search" />
        Nenhum relato com estes filtros.
      </p>
    );

  return (
    <ol className="space-y-3" aria-label="Fila de prioridade">
      {reports.map((r, i) => {
        const s = priorityScore(r, now);
        const hot = isHot(r, now);
        const selected = selectedId === r.id;
        return (
          <li
            key={r.id}
            className={`rounded-corner-lg p-4 transition-colors duration-200 ease-effects ${
              selected ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-low'
            }`}
          >
            <button
              type="button"
              className="state-layer -m-2 block w-[calc(100%+1rem)] rounded-corner-md p-2 text-left"
              onClick={() => onSelect(r)}
              aria-label={`Ver no mapa: posição ${i + 1}, protocolo ${r.protocol}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid h-8 min-w-8 place-items-center rounded-corner-sm bg-surface-container-highest px-2 type-title-medium-emphasized">
                  {i + 1}
                </span>
                <CategoryBadge id={r.category} />
                <StatusBadge status={r.status} />
                {hot && (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-corner-sm bg-error pr-3 pl-2 type-title-medium text-on-error">
                    <Icon name="local_fire_department" size={18} />
                    Em alta
                  </span>
                )}
                {r.status === 'resolvido' && isContested(r) && (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-corner-sm bg-error-container pr-3 pl-2 type-title-medium text-on-error-container">
                    <Icon name="warning" size={18} />
                    Contestado
                  </span>
                )}
              </div>
              <p className="mt-3 type-title-medium-emphasized">
                {r.neighborhood ?? 'Bairro não identificado'} · <span className="font-mono">{r.protocol}</span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 type-body-large text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="visibility" size={20} />
                  {r.confirmations} {r.confirmations === 1 ? 'confirmação' : 'confirmações'}
                </span>
                <span>última {formatDate(r.lastConfirmationAt)}</span>
                <span>aberto em {formatDate(r.createdAt)}</span>
              </p>
              <p className="mt-3 rounded-corner-md bg-surface-container-highest px-3 py-2 type-body-large text-on-surface">
                <strong className="type-body-large-emphasized">Prioridade {s.total}</strong> = ({s.confirmations} {s.confirmations === 1 ? 'pessoa' : 'pessoas'} × {s.daysOpen} {s.daysOpen === 1 ? 'dia' : 'dias'})
                {s.dengueBonus ? ` + ${s.dengueBonus} dengue` : ''}
                {s.equityWeight ? (
                  <span title="Bairro relata pouco para o número de moradores (Censo 2022)"> + {s.equityWeight} equidade</span>
                ) : (
                  ''
                )}
              </p>
            </button>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.status === 'recebido' && (
                <Button variant="tonal" icon="manage_search" onClick={() => onAnalyze(r)}>
                  Em andamento
                </Button>
              )}
              {r.status !== 'resolvido' && (
                <Button icon="task_alt" onClick={() => onResolve(r)}>
                  Resolver
                </Button>
              )}
              {r.status === 'resolvido' && (
                <Button variant="outlined" icon="undo" onClick={() => onReopen(r)}>
                  Reabrir
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
