import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { api } from '../../lib/api';
import { useDeviceFlag } from '../../lib/hooks';
import { isOwnReport } from '../../lib/ownReports';
import type { Report } from '../../types';
import { friendlyError } from '../../lib/errors';

/** "Tambem vi isso" — apoio em 1 toque (RF07). */
export function SupportButton({ report, onDone, className = '' }: { report: Report; onDone?: () => void; className?: string }) {
  const [done, mark] = useDeviceFlag(`apoio:${report.id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      mark();
      onDone?.();
    } catch (e) {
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
      <Button size="m" fullWidth icon="visibility" disabled={busy} onClick={support}>
        Também vi isso
      </Button>
      {error && (
        <p role="alert" className="mt-2 type-body-large text-error">
          {error}
        </p>
      )}
    </div>
  );
}
