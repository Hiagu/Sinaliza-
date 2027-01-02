import * as L from 'leaflet';
import type { Report } from '../types';
import { getCategory, STATUS_LABEL } from './categories';
import { iconSvg } from './icons';

export const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function createBaseMap(el: HTMLElement, center: L.LatLngExpression, zoom = 13, zoomPosition: L.ControlPosition = 'bottomright'): L.Map {
  const map = L.map(el, { center, zoom, zoomControl: false, attributionControl: true });
  L.control.zoom({ position: zoomPosition, zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: OSM_ATTRIBUTION,
  }).addTo(map);
  // Redesenha os blocos quando o conteiner muda de tamanho (girar a tela, redimensionar a janela)
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => map.invalidateSize({ debounceMoveend: true }));
    ro.observe(el);
    map.on('unload', () => ro.disconnect());
  }
  return map;
}

/**
 * Icone de categoria. O HTML e montado apenas com constantes do app
 * (nunca com texto digitado pelo usuario), evitando XSS.
 */
export function categoryIcon(report: Pick<Report, 'category' | 'status'>, extraClass = ''): L.DivIcon {
  const c = getCategory(report.category);
  // Resolvido troca o icone da categoria por um "feito" (forma e icone diferentes, nao so cor)
  const resolved = report.status === 'resolvido';
  return L.divIcon({
    className: '',
    html: `<div class="snz-pin${resolved ? ' is-resolved' : ''} ${extraClass}" style="--pin:${c.color};--pin-on:${c.onColor}">${iconSvg(resolved ? 'task_alt' : c.icon, 22)}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 44],
  });
}

export function reportAriaLabel(r: Report): string {
  return `${getCategory(r.category).label} — ${STATUS_LABEL[r.status]}`;
}

/** Leaflet 1.9: sair da tela no meio de um zoom deixava um timer chamando o mapa ja removido. */
export function destroyMap(map: L.Map): void {
  (map as L.Map & { _animatingZoom?: boolean })._animatingZoom = false;
  map.remove();
}
