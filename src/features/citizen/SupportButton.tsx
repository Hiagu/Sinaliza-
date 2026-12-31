import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { Dialog } from '../../components/m3/Dialog';
import { api } from '../../lib/api';
import { useDeviceFlag } from '../../lib/hooks';
import { isOwnReport } from '../../lib/ownReports';
import type { Report } from '../../types';
import { friendlyError } from '../../lib/errors';
import { showSnackbar } from '../../lib/snackbar';

/** "Tambem vi isso" (RF07): pede confirmacao antes de enviar, para evitar apoio por toque acidental (Nielsen #5). */
export function SupportButton({ report, onDone, className = '' }: { report: Report; onDone?: () => void; className?: string }) {
  const [done, mark] = useDeviceFlag(`apoio:${report.id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  if (report.status === 'resolvido') return null;

  // Quem fez o relato nao conta como "tambem vi": o relato ja vale como a primeira confirmacao
  if (isOwnReport(report.protocol)) {
    return (
      <p role="status" className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-secondary-container px-6 text-center type-title-medium text-on-secondary-container ${className}`}>
        <Icon name="person" />
        Você fez este relato. Outras pessoas podem apoiar.
      </p>
    );
  }

  async function support() {
    setBusy(true);
    setError(null);
    try {
      await api.confirmReport(report.id);
      setConfirming(false);
      mark();
      showSnackbar('Obrigado! Seu apoio foi registrado.');
      onDone?.();
    } catch (e) {
      setConfirming(false);
      setError(friendlyError(e, 'Não foi possível registrar seu apoio. Tente de novo.'));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className={`flex min-h-14 items-center justify-center gap-2 rounded-full bg-secondary-container px-6 type-title-medium text-on-secondary-container ${className}`}>
        <Icon name="check" />
        Você já apoiou este relato
      </p>
    );
  }

  return (
    <div className={className}>
      <Button
        size="m"
        fullWidth
        icon="visibility"
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        Também vi isso
      </Button>
      <Dialog
        open={confirming}
        onClose={() => !busy && setConfirming(false)}
        role="dialog"
        icon="visibility"
        title="Você também viu este problema?"
        actions={
          <>
            <Button variant="text" disabled={busy} onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
            <Button icon="check" disabled={busy} onClick={() => void support()}>
              {busy ? 'Enviando…' : 'Sim, também vi'}
            </Button>
          </>
        }
      >
        Seu apoio mostra à prefeitura que o problema afeta mais gente. Cada pessoa pode apoiar uma vez.
      </Dialog>
      {error && (
        <p role="alert" className="mt-2 type-body-large text-error">
          {error}
        </p>
      )}
    </div>
  );
}
