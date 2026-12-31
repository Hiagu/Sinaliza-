import { useState } from 'react';
import { CategoryBadge } from '../../components/m3/Badges';
import { BottomSheet } from '../../components/m3/BottomSheet';
import { Button } from '../../components/m3/Button';
import { TextArea } from '../../components/m3/TextField';
import { api } from '../../lib/api';
import type { Report } from '../../types';
import { PhotoCard } from '../citizen/PhotoCard';
import { friendlyError } from '../../lib/errors';

/** RF13: marcar como Resolvido exige foto do local corrigido. */
export function ResolveDialog({ report, onClose, onDone }: { report: Report | null; onClose: () => void; onDone: () => void }) {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setPhoto(null);
    setNote('');
    setError(null);
    onClose();
  }

  async function confirm() {
    if (!report || !photo) return;
    setBusy(true);
    setError(null);
    try {
      await api.updateStatus(report.id, 'resolvido', photo, note.trim() || undefined);
      setPhoto(null);
      setNote('');
      onDone();
    } catch (e) {
      setError(friendlyError(e, 'Não foi possível marcar como resolvido. Tente de novo.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet open={!!report} onClose={close} title="Marcar como resolvido">
      {report && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CategoryBadge id={report.category} />
            <span className="font-mono type-body-large">{report.protocol}</span>
          </div>
          <PhotoCard
            title="Foto do local corrigido (obrigatória)"
            hint="Será mostrada ao cidadão como “Depois”."
            icon="task_alt"
            value={photo}
            onChange={setPhoto}
          />
          <TextArea
            label="Observação pública (opcional)"
            rows={2}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex.: buraco tapado pela equipe de obras."
            counter={{ value: note.length, max: 300 }}
            error={error}
          />
          <Button size="m" fullWidth icon="task_alt" disabled={!photo || busy} onClick={() => void confirm()}>
            {busy ? 'Salvando…' : photo ? 'Confirmar resolução' : 'Adicione a foto para confirmar'}
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}
