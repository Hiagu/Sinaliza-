import { useState } from 'react';
import { Button } from '../../components/m3/Button';
import { ConfirmDialog } from '../../components/m3/ConfirmDialog';
import { SelectField } from '../../components/m3/TextField';
import { api } from '../../lib/api';
import { friendlyError } from '../../lib/errors';
import { REFUSAL_REASONS } from '../../lib/moderation';
import { showSnackbar } from '../../lib/snackbar';
import type { Report } from '../../types';

/** Analise das fotos do morador: liberar para o publico ou recusar com motivo (apaga os arquivos). */
export function PhotoReview({ report, onDone }: { report: Report; onDone: () => void }) {
  const [reason, setReason] = useState(REFUSAL_REASONS[0]);
  const [busy, setBusy] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const urls = [report.photoFarUrl, report.photoNearUrl].filter((u) => u !== null);

  async function review(decision: 'liberada' | 'recusada') {
    setBusy(true);
    try {
      await api.reviewPhoto(report.id, decision, decision === 'recusada' ? reason : undefined);
      showSnackbar(decision === 'liberada' ? 'Foto liberada.' : 'Foto recusada e apagada. A pessoa será avisada.');
      onDone();
    } catch (e) {
      showSnackbar(friendlyError(e, 'Não foi possível salvar. Tente de novo.'));
    } finally {
      setBusy(false);
    }
  }

  if (!urls.length) return null;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {urls.map((u, i) => (
          <img key={u} src={u} alt={`Foto ${i + 1} do relato ${report.protocol}`} className="aspect-video w-full rounded-corner-lg bg-surface-container-highest object-contain" />
        ))}
      </div>
      {report.photoReports > 0 && (
        <p className="type-body-large text-error">
          {report.photoReports === 1 ? '1 pessoa denunciou esta foto.' : `${report.photoReports} pessoas denunciaram esta foto.`}
        </p>
      )}
      <SelectField label="Motivo, se recusar" value={reason} onChange={(e) => setReason(e.target.value)}>
        {REFUSAL_REASONS.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </SelectField>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outlined" size="m" icon="close" disabled={busy} onClick={() => setRefusing(true)}>
          Recusar
        </Button>
        <Button size="m" icon="check" disabled={busy} onClick={() => void review('liberada')}>
          {report.photoStatus === 'liberada' ? 'Manter' : 'Liberar'}
        </Button>
      </div>
      <ConfirmDialog
        open={refusing}
        title="Recusar a foto?"
        confirmLabel="Recusar"
        onConfirm={() => void review('recusada')}
        onClose={() => setRefusing(false)}
      >
        A foto é apagada de vez e a pessoa vê o motivo: {reason}.
      </ConfirmDialog>
    </div>
  );
}
