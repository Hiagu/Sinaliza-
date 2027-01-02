import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { Card } from '../../components/m3/Card';
import { getCategory } from '../../lib/categories';
import { placeLabel } from '../../lib/place';
import { isContested, urgency, URGENCY_LABEL, type UrgencyLevel } from '../../lib/score';
import type { Report } from '../../types';

const PAGE = 4;
const LEVELS: UrgencyLevel[] = [0, 1, 2];
const DOT: Record<UrgencyLevel, string> = { 0: 'bg-error', 1: 'bg-[var(--md-cat-iluminacao)]', 2: 'bg-outline' };

export function Reasons({ report }: { report: Report }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 type-body-medium text-on-surface-variant">
      {urgency(report).reasons.map((r) => (
        <span key={r.text} className="inline-flex items-center gap-1">
          <Icon name={r.icon} size={16} />
          {r.text}
        </span>
      ))}
    </span>
  );
}

/** Fila do dia em tres colunas por urgencia. `reports` ja chega ordenado. */
export function UrgencyBoard({ reports, onOpen }: { reports: Report[]; onOpen: (r: Report) => void }) {
  const [expanded, setExpanded] = useState<UrgencyLevel[]>([]);
  // Na fila: o que esta aberto e os consertos contestados
  const queue = reports.filter((r) => r.status !== 'resolvido' || isContested(r));

  return (
    <div className="grid items-start gap-3 lg:grid-cols-3">
      {LEVELS.map((level) => {
        const list = queue.filter((r) => urgency(r).level === level);
        const all = expanded.includes(level);
        return (
          <section key={level} aria-labelledby={`nivel-${level}`} className="space-y-2">
            <h2 id={`nivel-${level}`} className="flex items-center gap-2 type-title-large-emphasized">
              <span className={`size-3 rounded-full ${DOT[level]}`} aria-hidden="true" />
              {URGENCY_LABEL[level]} ({list.length})
            </h2>
            {!list.length && <p className="type-body-large text-on-surface-variant">Nada aqui.</p>}
            <ul className="space-y-2">
              {(all ? list : list.slice(0, PAGE)).map((r) => {
                const c = getCategory(r.category);
                const photo = r.photoNearUrl ?? r.photoFarUrl;
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => onOpen(r)} className="block w-full text-left" aria-label={`Abrir ${c.label}, ${placeLabel(r)}`}>
                      <Card className="state-layer flex gap-3 p-3">
                        <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-corner-lg" style={{ background: c.container, color: c.onContainer }}>
                          {photo ? <img src={photo} alt="" loading="lazy" className="size-full object-cover" /> : <Icon name={c.icon} size={28} />}
                        </span>
                        <span className="min-w-0 space-y-1">
                          <span className="block type-title-medium-emphasized">{r.status === 'resolvido' ? `Contestado: ${c.label}` : c.label}</span>
                          <span className="block type-body-large wrap-anywhere">{placeLabel(r)}</span>
                          <Reasons report={r} />
                        </span>
                      </Card>
                    </button>
                  </li>
                );
              })}
            </ul>
            {list.length > PAGE && (
              <Button variant="text" fullWidth onClick={() => setExpanded(all ? expanded.filter((l) => l !== level) : [...expanded, level])}>
                {all ? 'Mostrar menos' : `Ver mais ${list.length - PAGE}`}
              </Button>
            )}
          </section>
        );
      })}
    </div>
  );
}
