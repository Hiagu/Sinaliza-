import { MarkerClusterGroup } from 'leaflet.markercluster';
import * as L from 'leaflet';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { CategoryBadge, StatusBadge } from '../../components/m3/Badges';
import { BottomSheet } from '../../components/m3/BottomSheet';
import { Button } from '../../components/m3/Button';
import { ConnectedButtonGroup } from '../../components/m3/ButtonGroup';
import { FilterChip } from '../../components/m3/Chip';
import { TextField } from '../../components/m3/TextField';
import { ExtendedFab } from '../../components/m3/Fab';
import { LoadingIndicator } from '../../components/m3/Progress';
import { CATEGORIES, getCategory } from '../../lib/categories';
import { formatDate } from '../../lib/format';
import { useDebounced, useDeviceFlag, useManualRefresh, usePendingCount, useReports } from '../../lib/hooks';
import { categoryIcon, createBaseMap, reportAriaLabel } from '../../lib/leaflet';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { placeLabel } from '../../lib/place';
import { normalizeProtocol } from '../../lib/protocol';
import { isOnPublicMap, RESOLVED_ON_MAP_DAYS } from '../../lib/publicMap';
import { matchesQuery } from '../../lib/text';
import type { CategoryId, Report } from '../../types';
import { SupportButton } from './SupportButton';
import { Tutorial } from './Tutorial';

type StatusFilter = 'abertos' | 'resolvidos' | 'todos';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'abertos', label: 'Abertos' },
  { value: 'resolvidos', label: 'Resolvidos' },
  { value: 'todos', label: 'Todos' },
];

