import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { buttonClasses } from '../../components/m3/Button';
import { FilterChip } from '../../components/m3/Chip';
import { LoadingIndicator } from '../../components/m3/Progress';
import { getCategory } from '../../lib/categories';
import { usePendingCount, useReports } from '../../lib/hooks';
import { publicPhoto } from '../../lib/moderation';
import { listOwnReports } from '../../lib/ownReports';
import { placeLabel } from '../../lib/place';
import type { Report } from '../../types';
import { NeighborhoodSheet } from './NeighborhoodSheet';
import { Tutorial } from './Tutorial';

const NEARBY = 5;
const SEEN_KEY = 'sinaliza:avisos';

const seenNotices = (): string[] => JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[];
const daysAgo = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d < 1 ? 'hoje' : d === 1 ? 'há 1 dia' : `há ${d} dias`;
};

interface Notice {
  key: string;
  report: Report;
  icon: 'warning' | 'task_alt';
  title: string;
  text: string;
}

/** Avisos sobre os relatos deste aparelho: foto recusada ou problema consertado. */
function ownNotices(reports: Report[]): Notice[] {
  const own = new Set(listOwnReports());
  return reports
    .filter((r) => own.has(r.protocol))
    .flatMap((r): Notice[] => {
      const list: Notice[] = [];
      if (r.photoStatus === 'recusada')
        list.push({ key: `${r.protocol}:foto`, report: r, icon: 'warning', title: 'Sua foto foi recusada', text: r.photoRefusalReason ?? 'O relato continua valendo.' });
      if (r.status === 'resolvido')
        list.push({ key: `${r.protocol}:resolvido`, report: r, icon: 'task_alt', title: 'Seu relato foi consertado', text: `${getCategory(r.category).label} · ${placeLabel(r)}` });
      return list;
    });
}

function Thumb({ report }: { report: Report }) {
  const c = getCategory(report.category);
  const photo = publicPhoto(report);
  return (
    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-corner-lg" style={{ background: c.container, color: c.onContainer }}>
      {photo ? <img src={photo} alt="" loading="lazy" className="size-full object-cover" /> : <Icon name={c.icon} size={28} />}
    </span>
  );
}

/**
 * Tela inicial do cidadao: uma acao principal (relatar) na zona do polegar e, acima, o que interessa
 * agora. O mapa fica a um toque, em /mapa.
 */
