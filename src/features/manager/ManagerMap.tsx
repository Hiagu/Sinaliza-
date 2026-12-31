import { HeatLayer } from 'leaflet.heat';
import * as L from 'leaflet';
import { useEffect, useRef } from 'react';
import { getCategory } from '../../lib/categories';
import { iconSvg } from '../../lib/icons';
import { createBaseMap, reportAriaLabel } from '../../lib/leaflet';
import { heatIntensity, isHot } from '../../lib/managerFilters';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { priorityScore } from '../../lib/score';
import type { Neighborhood, Report } from '../../types';

export type MapMode = 'calor' | 'prioridade';

/** Gradiente do mapa de calor (mesmo da legenda). */
export const HEAT_GRADIENT: Record<number, string> = { 0.4: '#2563eb', 0.6: '#06b6d4', 0.7: '#84cc16', 0.8: '#facc15', 1: '#dc2626' };
export const HEAT_LEGEND_CSS = `linear-gradient(to right, ${Object.values(HEAT_GRADIENT).join(', ')})`;

/** RNF01: limite de pontos renderizados por viewport no mapa de calor. */
const MAX_HEAT_POINTS = 2000;

/** Faixas de prioridade com tokens do tema (alta = error, media = ambar, baixa = primary). */
function tier(score: number): { bg: string; fg: string } {
  if (score >= 150) return { bg: 'var(--md-sys-color-error)', fg: 'var(--md-sys-color-on-error)' };
  if (score >= 60) return { bg: 'var(--md-cat-iluminacao)', fg: 'var(--md-cat-iluminacao-on)' };
  return { bg: 'var(--md-sys-color-primary)', fg: 'var(--md-sys-color-on-primary)' };
}

/** Pino com icone da categoria + numero do score (nunca so cor). */
function priorityIcon(r: Report, score: number, hot: boolean): L.DivIcon {
  const c = getCategory(r.category);
  const t = tier(score);
  // Resolvido: icone de "feito" e sem numero de prioridade (nao esta mais na fila)
  const html =
    r.status === 'resolvido'
      ? `<div class="snz-pin is-resolved">${iconSvg('task_alt', 22)}</div>`
      : `<div class="snz-pin ${hot ? 'snz-hot' : ''}" style="--pin:${t.bg};--pin-on:${t.fg}">${iconSvg(c.icon, 22)}</div><div class="snz-score">${score}</div>`;
  return L.divIcon({
    className: '',
    html,
    iconSize: [44, 44],
    iconAnchor: [22, 44],
  });
}

/** Mapa analitico do gestor (RF11): calor ponderado por confirmacoes ou pinos por prioridade. */
export function ManagerMap({
  reports,
  mode,
  focus,
  area,
  onSelect,
}: {
  reports: Report[];
  mode: MapMode;
  focus: Report | null;
  /** Bairro escolhido no filtro: o mapa da zoom nele (null = cidade inteira) */
  area: Neighborhood | null;
  onSelect: (r: Report) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.Layer | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!el.current || mapRef.current) return;
    const c = MUNICIPALITIES[0].center;
    mapRef.current = createBaseMap(el.current, [c.lat, c.lng], 12);
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function render() {
      if (!map) return;
      if (layerRef.current) map.removeLayer(layerRef.current);
      const now = new Date();
      if (mode === 'calor') {
        const bounds = map.getBounds().pad(0.2);
        const points = reports
          .filter((r) => bounds.contains([r.lat, r.lng]))
          .slice(0, MAX_HEAT_POINTS)
          .map((r) => [r.lat, r.lng, heatIntensity(r)] as L.LatLngTuple);
        layerRef.current = new HeatLayer(points, { radius: 28, blur: 20, max: 1, minOpacity: 0.3, gradient: HEAT_GRADIENT }) as unknown as L.Layer;
      } else {
        const group = L.layerGroup();
        for (const r of reports) {
          const score = priorityScore(r, now).total;
          L.marker([r.lat, r.lng], {
            icon: priorityIcon(r, score, isHot(r, now)),
            title: `${reportAriaLabel(r)} — prioridade ${score}`,
            alt: `${reportAriaLabel(r)} — prioridade ${score}`,
            zIndexOffset: score,
          })
            .on('click', () => onSelectRef.current(r))
            .addTo(group);
        }
        layerRef.current = group;
      }
      map.addLayer(layerRef.current);
    }

    render();
    if (mode === 'calor') map.on('moveend', render);
    return () => {
      map.off('moveend', render);
    };
  }, [reports, mode]);

  useEffect(() => {
    if (focus && mapRef.current) mapRef.current.setView([focus.lat, focus.lng], 17);
  }, [focus]);

  // Ao escolher um bairro, enquadra o bairro; ao limpar, volta para a cidade
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (area?.polygon?.length) {
      map.flyToBounds(L.latLngBounds(area.polygon.map((p) => [p.lat, p.lng] as L.LatLngTuple)), { padding: [32, 32], maxZoom: 16, animate: !reduce });
    } else if (area) {
      map.setView([area.center.lat, area.center.lng], 15, { animate: !reduce });
    } else {
      const c = MUNICIPALITIES[0].center;
      map.setView([c.lat, c.lng], 12, { animate: !reduce });
    }
  }, [area]);

  return <div ref={el} className="h-full min-h-[50vh] w-full" role="region" aria-label="Mapa analítico de relatos" />;
}