/** Tela inicial do cidadao: mapa publico simples (RF09). */
export default function PublicMap() {
  const navigate = useNavigate();
  const { reports, loading, error, refresh } = useReports();
  const [refreshing, runRefresh] = useManualRefresh(refresh);
  const pending = usePendingCount();
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('abertos');
  const [selected, setSelected] = useState<Report | null>(null);
  const [bairro, setBairro] = useState<string | null>(null);
  const [bairroSheet, setBairroSheet] = useState(false);
  const [bairroQuery, setBairroQuery] = useState('');
  const [helpSeen, markHelpSeen] = useDeviceFlag('ajuda-vista');
  const [query, setQuery] = useState('');
  const [queryError, setQueryError] = useState<string | null>(null);

  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<MarkerClusterGroup | null>(null);

  // RNF01: debounce de 300 ms nos filtros antes de redesenhar os pinos
  const debCategory = useDebounced(category, 300);
  const debStatus = useDebounced(statusFilter, 300);

  const visible = useMemo(
    () =>
      reports.filter((r) => {
        if (debCategory && r.category !== debCategory) return false;
        if (bairro && r.neighborhood !== bairro) return false;
        if (debStatus === 'abertos') return r.status !== 'resolvido';
        if (!isOnPublicMap(r)) return false;
        if (debStatus === 'resolvidos') return r.status === 'resolvido';
        return true;
      }),
    [reports, debCategory, debStatus, bairro],
  );

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const mun = MUNICIPALITIES[0];
    const map = createBaseMap(mapEl.current, [mun.center.lat, mun.center.lng], 14, 'topright');
    // Fora do municipio atendido o mapa fica esmaecido
    const world: L.LatLngTuple[] = [[-89, -179], [-89, 179], [89, 179], [89, -179]];
    L.polygon([world, mun.polygon.map((p) => [p.lat, p.lng] as L.LatLngTuple)], { className: 'snz-fora', interactive: false }).addTo(map);
    const cluster = new MarkerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 50,
      iconCreateFunction: (c) => {
        const n = c.getChildCount();
        const size = n < 10 ? 44 : n < 50 ? 52 : 60;
        return L.divIcon({
          html: `<div class="snz-cluster" style="width:${size}px;height:${size}px">${n}</div>`,
          className: '',
          iconSize: [size, size],
        });
      },
      clusterLabel: (c) => `${c.getChildCount()} relatos agrupados`,
    });
    map.addLayer(cluster as unknown as L.Layer);
    mapRef.current = map;
    clusterRef.current = cluster;
    return () => {
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
    };
  }, []);

  // Bairro escolhido: aproxima o mapa da area do bairro (sem desenhar divisoes)
  useEffect(() => {
    const map = mapRef.current;
    const n = bairro ? MUNICIPALITIES[0].neighborhoods.find((x) => x.name === bairro) : null;
    if (!map || !n) return;
    if (n.polygon) map.flyToBounds(L.latLngBounds(n.polygon.map((p) => [p.lat, p.lng] as L.LatLngTuple)), { padding: [32, 32], maxZoom: 16 });
    else map.flyTo([n.center.lat, n.center.lng], 15);
  }, [bairro]);

  useEffect(() => {
    setSelected((cur) => (cur ? (reports.find((r) => r.id === cur.id) ?? cur) : cur));
  }, [reports]);

  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;
    cluster.clearLayers();
    cluster.addLayers(
      visible.map((r) =>
        L.marker([r.lat, r.lng], { icon: categoryIcon(r), title: reportAriaLabel(r), alt: reportAriaLabel(r), keyboard: true }).on(
          'click',
          () => setSelected(r),
        ),
      ),
    );
  }, [visible]);

  function search(e: FormEvent) {
    e.preventDefault();
    const p = normalizeProtocol(query);
    if (!p) {
      setQueryError('Protocolo inválido. Exemplo: SNZ-7K3M-Q9PA');
      return;
    }
    setQueryError(null);
    navigate(`/protocolo/${p}`);
  }

  // Tela cheia em telas normais; em telas baixas a pagina rola e o mapa mantem um tamanho util
  return (
    <div className="flex h-dvh flex-col bg-surface [@media(max-height:600px)]:h-auto">
      <header className="z-[500] space-y-3 bg-surface px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-3">
        <div className="flex h-14 items-center gap-3 max-[359px]:gap-1">
          <img src="/favicon.svg" alt="" className="size-9" />
          <h1 className="flex-1 type-title-large-emphasized text-on-surface">Sinaliza</h1>
          <Link to="/ajuda" className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Como usar" title="Como usar">
            <Icon name="help" />
          </Link>
          <Link to="/privacidade" className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Privacidade" title="Privacidade">
            <Icon name="lock" />
          </Link>
          <Link
            to="/gestor"
            className="state-layer inline-flex h-12 items-center gap-2 rounded-full px-3 type-title-medium text-on-surface-variant"
          >
            <Icon name="shield" size={20} />
            Gestor
          </Link>
        </div>

        {/* Barra de busca M3: 56dp, canto total, surface-container-high */}
        <form onSubmit={search} role="search">
          <div className="flex h-14 items-center gap-1 rounded-full bg-surface-container-high pr-2 pl-6 max-[399px]:pl-2 focus-within:outline-3 focus-within:outline-primary">
            <Icon name="search" className="text-on-surface-variant max-[399px]:hidden" />
            <label htmlFor="protocolo" className="sr-only">
              Acompanhar protocolo
            </label>
            <input
              id="protocolo"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Número do protocolo"
              autoCapitalize="characters"
              autoComplete="off"
              className="h-full min-w-0 flex-1 bg-transparent px-2 type-body-large text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              aria-invalid={!!queryError}
              aria-describedby={queryError ? 'protocolo-erro' : undefined}
            />
            <Button type="submit" variant="text" size="s">
              Buscar
            </Button>
          </div>
          {queryError && (
            <p id="protocolo-erro" role="alert" className="mt-1 px-4 type-body-large text-error">
              {queryError}
            </p>
          )}
        </form>

        <ConnectedButtonGroup label="Situação dos relatos" value={statusFilter} options={STATUS_OPTIONS} onChange={setStatusFilter} />
        {statusFilter !== 'abertos' && (
          <p className="flex items-center gap-2 type-body-medium text-on-surface-variant">
            <Icon name="task_alt" size={18} className="shrink-0 text-[var(--md-cat-lixo)]" />
            Resolvidos ficam no mapa por {RESOLVED_ON_MAP_DAYS} dias. Os mais antigos ficam no histórico, pelo protocolo.
          </p>
        )}

        <div role="group" aria-label="Filtrar por tipo de problema (toque de novo para mostrar todos)" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          <FilterChip icon="location_on" selected={!!bairro} onClick={() => setBairroSheet(true)}>
            {bairro ?? 'Bairro'}
          </FilterChip>
          {CATEGORIES.map((c) => (
            <FilterChip key={c.id} icon={c.icon} selected={category === c.id} onClick={() => setCategory(category === c.id ? null : c.id)}>
              {c.label}
            </FilterChip>
          ))}
        </div>
      </header>

      <Tutorial open={!helpSeen} onClose={markHelpSeen} />

      {/* Margem maior a direita (lado do polegar): da para rolar a tela sem arrastar o mapa */}
      <main className="relative mr-8 mb-[max(0.75rem,env(safe-area-inset-bottom))] ml-3 min-h-72 flex-1 overflow-hidden rounded-corner-xl">
        <div ref={mapEl} className="absolute inset-0" aria-label="Mapa de relatos" role="region" />

        <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={runRefresh}
            disabled={refreshing}
            aria-label={refreshing ? 'Atualizando relatos' : 'Atualizar relatos'}
            title="Atualizar relatos"
            className="state-layer pointer-events-auto inline-flex h-12 items-center gap-2 rounded-corner-lg bg-surface-container-high pr-4 pl-3 type-title-medium text-on-surface shadow-elevation-2"
          >
            <Icon name="refresh" size={22} className={refreshing ? 'snz-spin' : ''} />
            {refreshing ? 'Atualizando…' : 'Atualizar'}
          </button>
          {loading && (
            <div className="pointer-events-auto rounded-full bg-surface-container-high pr-4 shadow-elevation-2">
              <LoadingIndicator inline label="Carregando relatos…" />
            </div>
          )}
          {error && (
            <div role="alert" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-corner-lg bg-error-container p-3 pl-4 text-on-error-container shadow-elevation-2">
              <Icon name="error" />
              <p className="flex-1 type-body-large">Não foi possível carregar o mapa.</p>
              <Button variant="text" onClick={() => void refresh()}>
                Tentar de novo
              </Button>
            </div>
          )}
          {pending > 0 && (
            <div role="status" className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-corner-lg bg-tertiary-container p-4 text-on-tertiary-container shadow-elevation-2">
              <Icon name="cloud_upload" />
              <p className="type-body-large">
                {pending === 1 ? '1 relato guardado no aparelho.' : `${pending} relatos guardados no aparelho.`} Vamos enviar quando a internet voltar.
              </p>
            </div>
          )}
        </div>

        {/* Acao principal na zona do polegar (Lei de Fitts) */}
        <div className="absolute right-4 bottom-4 z-[450]">
          <ExtendedFab icon="add" onClick={() => navigate('/reportar')}>
            Reportar problema
          </ExtendedFab>
        </div>
      </main>

      <BottomSheet
        open={bairroSheet}
        onClose={() => {
          setBairroSheet(false);
          setBairroQuery('');
        }}
        title="Escolha o bairro"
      >
        <div className="sticky -top-px z-10 -mx-4 bg-surface-container-low px-4 pt-px pb-2">
          <TextField label="Pesquisar bairro" leadingIcon="search" value={bairroQuery} onChange={(e) => setBairroQuery(e.target.value)} autoComplete="off" />
        </div>
        <ul className="-mx-2 mt-2" aria-label="Bairros">
          {[
            { name: null as string | null, label: 'Todos os bairros', detail: undefined as string | undefined },
            ...MUNICIPALITIES[0].neighborhoods.map((n) => ({ name: n.name, label: n.name, detail: n.officialName !== n.name ? n.officialName : undefined })),
          ]
            .filter((o) => !bairroQuery || (o.name && matchesQuery(`${o.label} ${o.detail ?? ''}`, bairroQuery)))
            .map((o) => (
              <li key={o.label}>
                <button
                  type="button"
                  aria-pressed={bairro === o.name}
                  onClick={() => {
                    setBairro(o.name);
                    setBairroSheet(false);
                    setBairroQuery('');
                  }}
                  className="state-layer flex min-h-14 w-full items-center gap-4 rounded-corner-lg px-4 text-left type-body-large text-on-surface"
                >
                  <Icon name={bairro === o.name ? 'check' : 'location_on'} className={bairro === o.name ? 'text-primary' : 'text-on-surface-variant'} />
                  <span className="py-2">
                    <span className="block">{o.label}</span>
                    {o.detail && <span className="block text-on-surface-variant">{o.detail}</span>}
                  </span>
                </button>
              </li>
            ))}
        </ul>
      </BottomSheet>

      <BottomSheet open={!!selected} onClose={() => setSelected(null)} title="Relato no mapa">
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <CategoryBadge id={selected.category} />
              <StatusBadge status={selected.status} />
            </div>
            {(selected.photoNearUrl || selected.photoFarUrl) && (
              <img
                src={selected.photoNearUrl ?? selected.photoFarUrl ?? ''}
                alt={`Foto do problema: ${getCategory(selected.category).label}`}
                className="aspect-video w-full rounded-corner-lg object-cover"
                loading="lazy"
              />
            )}
            <ul className="space-y-2 type-body-large">
              <li className="flex items-center gap-3 text-on-surface-variant">
                <Icon name="location_on" />
                {placeLabel(selected)}
              </li>
              <li className="flex items-center gap-3 text-on-surface-variant">
                <Icon name="schedule" />
                Aberto em {formatDate(selected.createdAt)}
              </li>
              <li className="flex items-center gap-3">
                <Icon name="visibility" className="text-primary" />
                <span className="type-body-large-emphasized">
                  {selected.confirmations} {selected.confirmations === 1 ? 'pessoa também viu' : 'pessoas também viram'}
                </span>
              </li>
            </ul>
            <SupportButton report={selected} onDone={() => void refresh()} />
            <Button variant="outlined" size="m" fullWidth trailingIcon="chevron_right" onClick={() => navigate(`/protocolo/${selected.protocol}`)}>
              Ver acompanhamento
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
