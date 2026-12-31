import { useMemo, useState } from 'react';
import { Button } from '../../components/m3/Button';
import { ConnectedButtonGroup } from '../../components/m3/ButtonGroup';
import { TextField } from '../../components/m3/TextField';
import { neighborhoodStats, streetStats, type PlaceStats } from '../../lib/managerStats';
import { matchesQuery } from '../../lib/text';
import type { Report } from '../../types';
import { BarList } from './charts/BarList';

type Kind = 'bairros' | 'ruas';

function days(d: number | null): string {
  if (d === null) return '—';
  const n = Math.round(d);
  return n === 1 ? '1 dia' : `${n} dias`;
}

/** Aba Bairros e ruas: onde estao os problemas, pelo nome salvo em cada relato. */
export function PlacesPanel({ reports, onShowNeighborhood }: { reports: Report[]; onShowNeighborhood: (name: string) => void }) {
  const [kind, setKind] = useState<Kind>('bairros');
  const [query, setQuery] = useState('');
  const all = useMemo(() => (kind === 'bairros' ? neighborhoodStats(reports) : streetStats(reports)), [kind, reports]);
  const rows = all.filter((p) => !query || matchesQuery(`${p.name} ${p.neighborhood ?? ''}`, query));
  const top = all.filter((p) => p.open > 0).slice(0, 10);
  const nameOf = (p: PlaceStats) => (kind === 'ruas' && p.neighborhood ? `${p.name} (${p.neighborhood})` : p.name);

  return (
    <div className="space-y-3">
      <div className="max-w-md">
        <ConnectedButtonGroup<Kind>
          label="Agrupar por"
          value={kind}
          onChange={(k) => {
            setKind(k);
            setQuery('');
          }}
          options={[
            { value: 'bairros', label: 'Bairros', icon: 'location_city' },
            { value: 'ruas', label: 'Ruas', icon: 'signpost' },
          ]}
        />
      </div>

      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="lugares-top">
        <h2 id="lugares-top" className="mb-3 type-title-large-emphasized">
          {kind === 'bairros' ? 'Bairros com mais relatos abertos' : 'Ruas com mais relatos abertos'}
        </h2>
        {top.length ? (
          <BarList
            label={kind === 'bairros' ? 'Relatos abertos por bairro' : 'Relatos abertos por rua'}
            stacked={kind === 'ruas'}
            items={top.map((p) => ({ key: nameOf(p), label: nameOf(p), value: p.open, valueLabel: p.open === 1 ? '1 aberto' : `${p.open} abertos` }))}
          />
        ) : (
          <p className="type-body-large text-on-surface-variant">Nenhum relato aberto com estes filtros.</p>
        )}
      </section>

      <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="lugares-tabela">
        <h2 id="lugares-tabela" className="mb-3 type-title-large-emphasized">
          {kind === 'bairros' ? `Todos os bairros (${all.length})` : `Todas as ruas (${all.length})`}
        </h2>
        <TextField
          label={kind === 'bairros' ? 'Pesquisar bairro' : 'Pesquisar rua ou bairro'}
          leadingIcon="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
        <div className="-mx-4 mt-3 overflow-x-auto px-4">
          <table className="w-full min-w-[34rem] type-body-large">
            <thead className="text-left text-on-surface-variant">
              <tr>
                <th className="py-2 font-medium">{kind === 'bairros' ? 'Bairro' : 'Rua'}</th>
                <th className="py-2 text-right font-medium">Abertos</th>
                <th className="py-2 text-right font-medium">Resolvidos</th>
                <th className="py-2 text-right font-medium">Total</th>
                <th className="py-2 text-right font-medium" title="Tempo médio para resolver">
                  Tempo médio
                </th>
                {kind === 'bairros' && <th className="py-2" aria-label="Ações" />}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((p) => (
                <tr key={nameOf(p)} className="border-t border-outline-variant">
                  <td className="py-2 pr-3">
                    {p.name}
                    {kind === 'ruas' && p.neighborhood && <span className="block text-on-surface-variant">Bairro {p.neighborhood}</span>}
                  </td>
                  <td className="py-2 text-right">{p.open}</td>
                  <td className="py-2 text-right">{p.resolved}</td>
                  <td className="py-2 text-right">{p.total}</td>
                  <td className="py-2 text-right">{days(p.avgDays)}</td>
                  {kind === 'bairros' && (
                    <td className="py-1 pl-2 text-right">
                      <Button variant="text" size="s" icon="map" onClick={() => onShowNeighborhood(p.name)}>
                        Ver no mapa
                      </Button>
                    </td>
                  )}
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
