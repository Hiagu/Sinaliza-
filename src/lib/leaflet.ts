import * as L from 'leaflet';
import type { Report } from '../types';
import { getCategory, STATUS_LABEL } from './categories';

export const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function createBaseMap(el: HTMLElement, center: L.LatLngExpression, zoom = 13): L.Map {
  const map = L.map(el, { center, zoom, zoomControl: false, attributionControl: true });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: OSM_ATTRIBUTION,
  }).addTo(map);
  return map;
}

/**
 * Icone de categoria. O HTML e montado apenas com constantes do app
 * (nunca com texto digitado pelo usuario), evitando XSS.
 */
export function categoryIcon(report: Pick<Report, 'category' | 'status'>, extraClass = ''): L.DivIcon {
  const c = getCategory(report.category);
  const resolved = report.status === 'resolvido' ? ' is-resolved' : '';
  return L.divIcon({
    className: '',
    html: `<div class="snz-pin${resolved} ${extraClass}" style="background:${c.color}"><span aria-hidden="true">${c.icon}</span></div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
  });
}

export function reportAriaLabel(r: Report): string {
  return `${getCategory(r.category).label} — ${STATUS_LABEL[r.status]}`;
}
