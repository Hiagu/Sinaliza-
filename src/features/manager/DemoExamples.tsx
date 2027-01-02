import { useState } from 'react';
import { Button } from '../../components/m3/Button';
import { Dialog } from '../../components/m3/Dialog';
import { demoExamples } from '../../lib/api/demo';
import { showSnackbar } from '../../lib/snackbar';
import type { Report } from '../../types';

/** So na demonstracao: apagar os relatos de exemplo para comecar do zero, ou traze-los de volta. */
export function DemoExamples({ reports, onChange }: { reports: Report[]; onChange: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const present = reports.some((r) => r.id.startsWith('demo-'));

  async function run(action: () => Promise<void>, done: string) {
    await action();
    setConfirming(false);
    showSnackbar(done);
    onChange();
  }

  return (
    <>
      <Button
        variant="text"
        size="m"
        icon={present ? 'delete' : 'undo'}
        onClick={() => (present ? setConfirming(true) : void run(demoExamples.restore, 'Exemplos restaurados.'))}
      >
        {present ? 'Apagar relatos de exemplo' : 'Trazer os exemplos de volta'}
      </Button>
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        role="dialog"
        title="Apagar os exemplos?"
        actions={
          <>
            <Button variant="text" onClick={() => setConfirming(false)}>
              Manter
            </Button>
            <Button onClick={() => void run(demoExamples.clear, 'Exemplos apagados.')}>Apagar</Button>
          </>
        }
      >
        Os relatos feitos neste aparelho continuam. Dá para trazer os exemplos de volta depois.
      </Dialog>
    </>
  );
}
