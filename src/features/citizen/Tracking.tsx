import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Timeline } from '../../components/Timeline';
import { Icon } from '../../components/Icon';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { Card } from '../../components/m3/Card';
import { LoadingIndicator } from '../../components/m3/Progress';
import { buttonClasses } from '../../components/m3/Button';
import { formatDate } from '../../lib/format';
import { api } from '../../lib/api';
import { getCategory } from '../../lib/categories';
import { getMunicipality } from '../../lib/municipalities';
import { outbox } from '../../lib/outbox';
import { normalizeProtocol } from '../../lib/protocol';
import { publicPhoto } from '../../lib/moderation';
import { FlagPhoto, PhotoNotice } from './PhotoNotice';
import { placeLabel } from '../../lib/place';
import type { Report, ReportDraft } from '../../types';
import { ResolutionCheck } from './ResolutionCheck';
import { SupportButton } from './SupportButton';
import { friendlyError } from '../../lib/errors';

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
      setError(friendlyError(e, 'Não conseguimos buscar o relato. Tente de novo.'));
    } finally {
      setLoading(false);
    }
  }, [protocol]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-surface">
      <header className="sticky top-0 z-10 bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center gap-1 px-1">
          <Link
            to="/"
            className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant"
            aria-label="Voltar ao início"
            title="Voltar ao início"
          >
            <Icon name="arrow_back" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate type-title-large-emphasized">Acompanhar relato</h1>
            {protocol && <p className="font-mono type-body-large text-on-surface-variant">{protocol}</p>}
          </div>
        </div>
      </header>

      <main className="space-y-6 px-4 pt-2 pb-10">
        {loading && <LoadingIndicator label="Buscando protocolo…" />}

        {!loading && !protocol && (
          <p role="alert" className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
            <Icon name="error" />
            Protocolo inválido. Confira o código, ex.: SNZ-7K3M-Q9PA.
          </p>
        )}

        {!loading && protocol && !report && pending && (
          <div role="status" className="space-y-3 rounded-corner-xl bg-tertiary-container p-5 text-on-tertiary-container">
            <p className="flex items-center gap-3 type-title-large-emphasized">
              <Icon name="cloud_upload" />
              Aguardando conexão
            </p>
            <p className="type-body-large">Este relato está guardado no seu aparelho e será enviado sozinho quando a internet voltar.</p>
            <CategoryBadge id={pending.category} />
          </div>
        )}

        {!loading && protocol && !report && !pending && (
          <Card role="alert" className="space-y-3 p-5">
            <p className="flex items-center gap-3 type-title-large-emphasized">
              <Icon name="search" />
              Protocolo não encontrado
            </p>
            <p className="type-body-large text-on-surface-variant">
              {error ?? 'Confira se o número está certo. Se você acabou de enviar, espere um pouco e tente de novo.'}
            </p>
            <Link to="/" className={buttonClasses({ variant: 'tonal', size: 's' })}>
              Voltar ao início
            </Link>
          </Card>
        )}

        {report && (
          <>
            <div className="flex flex-wrap gap-2">
              <CategoryBadge id={report.category} />
              <StatusBadge status={report.status} />
            </div>

            <PhotoNotice report={report} />

            {publicPhoto(report) && report.status !== 'resolvido' && (
              <img
                src={publicPhoto(report)!}
                alt={`Foto do problema: ${getCategory(report.category).label}`}
                className="aspect-video w-full rounded-corner-xl object-cover"
              />
            )}
            {publicPhoto(report) && <FlagPhoto report={report} onDone={() => void load()} />}

            <Card>
              <dl className="grid grid-cols-2 gap-4 p-4">
                <div>
                  <dt className="type-title-medium text-on-surface-variant">Local</dt>
                  <dd className="type-body-large">
                    {placeLabel(report)} – {getMunicipality(report.municipalityId)?.name ?? report.municipalityId}
                  </dd>
                </div>
                <div>
                  <dt className="type-title-medium text-on-surface-variant">Aberto em</dt>
                  <dd className="type-body-large">{formatDate(report.createdAt)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="type-title-medium text-on-surface-variant">Pessoas que também viram</dt>
                  <dd className="flex items-center gap-2 type-body-large">
                    <Icon name="visibility" size={20} className="text-primary" />
                    {report.confirmations}
                    {report.lastConfirmationAt ? ` · último em ${formatDate(report.lastConfirmationAt)}` : ''}
                  </dd>
                </div>
              </dl>
            </Card>

            {report.description && (
              <section>
                <h2 className="mb-1 type-title-medium-emphasized">O que a pessoa contou</h2>
                {/* Texto do usuario renderizado como texto puro (escape padrao do React) */}
                <p className="type-body-large whitespace-pre-line wrap-anywhere">{report.description}</p>
              </section>
            )}

            <section>
              <h2 className="mb-4 type-title-large-emphasized">Andamento</h2>
              <Timeline report={report} />
            </section>

            {report.status === 'resolvido' ? (
              <ResolutionCheck report={report} onDone={() => void load()} />
            ) : (
              <SupportButton report={report} onDone={() => void load()} />
            )}

            {context && report.neighborhood && (
              <Card variant="outlined" className="p-4" aria-labelledby="contexto-bairro" role="region">
                <h2 id="contexto-bairro" className="mb-3 type-title-medium-emphasized">
                  No bairro {report.neighborhood}
                </h2>
                <ul className="space-y-2 type-body-large text-on-surface-variant">
                  <li className="flex items-center gap-3">
                    <Icon name="location_on" />
                    {context.open === 1 ? '1 outro relato aberto' : `${context.open} outros relatos abertos`}
                  </li>
                  <li className="flex items-center gap-3">
                    <Icon name={getCategory(report.category).icon} />
                    {context.sameCategory} do mesmo tipo
                  </li>
                  <li className="flex items-center gap-3">
                    <Icon name="task_alt" />
                    {context.resolved === 1 ? '1 já resolvido' : `${context.resolved} já resolvidos`}
                  </li>
                </ul>
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  );
}
