import { useState } from 'react';
import { Button } from '../../components/ui';
import { api } from '../../lib/api';
import { useDeviceFlag } from '../../lib/hooks';
import { isContested } from '../../lib/score';
import type { Report } from '../../types';

/** Validacao comunitaria de fechamento (RF10): fotos Antes e Depois + "Ficou bom" / "Voltou". */
export function ResolutionCheck({ report, onDone }: { report: Report; onDone: () => void }) {
  const [voted, mark] = useDeviceFlag(`validacao:${report.id}:${report.resolvedAt}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const before = report.photoNearUrl ?? report.photoFarUrl;

  async function vote(ok: boolean) {
    setBusy(true);
    setError(null);
    try {
      await api.validateResolution(report.id, ok);
      mark();
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível registrar sua resposta');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-3xl border border-outline/30 p-4" aria-labelledby="antes-depois">
      <h2 id="antes-depois" className="text-lg font-bold">Antes e depois</h2>
      <div className="grid grid-cols-2 gap-2">
        <figure>
          {before ? (
            <img src={before} alt="Foto antes do conserto" className="aspect-square w-full rounded-2xl object-cover" loading="lazy" />
          ) : (
            <div className="grid aspect-square place-items-center rounded-2xl bg-surface-dim text-center text-sm text-muted">Sem foto</div>
          )}
          <figcaption className="mt-1 text-center text-sm font-medium">Antes</figcaption>
        </figure>
        <figure>
          {report.resolvedPhotoUrl ? (
            <img src={report.resolvedPhotoUrl} alt="Foto depois do conserto" className="aspect-square w-full rounded-2xl object-cover" loading="lazy" />
          ) : (
            <div className="grid aspect-square place-items-center rounded-2xl bg-surface-dim text-center text-sm text-muted">Sem foto</div>
          )}
          <figcaption className="mt-1 text-center text-sm font-medium">Depois</figcaption>
        </figure>
      </div>

      <p className="text-muted">
        👍 {report.validationsOk} disseram que ficou bom · 👎 {report.validationsReopen} disseram que voltou
      </p>
      {isContested(report) && (
        <p className="rounded-2xl bg-[#fff4e0] p-3 text-sm font-medium text-warning">⚠️ Moradores contestaram esta solução. A prefeitura foi avisada.</p>
      )}

      {voted ? (
        <p role="status" className="font-medium text-success">✓ Obrigado! Sua resposta foi registrada.</p>
      ) : (
        <>
          <p className="font-medium">Você passou pelo local? Como ficou?</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={busy} onClick={() => void vote(true)}>
              <span aria-hidden="true">👍</span> Ficou bom
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => void vote(false)}>
              <span aria-hidden="true">👎</span> Voltou / Não foi resolvido
            </Button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
