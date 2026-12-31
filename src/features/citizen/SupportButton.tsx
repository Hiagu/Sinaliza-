import { useState } from 'react';
import { Button } from '../../components/m3/Button';
import { api } from '../../lib/api';
import { useDeviceFlag } from '../../lib/hooks';
import type { Report } from '../../types';

/** "Tambem vi isso" — apoio em 1 toque (RF07). */
export function SupportButton({ report, onDone, className = '' }: { report: Report; onDone?: () => void; className?: string }) {
  const [done, mark] = useDeviceFlag(`apoio:${report.id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (report.status === 'resolvido') return null;

  async function support() {
    setBusy(true);
    setError(null);
    try {
      await api.confirmReport(report.id);
      mark();
      onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível registrar seu apoio');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <Button variant={done ? 'tonal' : 'filled'} size="m" fullWidth icon={done ? 'check' : 'visibility'} disabled={done || busy} onClick={support}>
        {done ? 'Você já apoiou este relato' : 'Também vi isso'}
      </Button>
      {error && (
        <p role="alert" className="mt-2 type-body-large text-error">
          {error}
        </p>
      )}
    </div>
  );
}
