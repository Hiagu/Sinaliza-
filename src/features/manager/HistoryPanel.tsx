import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { Button } from '../../components/m3/Button';
import { ConnectedButtonGroup } from '../../components/m3/ButtonGroup';
import { TextField } from '../../components/m3/TextField';
import { formatDate } from '../../lib/format';
import { searchHistory } from '../../lib/managerStats';
import { placeLabel } from '../../lib/place';
import type { Report } from '../../types';

type Situation = 'todos' | 'abertos' | 'resolvidos';
const PAGE = 20;

function daysBetween(a: string, b: string): number {
  return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000));
}

const daysLabel = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

/** Aba Historico: todas as solicitacoes, inclusive as resolvidas, das mais novas para as mais antigas. */
export function HistoryPanel({ reports }: { reports: Report[] }) {
  const [situation, setSituation] = useState<Situation>('todos');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const list = useMemo(
    () =>
      searchHistory(reports, query).filter((r) =>
        situation === 'todos' ? true : situation === 'resolvidos' ? r.status === 'resolvido' : r.status !== 'resolvido',
      ),
    [reports, query, situation],
  );

  return (
    <section className="space-y-3 rounded-corner-xl bg-surface p-4" aria-labelledby="historico">
      <h2 id="historico" className="type-title-large-emphasized">
        Histórico de solicitações ({list.length})
      </h2>
      <div className="grid gap-3 md:grid-cols-[minmax(0,28rem)_1fr] md:items-end">
        <ConnectedButtonGroup<Situation>
          label="Situação"
          value={situation}
          onChange={(s) => {
            setSituation(s);
            setLimit(PAGE);
          }}
          options={[
            { value: 'todos', label: 'Todas' },
            { value: 'abertos', label: 'Abertas' },
            { value: 'resolvidos', label: 'Resolvidas' },
          ]}
        />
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

      <ol className="divide-y divide-outline-variant">
        {list.slice(0, limit).map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap gap-2">
                <CategoryBadge id={r.category} />
                <StatusBadge status={r.status} />
              </div>
              <p className="flex items-center gap-2 type-body-large">
                <Icon name="location_on" size={20} className="shrink-0 text-on-surface-variant" />
                {placeLabel(r)}
              </p>
              <p className="type-body-large text-on-surface-variant">
                Aberto em {formatDate(r.createdAt)}
                {r.resolvedAt && ` · resolvido em ${formatDate(r.resolvedAt)} (${daysLabel(daysBetween(r.createdAt, r.resolvedAt))})`}
                {` · ${r.confirmations} ${r.confirmations === 1 ? 'apoio' : 'apoios'}`}
              </p>
            </div>
            <Link
              to={`/protocolo/${r.protocol}`}
              className="state-layer inline-flex h-12 items-center gap-1 rounded-full px-3 type-title-medium text-primary"
              aria-label={`Ver acompanhamento do protocolo ${r.protocol}`}
            >
              <span className="font-mono">{r.protocol}</span>
              <Icon name="chevron_right" size={20} />
            </Link>
          </li>
        ))}
      </ol>
      {!list.length && <p className="type-body-large text-on-surface-variant">Nenhuma solicitação encontrada.</p>}
      {list.length > limit && (
        <Button variant="tonal" size="m" fullWidth onClick={() => setLimit(limit + PAGE)}>
          Mostrar mais ({list.length - limit} restantes)
        </Button>
      )}
    </section>
  );
}
