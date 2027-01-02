import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { Card } from '../../components/m3/Card';
import { api } from '../../lib/api';
import { useDeviceFlag } from '../../lib/hooks';
import { publicPhoto } from '../../lib/moderation';
import { isContested } from '../../lib/score';
import type { Report } from '../../types';
import { friendlyError } from '../../lib/errors';

/** Validacao comunitaria de fechamento (RF10): fotos Antes e Depois + "Ficou bom" / "Voltou". */
export function ResolutionCheck({ report, onDone }: { report: Report; onDone: () => void }) {
  const [voted, mark] = useDeviceFlag(`validacao:${report.id}:${report.resolvedAt}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Foto ainda nao liberada (ou denunciada e recusada) nunca aparece para o publico
  const before = publicPhoto(report);

  async function vote(ok: boolean) {
    setBusy(true);
    setError(null);
    try {
      await api.validateResolution(report.id, ok);
      mark();
      onDone();
    } catch (e) {
      setError(friendlyError(e, 'Não foi possível registrar sua resposta. Tente de novo.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card variant="outlined" className="space-y-4 p-4" aria-labelledby="antes-depois" role="region">
      <h2 id="antes-depois" className="type-title-large-emphasized">
        Antes e depois
      </h2>
      <div className="grid grid-cols-2 gap-2">
        {[
          { src: before, alt: 'Foto antes do conserto', caption: 'Antes' },
          {
            src: report.resolvedPhotoUrl,
            alt: 'Foto depois do conserto',
            caption: 'Depois',
          },
        ].map((f) => (
          <figure key={f.caption}>
            {f.src ? (
              <img src={f.src} alt={f.alt} className="aspect-square w-full rounded-corner-lg object-cover" loading="lazy" />
            ) : (
              <div className="grid aspect-square place-items-center rounded-corner-lg bg-surface-container-high type-body-large text-on-surface-variant">
                Sem foto
              </div>
            )}
            <figcaption className="mt-1 text-center type-title-medium">{f.caption}</figcaption>
          </figure>
        ))}
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 type-body-large text-on-surface-variant">
        <span className="inline-flex items-center gap-2">
          <Icon name="thumb_up" size={20} />
          {report.validationsOk} ficou bom
        </span>
        <span className="inline-flex items-center gap-2">
          <Icon name="thumb_down" size={20} />
          {report.validationsReopen} voltou
        </span>
      </p>
      {isContested(report) && (
        <p className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
          <Icon name="warning" />
          Moradores contestaram esta solução. A prefeitura foi avisada.
        </p>
      )}

      {voted ? (
        <p role="status" className="flex items-center gap-2 type-body-large-emphasized text-primary">
          <Icon name="check" />
          Obrigado! Sua resposta foi registrada.
        </p>
      ) : (
        <>
          <p className="type-title-medium-emphasized">Você passou pelo local? Como ficou?</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="tonal" size="m" icon="thumb_up" disabled={busy} onClick={() => void vote(true)}>
              Ficou bom
            </Button>
            <Button variant="outlined" size="m" icon="thumb_down" disabled={busy} onClick={() => void vote(false)}>
              Voltou ou não resolveu
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="type-body-large text-error">
          {error}
        </p>
      )}
    </Card>
  );
}