export default function Home() {
  const { reports, loading, error } = useReports();
  const pending = usePendingCount();
  const [bairro, setBairro] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [seen, setSeen] = useState(seenNotices);
  const [helpSeen, setHelpSeen] = useState(() => localStorage.getItem('sinaliza:ajuda-vista') === '1');

  const notices = useMemo(() => ownNotices(reports).filter((n) => !seen.includes(n.key)), [reports, seen]);
  const nearby = useMemo(
    () =>
      reports
        .filter((r) => r.status !== 'resolvido' && (!bairro || r.neighborhood === bairro))
        .sort((a, b) => b.confirmations - a.confirmations || b.createdAt.localeCompare(a.createdAt))
        .slice(0, NEARBY),
    [reports, bairro],
  );

  function dismiss(key: string) {
    const next = [...seen, key];
    localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    setSeen(next);
  }

  const headerLink = 'state-layer grid size-12 place-items-center rounded-full text-on-surface-variant';

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-surface">
      <header className="flex h-16 items-center gap-2 px-4 pt-[env(safe-area-inset-top)] max-[359px]:gap-0">
        <img src="/favicon.svg" alt="" className="size-9" />
        <h1 className="flex-1 type-title-large-emphasized text-primary">Sinaliza</h1>
        <Link to="/ajuda" className={headerLink} aria-label="Como usar" title="Como usar">
          <Icon name="help" />
        </Link>
        <Link to="/privacidade" className={headerLink} aria-label="Privacidade" title="Privacidade">
          <Icon name="lock" />
        </Link>
        <Link to="/gestor" className="state-layer inline-flex h-12 items-center gap-2 rounded-full px-3 type-title-medium text-on-surface-variant">
          <Icon name="shield" size={20} />
          Gestor
        </Link>
      </header>

      <Tutorial
        open={!helpSeen}
        onClose={() => {
          localStorage.setItem('sinaliza:ajuda-vista', '1');
          setHelpSeen(true);
        }}
      />

      <main className="flex-1 space-y-4 px-4 pt-2 pb-6">
        <h2 className="type-headline-medium-emphasized">Olá! O que você viu na rua?</h2>

        {pending > 0 && (
          <p role="status" className="flex gap-3 rounded-corner-lg bg-tertiary-container p-4 type-body-large text-on-tertiary-container">
            <Icon name="cloud_upload" />
            {pending === 1 ? '1 relato guardado no aparelho.' : `${pending} relatos guardados no aparelho.`} Vamos enviar quando a internet voltar.
          </p>
        )}

        {notices.map((n) => (
          <div key={n.key} role="status" className="flex items-start gap-2 rounded-corner-xl bg-secondary-container p-2 text-on-secondary-container">
            <Link to={`/protocolo/${n.report.protocol}`} onClick={() => dismiss(n.key)} className="state-layer flex min-w-0 flex-1 gap-3 rounded-corner-lg p-2">
              <Icon name={n.icon} />
              <span className="min-w-0">
                <span className="block type-title-medium-emphasized">{n.title}</span>
                <span className="block type-body-large">{n.text}</span>
              </span>
            </Link>
            <button type="button" onClick={() => dismiss(n.key)} className="state-layer grid size-12 shrink-0 place-items-center rounded-full" aria-label="Fechar aviso">
              <Icon name="close" />
            </button>
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="type-title-large-emphasized">Problemas abertos</h3>
          <FilterChip icon="location_on" selected={!!bairro} onClick={() => setSheet(true)}>
            {bairro ?? 'Escolher bairro'}
          </FilterChip>
        </div>

        {loading && <LoadingIndicator label="Carregando relatos…" />}
        {error && (
          <p role="alert" className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
            <Icon name="error" />
            {error}
          </p>
        )}
        {!loading && !nearby.length && <p className="type-body-large text-on-surface-variant">Nenhum problema aberto aqui. Viu algum? Avise.</p>}

        {/* Lista compacta: o toque abre o relato, onde fica o "Tambem vi isso". Assim a tela tem um so botao forte. */}
        {nearby.length > 0 && (
          <ul className="divide-y divide-outline-variant overflow-hidden rounded-corner-xl bg-surface-container-low">
            {nearby.map((r) => (
              <li key={r.id}>
                <Link to={`/protocolo/${r.protocol}`} className="state-layer flex min-h-20 items-center gap-3 p-3">
                  <Thumb report={r} />
                  <span className="min-w-0 flex-1">
                    <span className="block type-title-medium-emphasized">{getCategory(r.category).label}</span>
                    <span className="block truncate type-body-medium">{placeLabel(r)}</span>
                    <span className="block type-body-medium text-on-surface-variant">
                      {r.confirmations === 1 ? '1 pessoa viu' : `${r.confirmations} pessoas viram`} · {daysAgo(r.createdAt)}
                    </span>
                  </span>
                  <Icon name="chevron_right" className="shrink-0 text-on-surface-variant" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      {/* Acao principal na zona do polegar (Lei de Fitts) */}
      <footer className="sticky bottom-0 z-10 space-y-1 border-t border-outline-variant bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:500px)]:static">
        <Link to="/reportar" className={`${buttonClasses({ variant: 'filled', size: 'm' })} w-full`}>
          <Icon name="photo_camera" />
          Reportar problema
        </Link>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/mapa" className={buttonClasses({ variant: 'text' })}>
            <Icon name="map" size={20} />
            Ver no mapa
          </Link>
          <Link to="/meus-relatos" className={buttonClasses({ variant: 'text' })}>
            <Icon name="inbox" size={20} />
            Meus relatos
          </Link>
        </div>
      </footer>

      <NeighborhoodSheet open={sheet} value={bairro} onClose={() => setSheet(false)} onPick={setBairro} />
    </div>
  );
}
