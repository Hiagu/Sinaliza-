import { useState } from 'react';
import { BottomSheet, Button, CategoryBadge } from '../../components/ui';
import { api } from '../../lib/api';
import type { Report } from '../../types';
import { PhotoCard } from '../citizen/PhotoCard';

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
      setError(e instanceof Error ? e.message : 'Não foi possível resolver');
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet open={!!report} onClose={close} title="Marcar como resolvido">
      {report && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CategoryBadge id={report.category} size="sm" />
            <span className="font-mono text-sm">{report.protocol}</span>
          </div>
          <PhotoCard
            title="Foto do local corrigido (obrigatória)"
            hint="Será mostrada ao cidadão como “Depois”."
            emoji="✅"
            value={photo}
            onChange={setPhoto}
          />
          <div>
            <label htmlFor="obs" className="mb-1 block font-medium">Observação pública (opcional)</label>
            <textarea
              id="obs"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-2xl border border-outline/50 p-3 text-base"
              placeholder="Ex.: buraco tapado pela equipe de obras."
            />
          </div>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button className="w-full" disabled={!photo || busy} onClick={() => void confirm()}>
            {busy ? 'Salvando…' : photo ? 'Confirmar resolução' : 'Adicione a foto para confirmar'}
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}
