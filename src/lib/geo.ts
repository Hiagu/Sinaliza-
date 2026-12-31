import type { LatLng, Municipality, Neighborhood, Report } from '../types';
import { MUNICIPALITIES } from './municipalities';

const EARTH_RADIUS_M = 6_371_000;

/** Distancia em metros entre dois pontos (Haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Ray casting: o ponto esta dentro do poligono? */
export function pointInPolygon(p: LatLng, polygon: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    const intersects =
      a.lat > p.lat !== b.lat > p.lat && p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng;
    if (intersects) inside = !inside;
  }
  return inside;
}

/** Geofencing municipal (RF04): retorna o municipio atendido que contem o ponto. */
export function findMunicipality(p: LatLng, list: Municipality[] = MUNICIPALITIES): Municipality | null {
  return list.find((m) => pointInPolygon(p, m.polygon)) ?? null;
}

/** Bairro do ponto: contorno oficial que contem o ponto; sem contorno, o centro mais proximo. */
export function nearestNeighborhood(p: LatLng, m: Municipality): Neighborhood | null {
  const inside = m.neighborhoods.find((n) => n.polygon && pointInPolygon(p, n.polygon));
  if (inside) return inside;
  if (m.neighborhoods.some((n) => n.polygon)) return null;
  let best: Neighborhood | null = null;
  let bestD = Infinity;
  for (const n of m.neighborhoods) {
    const d = distanceMeters(p, n.center);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

export const DEDUP_RADIUS_M = 30;

/**
 * Deduplicacao amigavel (RF07): relatos abertos da mesma categoria a ate 30 m.
 * Nunca bloqueia o envio — apenas sugere o apoio "Tambem vi isso".
 */
export function findNearbyDuplicates(
  p: LatLng,
  category: Report['category'],
  reports: Report[],
  radius = DEDUP_RADIUS_M,
): Report[] {
  return reports
    .filter((r) => r.status !== 'resolvido' && r.category === category)
    .map((r) => ({ r, d: distanceMeters(p, r) }))
    .filter(({ d }) => d <= radius)
    .sort((a, b) => a.d - b.d)
    .map(({ r }) => r);
}
