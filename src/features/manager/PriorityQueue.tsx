import { CategoryBadge, formatDate, StatusBadge } from '../../components/ui';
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
  if (!reports.length) return <p className="p-4 text-muted">Nenhum relato com estes filtros.</p>;

  return (
    <ol className="space-y-3" aria-label="Fila de prioridade">
      {reports.map((r, i) => {
        const s = priorityScore(r, now);
        const hot = isHot(r, now);
        return (
          <li
            key={r.id}
            className={`rounded-3xl border p-4 transition ${selectedId === r.id ? 'border-primary bg-primary-container/40' : 'border-outline/30 bg-surface'}`}
          >
            <button type="button" className="w-full text-left" onClick={() => onSelect(r)} aria-label={`Ver no mapa: posição ${i + 1}, protocolo ${r.protocol}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-muted">#{i + 1}</span>
                <CategoryBadge id={r.category} size="sm" />
                <StatusBadge status={r.status} />
                {hot && <span className="rounded-full bg-danger px-2 py-0.5 text-sm font-semibold text-white">🔥 Em alta</span>}
                {r.status === 'resolvido' && isContested(r) && (
                  <span className="rounded-full bg-[#fff4e0] px-2 py-0.5 text-sm font-semibold text-warning">⚠️ Contestado</span>
                )}
              </div>
              <p className="mt-2 font-medium">
                {r.neighborhood ?? 'Bairro não identificado'} · <span className="font-mono text-sm">{r.protocol}</span>
              </p>
              <p className="text-sm text-muted">
                👀 {r.confirmations} confirmação(ões) · última: {formatDate(r.lastConfirmationAt)} · aberto em {formatDate(r.createdAt)}
              </p>
              <p className="mt-2 rounded-2xl bg-surface-dim px-3 py-2 text-sm" title="Score = (confirmações × dias em aberto) + bônus dengue + peso de equidade">
                <strong className="text-base">Prioridade {s.total}</strong> = ({s.confirmations} conf. × {s.daysOpen} dias)
                {s.dengueBonus ? ` + ${s.dengueBonus} dengue` : ''}
                {s.equityWeight ? ` + ${s.equityWeight} equidade` : ''}
              </p>
            </button>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.status === 'recebido' && (
                <button type="button" onClick={() => onAnalyze(r)} className="min-h-12 rounded-full bg-primary-container px-4 font-semibold text-primary-dark">
                  🔎 Em análise
                </button>
              )}
              {r.status !== 'resolvido' && (
                <button type="button" onClick={() => onResolve(r)} className="min-h-12 rounded-full bg-success px-4 font-semibold text-white">
                  ✅ Resolver
                </button>
              )}
              {r.status === 'resolvido' && (
                <button type="button" onClick={() => onReopen(r)} className="min-h-12 rounded-full bg-primary-container px-4 font-semibold text-primary-dark">
                  ↩️ Reabrir
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
