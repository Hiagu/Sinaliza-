import { MarkerClusterGroup } from 'leaflet.markercluster';
import * as L from 'leaflet';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BottomSheet, Button, CategoryBadge, Chip, formatDate, Spinner, StatusBadge } from '../../components/ui';
import { CATEGORIES, getCategory } from '../../lib/categories';
import { useDebounced, usePendingCount, useReports } from '../../lib/hooks';
import { categoryIcon, createBaseMap, reportAriaLabel } from '../../lib/leaflet';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { normalizeProtocol } from '../../lib/protocol';
import type { CategoryId, Report } from '../../types';
import { SupportButton } from './SupportButton';

type StatusFilter = 'abertos' | 'resolvidos' | 'todos';

/** Tela inicial do cidadao: mapa publico simples (RF09). */
export default function PublicMap() {
  const navigate = useNavigate();
  const { reports, loading, error, refresh } = useReports();
  const pending = usePendingCount();
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('abertos');
  const [selected, setSelected] = useState<Report | null>(null);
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
        if (debStatus === 'abertos') return r.status !== 'resolvido';
        if (debStatus === 'resolvidos') return r.status === 'resolvido';
        return true;
      }),
    [reports, debCategory, debStatus],
  );

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = createBaseMap(mapEl.current, [MUNICIPALITIES[0].center.lat, MUNICIPALITIES[0].center.lng], 12);
    const cluster = new MarkerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 50,
      iconCreateFunction: (c) => {
        const n = c.getChildCount();
        const size = n < 10 ? 40 : n < 50 ? 48 : 56;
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
      setQueryError('Protocolo inválido. Ex.: SNZ-7K3M-Q9PA');
      return;
    }
    setQueryError(null);
    navigate(`/protocolo/${p}`);
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-[500] space-y-3 bg-surface px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-xl font-bold text-primary">
            <img src="/favicon.svg" alt="" className="size-8" /> Sinaliza
          </h1>
          <Link to="/gestor" className="inline-flex min-h-12 items-center rounded-full px-3 text-sm font-medium text-muted hover:bg-surface-dim">
            Área do gestor
          </Link>
        </div>
        <form onSubmit={search} role="search" className="flex gap-2">
          <label htmlFor="protocolo" className="sr-only">Buscar por protocolo</label>
          <input
            id="protocolo"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Acompanhar protocolo (SNZ-…)"
            autoCapitalize="characters"
            className="min-h-12 flex-1 rounded-full border border-outline/50 bg-surface-dim px-4 text-base"
            aria-invalid={!!queryError}
            aria-describedby={queryError ? 'protocolo-erro' : undefined}
          />
          <Button type="submit" variant="secondary" aria-label="Buscar protocolo">🔎</Button>
        </form>
        {queryError && <p id="protocolo-erro" role="alert" className="text-sm text-danger">{queryError}</p>}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Filtrar por categoria">
          <Chip selected={category === null} onClick={() => setCategory(null)}>Todos</Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} selected={category === c.id} color={c.color} onClick={() => setCategory(category === c.id ? null : c.id)}>
              <span aria-hidden="true">{c.icon}</span> {c.label}
            </Chip>
          ))}
        </div>
        <div className="flex gap-2" aria-label="Filtrar por situação">
          {(['abertos', 'resolvidos', 'todos'] as StatusFilter[]).map((s) => (
            <Chip key={s} selected={statusFilter === s} onClick={() => setStatusFilter(s)}>
              {s === 'abertos' ? 'Abertos' : s === 'resolvidos' ? 'Resolvidos' : 'Todos'}
            </Chip>
          ))}
        </div>
      </header>

      <main className="relative flex-1">
        <div ref={mapEl} className="absolute inset-0" aria-label="Mapa de relatos" role="region" />
        {loading && <div className="absolute inset-x-0 top-2 z-[400] mx-auto w-fit rounded-full bg-surface shadow"><Spinner /></div>}
        {error && (
          <div role="alert" className="absolute inset-x-4 top-4 z-[400] rounded-2xl bg-surface p-4 shadow">
            Não foi possível carregar o mapa. <button className="font-semibold text-primary underline" onClick={() => void refresh()}>Tentar de novo</button>
          </div>
        )}
        {pending > 0 && (
          <div role="status" className="absolute inset-x-4 top-4 z-[400] rounded-2xl bg-[#fff4e0] p-3 text-sm font-medium text-warning shadow">
            📶 {pending} relato(s) salvo(s) no aparelho. Serão enviados quando a internet voltar.
          </div>
        )}
      </main>

      {/* Zona do polegar: acao principal fixa embaixo */}
      <div className="z-[500] bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-2px_8px_rgb(0_0_0/0.08)]">
        <Button className="w-full text-lg" onClick={() => navigate('/reportar')}>
          <span aria-hidden="true">＋</span> Reportar problema
        </Button>
      </div>

      <BottomSheet open={!!selected} onClose={() => setSelected(null)} title="Relato no mapa">
        {selected && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <CategoryBadge id={selected.category} />
              <StatusBadge status={selected.status} />
            </div>
            {(selected.photoNearUrl || selected.photoFarUrl) && (
              <img
                src={selected.photoNearUrl ?? selected.photoFarUrl ?? ''}
                alt={`Foto do problema: ${getCategory(selected.category).label}`}
                className="aspect-video w-full rounded-2xl object-cover"
                loading="lazy"
              />
            )}
            <p className="text-muted">
              {selected.neighborhood ? `Bairro ${selected.neighborhood} · ` : ''}desde {formatDate(selected.createdAt)}
            </p>
            <p className="font-medium">
              👀 {selected.confirmations} {selected.confirmations === 1 ? 'pessoa também viu' : 'pessoas também viram'}
            </p>
            <SupportButton report={selected} onDone={() => void refresh()} />
            <Button variant="ghost" className="w-full" onClick={() => navigate(`/protocolo/${selected.protocol}`)}>
              Ver acompanhamento
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
