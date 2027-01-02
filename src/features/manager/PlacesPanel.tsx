import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { TextField } from '../../components/m3/TextField';
import { neighborhoodStats, type PlaceStats } from '../../lib/managerStats';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { equityInfo } from '../../lib/score';
import { matchesQuery } from '../../lib/text';
import type { Report } from '../../types';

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

/** Moradores, relatos por mil e peso de equidade (calculados com todos os relatos, sem filtro). */
function EquityCells({ name }: { name: string }) {
  const e = equityInfo(name);
  if (!e) return <td colSpan={3} className="py-2 text-right text-on-surface-variant">sem dado</td>;
  return (
    <>
      <td className="py-2 text-right">{e.population.toLocaleString('pt-BR')}</td>
      <td className="py-2 text-right">{e.perThousand.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</td>
      <td className={`py-2 text-right ${e.weight ? 'font-medium text-primary' : ''}`}>{e.weight ? `+${e.weight}` : '0'}</td>
    </>
  );
}

/** Aba Bairros: onde estao os problemas, pelo nome do bairro salvo em cada relato. */
export function PlacesPanel({ reports, onShowNeighborhood }: { reports: Report[]; onShowNeighborhood: (name: string) => void }) {
  const [query, setQuery] = useState('');
  // Bairros sem nenhum relato tambem entram: sao os que mais precisam de atencao (peso de equidade maximo)
  const all = useMemo(() => {
    const stats = neighborhoodStats(reports);
    const seen = new Set(stats.map((p) => p.name));
    const silent: PlaceStats[] = MUNICIPALITIES[0].neighborhoods
      .filter((n) => !seen.has(n.name))
      .map((n) => ({ name: n.name, open: 0, resolved: 0, total: 0, avgDays: null, priority: 0, urgent: 0 }));
    return [...stats, ...silent];
  }, [reports]);
  const rows = all.filter((p) => !query || matchesQuery(p.name, query));

  return (
    <div className="space-y-3">
      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="lugares-tabela">
        <h2 id="lugares-tabela" className="mb-3 type-title-large-emphasized">
          Todos os bairros ({all.length})
        </h2>
        <p className="mb-3 type-body-large text-on-surface-variant">Em ordem de necessidade: pessoas afetadas e tempo de espera. Toque no nome do bairro para ver no mapa.</p>
        <p className="mb-3 flex gap-2 rounded-corner-md bg-surface-container-high p-3 type-body-large text-on-surface-variant">
          <Icon name="info" className="mt-0.5 shrink-0" />
          <span>
            <strong className="text-on-surface">Equidade:</strong> bairros que relatam pouco para o número de moradores (Censo 2022) sobem um nível de
            urgência. Assim a fila não favorece só quem usa mais o app.
          </span>
        </p>
        <TextField label="Pesquisar bairro" leadingIcon="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        <div className="-mx-4 mt-3 overflow-x-auto px-4">
          <table className="w-full min-w-[44rem] type-body-large">
            <thead className="text-left text-on-surface-variant">
              <tr>
                <th className="py-2 font-medium">Bairro</th>
                <th className="py-2 text-right font-medium" title="Relatos abertos em Resolver agora">
                  Urgentes
                </th>
                <th className="py-2 text-right font-medium">Abertos</th>
                <th className="py-2 text-right font-medium">Resolvidos</th>
                <th className="py-2 text-right font-medium">Total</th>
                <th className="py-2 text-right font-medium" title="Tempo médio para resolver">
                  Tempo médio
                </th>
                <th className="py-2 text-right font-medium" title="Moradores pelo Censo 2022 do IBGE">
                  Moradores
                </th>
                <th className="py-2 text-right font-medium" title="Relatos (todos, abertos e resolvidos) por mil moradores">
                  Por mil
                </th>
                <th className="py-2 text-right font-medium" title="Quanto menos o bairro relata, maior o peso (de 0 a 30)">
                  Peso
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((p) => (
                <tr key={p.name} className="border-t border-outline-variant">
                  <td className="py-0.5 pr-3">
                    <PlaceLink name={p.name} onClick={() => onShowNeighborhood(p.name)} />
                  </td>
                  <td className="py-2 text-right font-medium">{p.urgent}</td>
                  <td className="py-2 text-right">{p.open}</td>
                  <td className="py-2 text-right">{p.resolved}</td>
                  <td className="py-2 text-right">{p.total}</td>
                  <td className="py-2 text-right">{days(p.avgDays)}</td>
                  <EquityCells name={p.name} />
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
