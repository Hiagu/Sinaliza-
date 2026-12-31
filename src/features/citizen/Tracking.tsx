import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Timeline } from '../../components/Timeline';
import { CategoryBadge, formatDate, Spinner, StatusBadge } from '../../components/ui';
import { api } from '../../lib/api';
import { getCategory } from '../../lib/categories';
import { getMunicipality } from '../../lib/municipalities';
import { outbox } from '../../lib/outbox';
import { normalizeProtocol } from '../../lib/protocol';
import type { Report, ReportDraft } from '../../types';
import { ResolutionCheck } from './ResolutionCheck';
import { SupportButton } from './SupportButton';

interface NeighborhoodContext {
  open: number;
  sameCategory: number;
  resolved: number;
}

function neighborhoodContext(report: Report, all: Report[]): NeighborhoodContext {
  const same = all.filter((r) => r.id !== report.id && r.municipalityId === report.municipalityId && r.neighborhood === report.neighborhood);
  return {
    open: same.filter((r) => r.status !== 'resolvido').length,
    sameCategory: same.filter((r) => r.status !== 'resolvido' && r.category === report.category).length,
    resolved: same.filter((r) => r.status === 'resolvido').length,
  };
}

/** Acompanhamento publico por protocolo anonimo. */
export default function Tracking() {
  const { code = '' } = useParams();
  const protocol = normalizeProtocol(code);
  const [report, setReport] = useState<Report | null>(null);
  const [pending, setPending] = useState<ReportDraft | null>(null);
  const [context, setContext] = useState<NeighborhoodContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!protocol) {
      setLoading(false);
      return;
    }
    try {
      const r = await api.getByProtocol(protocol);
      setReport(r);
      if (r) {
        setContext(neighborhoodContext(r, await api.listReports()));
      } else {
        setPending((await outbox.get(protocol)) ?? null);
      }
      setError(null);
    } catch (e) {
      setPending((await outbox.get(protocol)) ?? null);
      setError(e instanceof Error ? e.message : 'Erro ao buscar o protocolo');
    } finally {
      setLoading(false);
    }
  }, [protocol]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto min-h-dvh max-w-lg">
      <header className="sticky top-0 z-10 flex items-center gap-2 bg-surface px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <Link to="/" className="grid size-12 place-items-center rounded-full text-2xl hover:bg-surface-dim" aria-label="Voltar ao mapa">
          ←
        </Link>
        <div>
          <h1 className="text-xl font-bold">Acompanhar relato</h1>
          {protocol && <p className="font-mono text-sm text-muted">{protocol}</p>}
        </div>
      </header>

      <main className="space-y-5 px-4 pb-8">
        {loading && <Spinner label="Buscando protocolo…" />}

        {!loading && !protocol && (
          <p role="alert" className="rounded-2xl bg-danger/10 p-4 font-medium text-danger">Protocolo inválido. Confira o código, ex.: SNZ-7K3M-Q9PA.</p>
        )}

        {!loading && protocol && !report && pending && (
          <div role="status" className="space-y-2 rounded-3xl bg-[#fff4e0] p-5 text-warning">
            <p className="text-lg font-bold">📶 Aguardando conexão</p>
            <p>Este relato está guardado no seu aparelho e será enviado sozinho quando a internet voltar.</p>
            <CategoryBadge id={pending.category} size="sm" />
          </div>
        )}

        {!loading && protocol && !report && !pending && (
          <div role="alert" className="space-y-2 rounded-3xl bg-surface-dim p-5">
            <p className="text-lg font-bold">Protocolo não encontrado</p>
            <p className="text-muted">{error ?? 'Confira se o código está correto. Relatos recém-enviados podem levar alguns segundos para aparecer.'}</p>
          </div>
        )}

        {report && (
          <>
            <div className="flex flex-wrap gap-2">
              <CategoryBadge id={report.category} />
              <StatusBadge status={report.status} />
            </div>

            {(report.photoNearUrl || report.photoFarUrl) && report.status !== 'resolvido' && (
              <img
                src={report.photoNearUrl ?? report.photoFarUrl ?? ''}
                alt={`Foto do problema: ${getCategory(report.category).label}`}
                className="aspect-video w-full rounded-3xl object-cover"
              />
            )}

            <dl className="grid grid-cols-2 gap-3 rounded-3xl bg-surface-dim p-4">
              <div>
                <dt className="text-sm text-muted">Local</dt>
                <dd className="font-medium">
                  {report.neighborhood ? `${report.neighborhood}, ` : ''}
                  {getMunicipality(report.municipalityId)?.name ?? report.municipalityId}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Aberto em</dt>
                <dd className="font-medium">{formatDate(report.createdAt)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-sm text-muted">Apoios "Também vi isso"</dt>
                <dd className="font-medium">
                  👀 {report.confirmations} {report.lastConfirmationAt ? `· último em ${formatDate(report.lastConfirmationAt)}` : ''}
                </dd>
              </div>
            </dl>

            {report.description && (
              <section>
                <h2 className="mb-1 font-bold">Descrição</h2>
                {/* Texto do usuario renderizado como texto puro (escape padrao do React) */}
                <p className="whitespace-pre-line">{report.description}</p>
              </section>
            )}

            <section>
              <h2 className="mb-3 text-lg font-bold">Andamento</h2>
              <Timeline report={report} />
            </section>

            {report.status === 'resolvido' ? (
              <ResolutionCheck report={report} onDone={() => void load()} />
            ) : (
              <SupportButton report={report} onDone={() => void load()} />
            )}

            {context && report.neighborhood && (
              <section className="rounded-3xl border border-outline/30 p-4" aria-labelledby="contexto-bairro">
                <h2 id="contexto-bairro" className="mb-2 font-bold">No bairro {report.neighborhood}</h2>
                <ul className="space-y-1 text-muted">
                  <li>📌 {context.open} outro(s) relato(s) aberto(s)</li>
                  <li>
                    {getCategory(report.category).icon} {context.sameCategory} do mesmo tipo
                  </li>
                  <li>✅ {context.resolved} já resolvido(s)</li>
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
