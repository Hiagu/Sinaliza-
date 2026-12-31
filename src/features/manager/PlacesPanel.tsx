import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { TextField } from '../../components/m3/TextField';
import { neighborhoodStats } from '../../lib/managerStats';
import { matchesQuery } from '../../lib/text';
import type { Report } from '../../types';
import { BarList } from './charts/BarList';

function days(d: number | null): string {
  if (d === null) return '—';
  const n = Math.round(d);
  return n === 1 ? '1 dia' : `${n} dias`;
}

/** Nome do bairro como botao: leva ao mapa ja com zoom no bairro. */
function PlaceLink({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="state-layer -mx-2 inline-flex min-h-12 max-w-full items-center gap-1.5 rounded-corner-sm px-2 text-left text-primary"
      aria-label={`Ver ${name} no mapa`}
    >
      <span className="truncate">{name}</span>
      <Icon name="map" size={18} className="shrink-0" />
    </button>
  );
}

/** Aba Bairros: onde estao os problemas, pelo nome do bairro salvo em cada relato. */
export function PlacesPanel({ reports, onShowNeighborhood }: { reports: Report[]; onShowNeighborhood: (name: string) => void }) {
  const [query, setQuery] = useState('');
  const all = useMemo(() => neighborhoodStats(reports), [reports]);
  const rows = all.filter((p) => !query || matchesQuery(p.name, query));
  const top = all.filter((p) => p.open > 0).slice(0, 10);

  return (
    <div className="space-y-3">
      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="lugares-top">
        <h2 id="lugares-top" className="type-title-large-emphasized">
          Bairros com mais relatos abertos
        </h2>
        <p className="mb-3 type-body-large text-on-surface-variant">Toque no nome do bairro para ver no mapa.</p>
        {top.length ? (
          <BarList
            label="Relatos abertos por bairro"
            items={top.map((p) => ({
              key: p.name,
              label: <PlaceLink name={p.name} onClick={() => onShowNeighborhood(p.name)} />,
              value: p.open,
              valueLabel: p.open === 1 ? '1 aberto' : `${p.open} abertos`,
            }))}
          />
        ) : (
          <p className="type-body-large text-on-surface-variant">Nenhum relato aberto com estes filtros.</p>
        )}
      </section>

      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="lugares-tabela">
        <h2 id="lugares-tabela" className="mb-3 type-title-large-emphasized">
          Todos os bairros ({all.length})
        </h2>
        <TextField label="Pesquisar bairro" leadingIcon="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        <div className="-mx-4 mt-3 overflow-x-auto px-4">
          <table className="w-full min-w-[30rem] type-body-large">
            <thead className="text-left text-on-surface-variant">
              <tr>
                <th className="py-2 font-medium">Bairro</th>
                <th className="py-2 text-right font-medium">Abertos</th>
                <th className="py-2 text-right font-medium">Resolvidos</th>
                <th className="py-2 text-right font-medium">Total</th>
                <th className="py-2 text-right font-medium" title="Tempo médio para resolver">
                  Tempo médio
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((p) => (
                <tr key={p.name} className="border-t border-outline-variant">
                  <td className="py-0.5 pr-3">
                    <PlaceLink name={p.name} onClick={() => onShowNeighborhood(p.name)} />
                  </td>
                  <td className="py-2 text-right">{p.open}</td>
                  <td className="py-2 text-right">{p.resolved}</td>
                  <td className="py-2 text-right">{p.total}</td>
                  <td className="py-2 text-right">{days(p.avgDays)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="py-4 type-body-large text-on-surface-variant">Nada encontrado.</p>}
        </div>
      </section>
    </div>
  );
}
