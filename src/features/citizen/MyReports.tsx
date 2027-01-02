import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { Button } from '../../components/m3/Button';
import { Card } from '../../components/m3/Card';
import { Dialog } from '../../components/m3/Dialog';
import { IconButton } from '../../components/m3/IconButton';
import { LoadingIndicator } from '../../components/m3/Progress';
import { TextField } from '../../components/m3/TextField';
import { TopAppBar } from '../../components/m3/TopAppBar';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { outbox } from '../../lib/outbox';
import { listOwnReports, markOwnReport, removeOwnReport } from '../../lib/ownReports';
import { placeLabel } from '../../lib/place';
import { normalizeProtocol } from '../../lib/protocol';
import type { CategoryId, Report } from '../../types';

interface Item {
  protocol: string;
  report?: Report;
  /** Relato ainda na fila offline */
  waiting?: CategoryId;
}

async function loadItem(protocol: string): Promise<Item> {
  const report = await api.getByProtocol(protocol).catch(() => null);
  if (report) return { protocol, report };
  return { protocol, waiting: (await outbox.get(protocol))?.category };
}

/** Lista dos relatos deste aparelho, sem cadastro. Tambem e o lugar de buscar por protocolo. */
export default function MyReports() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = useCallback(async () => {
    const list = await Promise.all(listOwnReports().map(loadItem));
    setItems(list.sort((a, b) => (b.report?.createdAt ?? '~').localeCompare(a.report?.createdAt ?? '~')));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    const protocol = normalizeProtocol(query);
    if (!protocol) return setError('Protocolo inválido. Exemplo: SNZ-7K3M-Q9PA');
    const item = await loadItem(protocol);
    if (!item.report && !item.waiting) return setError('Não encontramos esse protocolo. Confira o número e a internet.');
    markOwnReport(protocol);
    setQuery('');
    setError(null);
    void load();
  }

  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-surface">
      <TopAppBar
        title="Meus relatos"
        leading={
          <Link to="/" className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Voltar ao início" title="Voltar ao início">
            <Icon name="arrow_back" />
          </Link>
        }
      />
      <main className="space-y-4 px-4 pt-2 pb-10">
        <p className="flex items-center gap-3 type-body-large text-on-surface-variant">
          <Icon name="lock" />
          Guardados só neste aparelho. Não pedimos seu nome.
        </p>

        {!items && <LoadingIndicator label="Buscando seus relatos…" />}
        {items?.length === 0 && <p className="type-body-large">Você ainda não tem relatos neste aparelho.</p>}

        <ul className="space-y-3">
          {items?.map(({ protocol, report, waiting }) => (
            <li key={protocol}>
              <Card variant="outlined" className="flex items-start gap-2 p-4">
                <Link to={`/protocolo/${protocol}`} className="state-layer -m-2 min-w-0 flex-1 space-y-1 rounded-corner-md p-2">
                  <span className="flex flex-wrap gap-2">
                    {report ? (
                      <>
                        <CategoryBadge id={report.category} />
                        <StatusBadge status={report.status} />
                      </>
                    ) : (
                      waiting && <CategoryBadge id={waiting} />
                    )}
                  </span>
                  {report?.photoStatus === 'recusada' && <span className="block type-body-large text-error">Foto recusada: {report.photoRefusalReason}</span>}
                  <span className="block type-body-large">
                    {report ? placeLabel(report) : waiting ? 'Aguardando internet para enviar' : 'Não foi possível buscar agora'}
                  </span>
                  <span className="block type-body-large text-on-surface-variant">
                    {report && `Aberto em ${formatDate(report.createdAt)} · `}
                    <span className="font-mono">{protocol}</span>
                  </span>
                </Link>
                <IconButton icon="delete" label={`Tirar ${protocol} da lista`} onClick={() => setRemoving(protocol)} />
              </Card>
            </li>
          ))}
        </ul>

        <form onSubmit={add} className="space-y-3 pt-2">
          <TextField
            label="Adicionar pelo número do protocolo"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setError(null);
            }}
            error={error}
            autoCapitalize="characters"
            autoComplete="off"
          />
          <Button type="submit" variant="tonal" size="m" fullWidth icon="add">
            Adicionar
          </Button>
        </form>
      </main>

      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        role="dialog"
        title="Tirar da lista?"
        actions={
          <>
            <Button variant="text" onClick={() => setRemoving(null)}>
              Manter
            </Button>
            <Button
              onClick={() => {
                removeOwnReport(removing!);
                setRemoving(null);
                void load();
              }}
            >
              Tirar
            </Button>
          </>
        }
      >
        O relato continua registrado. Para voltar a vê-lo aqui, guarde o número <span className="font-mono">{removing}</span>.
      </Dialog>
    </div>
  );
}
