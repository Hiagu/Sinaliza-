import type { LatLng } from '../types';
import { distanceMeters } from './geo';
import { STREETS } from './municipalities';
import { matchesQuery } from './text';

export interface Street {
  name: string;
  lat: number;
  lng: number;
  neighborhood: string | null;
}

/** Ate onde um ponto ainda e considerado "nesta rua" quando o cidadao toca no mapa. */
const NEAR_STREET_M = 150;

/** "Rua Tal, bairro Centro" — texto do local para cidadao e gestor. */
export function placeLabel(p: { street?: string | null; neighborhood: string | null }): string {
  if (p.street && p.neighborhood) return `${p.street}, bairro ${p.neighborhood}`;
  if (p.street) return p.street;
  if (p.neighborhood) return `Bairro ${p.neighborhood}`;
  return 'Local sem rua ou bairro informado';
}

/** Ruas cujo nome (ou bairro) combina com o texto digitado, sem ligar para acentos. */
export function searchStreets(query: string, limit = 8, list: Street[] = STREETS): Street[] {
  if (query.trim().length < 2) return [];
  return list.filter((s) => matchesQuery(`${s.name} ${s.neighborhood ?? ''}`, query)).slice(0, limit);
}

/** Rua mais proxima do ponto (pelo ponto medio de cada rua), se estiver perto o bastante. */
export function nearestStreet(p: LatLng, list: Street[] = STREETS, maxM = NEAR_STREET_M): Street | null {
  let best: Street | null = null;
  let bestD = maxM;
  for (const s of list) {
    const d = distanceMeters(p, s);
    if (d <= bestD) [best, bestD] = [s, d];
  }
  return best;
}
