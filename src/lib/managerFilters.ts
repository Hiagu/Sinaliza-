import type { CategoryId, Report, Status } from '../types';
import { MUNICIPALITIES } from './municipalities';
import { isContested, priorityScore } from './score';

export interface ManagerFilter {
  municipalityId: string | 'todos';
  neighborhood: string | 'todos';
  category: CategoryId | 'todas';
  status: Status | 'abertos' | 'todos';
  /** 0 = todo o periodo */
  periodDays: number;
  onlyContested: boolean;
}

/** Padrao: o municipio atendido (Piripiri-PI), ja com a lista de bairros liberada. */
export const DEFAULT_FILTER: ManagerFilter = {
  municipalityId: MUNICIPALITIES[0].id,
  neighborhood: 'todos',
  category: 'todas',
  status: 'abertos',
  periodDays: 0,
  onlyContested: false,
};

const DAY_MS = 86_400_000;

/** Filtros combinados do painel do gestor (RF11). */
export function applyManagerFilter(reports: Report[], f: ManagerFilter, now: Date = new Date()): Report[] {
  const since = f.periodDays ? now.getTime() - f.periodDays * DAY_MS : 0;
  return reports.filter((r) => {
    if (f.municipalityId !== 'todos' && r.municipalityId !== f.municipalityId) return false;
    if (f.neighborhood !== 'todos' && r.neighborhood !== f.neighborhood) return false;
    if (f.category !== 'todas' && r.category !== f.category) return false;
    if (f.status === 'abertos' && r.status === 'resolvido') return false;
    if (f.status !== 'abertos' && f.status !== 'todos' && r.status !== f.status) return false;
    if (since && new Date(r.createdAt).getTime() < since) return false;
    if (f.onlyContested && !(r.status === 'resolvido' && isContested(r))) return false;
    return true;
  });
}

export const HOT_MIN_CONFIRMATIONS = 5;
export const HOT_WINDOW_HOURS = 72;

/** Destaque automatico: muitas confirmacoes e apoio recente. */
export function isHot(r: Report, now: Date = new Date()): boolean {
  if (r.status === 'resolvido' || r.confirmations < HOT_MIN_CONFIRMATIONS || !r.lastConfirmationAt) return false;
  return now.getTime() - new Date(r.lastConfirmationAt).getTime() <= HOT_WINDOW_HOURS * 3_600_000;
}

/** Intensidade do mapa de calor ponderada pelas confirmacoes (0..1). */
export function heatIntensity(r: Report): number {
  return Math.min(1, (1 + r.confirmations) / 10);
}

export interface CriticalArea {
  municipalityId: string;
  neighborhood: string;
  open: number;
  score: number;
}

/** Areas criticas: bairros com maior soma de score de prioridade. */
export function criticalAreas(reports: Report[], limit = 5, now: Date = new Date()): CriticalArea[] {
  const map = new Map<string, CriticalArea>();
  for (const r of reports) {
    if (r.status === 'resolvido' || !r.neighborhood) continue;
    const key = `${r.municipalityId}|${r.neighborhood}`;
    const area = map.get(key) ?? { municipalityId: r.municipalityId, neighborhood: r.neighborhood, open: 0, score: 0 };
    area.open += 1;
    area.score += priorityScore(r, now).total;
    map.set(key, area);
  }
  return [...map.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}
