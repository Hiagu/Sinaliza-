import type { CategoryId, Report } from '../types';
import { CATEGORIES, getCategory } from './categories';
import { matchesQuery } from './text';

const DAY_MS = 86_400_000;

/** Segunda-feira 00:00 (horario local) da semana da data. */
export function startOfWeek(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
  return s;
}

export interface WeekPoint {
  /** Inicio da semana (segunda-feira) */
  start: Date;
  /** Relatos abertos pela populacao nessa semana */
  received: number;
  /** Relatos resolvidos pela prefeitura nessa semana */
  resolved: number;
}

/** Recebidos x resolvidos por semana, das mais antigas para a atual. */
export function weeklySeries(reports: Report[], weeks = 8, now: Date = new Date()): WeekPoint[] {
  const current = startOfWeek(now);
  const points: WeekPoint[] = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(current);
    start.setDate(start.getDate() - (weeks - 1 - i) * 7);
    return { start, received: 0, resolved: 0 };
  });
  const indexOf = (iso: string) => {
    const t = startOfWeek(new Date(iso)).getTime();
    return points.findIndex((p) => p.start.getTime() === t);
  };
  for (const r of reports) {
    const i = indexOf(r.createdAt);
    if (i >= 0) points[i].received += 1;
    if (r.resolvedAt) {
      const j = indexOf(r.resolvedAt);
      if (j >= 0) points[j].resolved += 1;
    }
  }
  return points;
}

/** Quantidade por tipo de problema, do maior para o menor (tipos sem relato ficam de fora). */
export function countByCategory(reports: Report[]): { category: CategoryId; label: string; count: number }[] {
  return CATEGORIES.map((c) => ({ category: c.id, label: c.label, count: reports.filter((r) => r.category === c.id).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
}

function resolutionDays(r: Report): number | null {
  if (!r.resolvedAt) return null;
  return Math.max(0, (new Date(r.resolvedAt).getTime() - new Date(r.createdAt).getTime()) / DAY_MS);
}

/** Tempo medio, em dias, entre o relato e a resolucao (null sem relatos resolvidos). */
export function averageResolutionDays(reports: Report[]): number | null {
  const days = reports.map(resolutionDays).filter((d): d is number => d !== null);
  if (!days.length) return null;
  return days.reduce((a, b) => a + b, 0) / days.length;
}

export interface PlaceStats {
  /** Nome do bairro ou da rua */
  name: string;
  /** Para ruas: bairro onde ficam os relatos */
  neighborhood?: string | null;
  open: number;
  resolved: number;
  total: number;
  avgDays: number | null;
}

function placeStats(reports: Report[], keyOf: (r: Report) => string | null, extra?: (r: Report) => Partial<PlaceStats>): PlaceStats[] {
  const groups = new Map<string, Report[]>();
  for (const r of reports) {
    const k = keyOf(r);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups]
    .map(([name, list]) => ({
      name,
      ...extra?.(list[0]),
      open: list.filter((r) => r.status !== 'resolvido').length,
      resolved: list.filter((r) => r.status === 'resolvido').length,
      total: list.length,
      avgDays: averageResolutionDays(list),
    }))
    .sort((a, b) => b.open - a.open || b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'));
}

/** Relatos por bairro (pelo nome salvo no relato). */
export function neighborhoodStats(reports: Report[]): PlaceStats[] {
  return placeStats(reports, (r) => r.neighborhood);
}

/** Relatos por rua; a mesma rua em bairros diferentes conta separado. */
export function streetStats(reports: Report[]): PlaceStats[] {
  return placeStats(
    reports,
    (r) => (r.street ? `${r.street}|${r.neighborhood ?? ''}` : null),
    (r) => ({ name: r.street ?? '', neighborhood: r.neighborhood }),
  );
}

/** Historico: mais recentes primeiro; busca por protocolo, rua, bairro ou tipo de problema. */
export function searchHistory(reports: Report[], query: string): Report[] {
  const q = query.trim();
  return reports
    .filter((r) => !q || matchesQuery(`${r.protocol} ${r.street ?? ''} ${r.neighborhood ?? ''} ${getCategory(r.category).label}`, q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
