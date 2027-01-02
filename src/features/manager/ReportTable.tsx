import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { Button } from '../../components/m3/Button';
import { TextField } from '../../components/m3/TextField';
import { reportsToCsv } from '../../lib/csv';
import { formatDate } from '../../lib/format';
import { isHot } from '../../lib/managerFilters';
import { searchReports } from '../../lib/managerStats';
import { placeLabel } from '../../lib/place';
import { isContested, urgency, URGENCY_LABEL } from '../../lib/score';
import type { Report } from '../../types';

const PAGE = 25;

function download(csv: string) {
  // BOM: o Excel reconhece os acentos
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sinaliza-relatos.csv';
  a.click();
  URL.revokeObjectURL(url);
}

/** Lista principal do painel: busca, ordem por urgencia ou data e exportacao. Toque na linha abre a ficha. */
export function ReportTable({ reports, onOpen }: { reports: Report[]; onOpen: (r: Report) => void }) {
  const [query, setQuery] = useState('');
  const [byDate, setByDate] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const now = new Date();

  // `reports` ja chega ordenado por urgencia
  const list = useMemo(() => {
    const found = searchReports(reports, query);
    return byDate ? [...found].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : found;
  }, [reports, query, byDate]);

  const sortButton = (label: string, date: boolean) => (
    <button
      type="button"
      onClick={() => setByDate(date)}
      className="state-layer inline-flex min-h-12 items-center gap-1 rounded-corner-sm px-2 type-title-medium"
      aria-label={`Ordenar por ${label.toLowerCase()}`}
    >
      {label}
      {byDate === date && <Icon name="arrow_back" size={18} className="-rotate-90" />}
    </button>
  );

  return (
    <section className="rounded-corner-xl bg-surface p-4" aria-labelledby="relatos">
      <div className="flex flex-wrap items-end gap-3">
        <h2 id="relatos" className="mr-auto self-center type-title-large-emphasized">
          Relatos ({list.length})
        </h2>
        <div className="w-full sm:w-80">
          <TextField
            label="Pesquisar rua, bairro, tipo ou protocolo"
            leadingIcon="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            autoComplete="off"
          />
        </div>
        <Button variant="outlined" size="m" icon="table_view" onClick={() => download(reportsToCsv(list))}>
          Exportar CSV
        </Button>
      </div>

      <table className="mt-3 w-full text-left type-body-large">
        <thead className="text-on-surface-variant">
          <tr className="border-b border-outline-variant">
            <th scope="col" className="w-32" aria-sort={byDate ? undefined : 'descending'}>
              {sortButton('Urgência', false)}
            </th>
            <th scope="col" className="px-2">Relato</th>
            <th scope="col" className="px-2 max-md:hidden">Situação</th>
            <th scope="col" className="max-md:hidden" aria-sort={byDate ? 'descending' : undefined}>
              {sortButton('Aberto em', true)}
            </th>
            <th scope="col" className="px-2 text-right max-lg:hidden">Apoios</th>
          </tr>
        </thead>
        <tbody>
          {list.slice(0, limit).map((r) => (
            // A linha inteira responde ao mouse; o teclado usa o botao do protocolo
            <tr key={r.id} onClick={() => onOpen(r)} className="cursor-pointer border-b border-outline-variant align-top hover:bg-surface-container-low">
              <td className="p-2 type-title-medium-emphasized">{r.status === 'resolvido' && !isContested(r) ? '—' : URGENCY_LABEL[urgency(r, now).level]}</td>
              <td className="space-y-1 p-2">
                <span className="flex flex-wrap gap-2">
                  <CategoryBadge id={r.category} />
                  <span className="md:hidden">
                    <StatusBadge status={r.status} />
                  </span>
                </span>
                <span className="block">{placeLabel(r)}</span>
                <button type="button" className="min-h-12 font-mono text-primary" aria-label={`Abrir ficha ${r.protocol}`}>
                  {r.protocol}
                </button>
              </td>
              <td className="p-2 max-md:hidden">
                <StatusBadge status={r.status} />
                {isHot(r, now) && <span className="mt-1 block text-error">Em alta</span>}
                {r.status === 'resolvido' && isContested(r) && <span className="mt-1 block text-error">Contestado</span>}
              </td>
              <td className="p-2 whitespace-nowrap max-md:hidden">{formatDate(r.createdAt)}</td>
              <td className="p-2 text-right max-lg:hidden">{r.confirmations}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p className="p-4 type-body-large text-on-surface-variant">Nenhum relato com estes filtros.</p>}
      {list.length > limit && (
        <Button variant="tonal" size="m" fullWidth className="mt-3" onClick={() => setLimit(limit + PAGE)}>
          Mostrar mais ({list.length - limit} restantes)
        </Button>
      )}
    </section>
  );
}
