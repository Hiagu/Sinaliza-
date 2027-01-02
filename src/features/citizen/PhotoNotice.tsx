import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { api } from '../../lib/api';
import { friendlyError } from '../../lib/errors';
import { useDeviceFlag } from '../../lib/hooks';
import { isOwnReport } from '../../lib/ownReports';
import { showSnackbar } from '../../lib/snackbar';
import type { Report } from '../../types';

/** Conta a situacao da foto: em analise ou recusada (com o motivo). */
export function PhotoNotice({ report: r }: { report: Report }) {
  if (r.photoStatus !== 'pendente' && r.photoStatus !== 'recusada') return null;
  const refused = r.photoStatus === 'recusada';
  return (
    <p
      role="status"
      className={`flex gap-3 rounded-corner-lg p-4 type-body-large ${refused ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container'}`}
    >
      <Icon name={refused ? 'warning' : 'schedule'} />
      {refused
        ? `${isOwnReport(r.protocol) ? 'Sua foto' : 'A foto'} foi recusada e apagada. Motivo: ${r.photoRefusalReason ?? 'não informado'}. O relato continua valendo.`
        : 'Foto em análise. Ela aparece para todos depois que a Prefeitura conferir.'}
    </p>
  );
}

/** Denuncia de foto impropria: uma vez por aparelho. */
export function FlagPhoto({ report, onDone }: { report: Report; onDone: () => void }) {
  const [flagged, markFlagged] = useDeviceFlag(`denuncia:${report.id}`);

  async function flag() {
    try {
      await api.reportPhoto(report.id);
      markFlagged();
      showSnackbar('Obrigado. A Prefeitura vai conferir a foto.');
      onDone();
    } catch (e) {
      showSnackbar(friendlyError(e, 'Não foi possível denunciar. Tente de novo.'));
    }
  }

  return (
    <Button variant="text" icon="shield" disabled={flagged} onClick={() => void flag()}>
      {flagged ? 'Foto denunciada' : 'Denunciar foto'}
    </Button>
  );
}
