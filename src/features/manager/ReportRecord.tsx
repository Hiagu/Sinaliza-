import { useState } from 'react';
import { Timeline } from '../../components/Timeline';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { Button } from '../../components/m3/Button';
import { ConfirmDialog } from '../../components/m3/ConfirmDialog';
import { formatDate } from '../../lib/format';
import { placeLabel } from '../../lib/place';
import { isContested, urgency, URGENCY_LABEL } from '../../lib/score';
import type { Report } from '../../types';
import { PhotoReview } from './PhotoReview';
import { Reasons } from './UrgencyBoard';

const CONFIRM = {
  analisar: { title: 'Marcar como em andamento?', label: 'Confirmar', text: 'O morador verá que a Prefeitura está cuidando do problema.' },
  reabrir: { title: 'Reabrir este relato?', label: 'Reabrir', text: 'Ele volta para a fila e a foto do conserto deixa de valer.' },
  apagar: { title: 'Apagar o texto?', label: 'Apagar', text: 'O texto que a pessoa escreveu é apagado de vez.' },
} as const;

/** Ficha do relato: tudo sobre ele e as acoes do gestor no mesmo lugar (RF12). */
export function ReportRecord({
  report: r,
  onAnalyze,
  onResolve,
  onReopen,
  onClearText,
  onReviewed,
}: {
  report: Report;
  onAnalyze: (r: Report) => void;
  onResolve: (r: Report) => void;
  onReopen: (r: Report) => void;
  onClearText: (r: Report) => void;
  onReviewed: () => void;
}) {
  const [asking, setAsking] = useState<keyof typeof CONFIRM | null>(null);
  const confirmed = { analisar: onAnalyze, reabrir: onReopen, apagar: onClearText };
  const pending = r.photoStatus === 'pendente' || r.photoReports > 0;
  const photos = [
    // Foto ainda em analise aparece no bloco de analise, logo abaixo
    { url: pending ? null : r.photoFarUrl, label: 'De longe' },
    { url: pending ? null : r.photoNearUrl, label: 'De perto' },
    { url: r.resolvedPhotoUrl, label: 'Depois do conserto' },
  ].filter((p) => p.url);
  const fields = [
    ['Protocolo', r.protocol],
    ['Local', placeLabel(r)],
    ['Aberto em', formatDate(r.createdAt)],
    ['Apoios', `${r.confirmations}${r.lastConfirmationAt ? ` · último em ${formatDate(r.lastConfirmationAt)}` : ''}`],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <CategoryBadge id={r.category} />
        <StatusBadge status={r.status} />
        {r.status === 'resolvido' && isContested(r) && (
          <span className="inline-flex h-8 items-center rounded-corner-sm bg-error-container px-3 type-title-medium text-on-error-container">Contestado</span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {r.status === 'recebido' && (
          <Button variant="tonal" icon="manage_search" onClick={() => setAsking('analisar')}>
            Em andamento
          </Button>
        )}
        {r.status !== 'resolvido' && (
          <Button icon="task_alt" onClick={() => onResolve(r)}>
            Resolver
          </Button>
        )}
        {r.status === 'resolvido' && (
          <Button variant="outlined" icon="undo" onClick={() => setAsking('reabrir')}>
            Reabrir
          </Button>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 type-body-large">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="type-title-medium text-on-surface-variant">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {(r.status !== 'resolvido' || isContested(r)) && (
        <div className="space-y-1 rounded-corner-md bg-surface-container-highest px-3 py-2">
          <p className="type-title-medium-emphasized">{URGENCY_LABEL[urgency(r).level]}</p>
          <Reasons report={r} />
        </div>
      )}

      {pending && <PhotoReview report={r} onDone={onReviewed} />}
      {r.photoStatus === 'recusada' && <p className="type-body-large text-on-surface-variant">Foto recusada e apagada: {r.photoRefusalReason}</p>}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {photos.map((p) => (
            <figure key={p.label}>
              <img src={p.url!} alt={`Foto ${p.label.toLowerCase()}`} loading="lazy" className="aspect-video w-full rounded-corner-lg object-cover" />
              <figcaption className="type-body-medium text-on-surface-variant">{p.label}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Texto do cidadao como texto puro (escape padrao do React) */}
      {r.description && (
        <div>
          <p className="type-body-large whitespace-pre-line wrap-anywhere">{r.description}</p>
          <Button variant="text" icon="shield" onClick={() => setAsking('apagar')}>
            Apagar texto impróprio
          </Button>
        </div>
      )}

      <Timeline report={r} />

      {asking && (
        <ConfirmDialog
          open
          title={CONFIRM[asking].title}
          confirmLabel={CONFIRM[asking].label}
          onConfirm={() => confirmed[asking](r)}
          onClose={() => setAsking(null)}
        >
          {CONFIRM[asking].text}
        </ConfirmDialog>
      )}
    </div>
  );
}
