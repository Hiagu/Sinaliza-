import type { Report } from '../types';
import { computeEquity, type EquityInfo } from './equity';
import { MUNICIPALITIES } from './municipalities';

export const DENGUE_BONUS = 50;
const DAY_MS = 86_400_000;

export interface ScoreBreakdown {
  total: number;
  confirmations: number;
  daysOpen: number;
  base: number;
  dengueBonus: number;
  equityWeight: number;
}

/**
 * Pesos de equidade atuais, recalculados sempre que a lista completa de relatos e carregada
 * (useReports). Ficam aqui para todas as telas usarem o mesmo numero no score.
 */
let equity = new Map<string, EquityInfo>();

export function updateEquity(allReports: Report[]): void {
  const mun = MUNICIPALITIES[0];
  equity = computeEquity(
    allReports.filter((r) => r.municipalityId === mun.id),
    mun.neighborhoods,
  );
}

export function equityInfo(neighborhood: string | null): EquityInfo | undefined {
  return neighborhood ? equity.get(neighborhood) : undefined;
}

export function equityWeightFor(report: Pick<Report, 'municipalityId' | 'neighborhood'>): number {
  if (report.municipalityId !== MUNICIPALITIES[0].id) return 0;
  return equityInfo(report.neighborhood)?.weight ?? 0;
}

/**
 * Score de prioridade transparente (RF12):
 *   (confirmacoes x dias em aberto) + bonus dengue + peso de equidade
 * O relato original conta como 1 confirmacao. Relatos resolvidos tem score 0.
 */
export function priorityScore(report: Report, now: Date = new Date()): ScoreBreakdown {
  const confirmations = 1 + report.confirmations;
  const daysOpen = Math.max(1, Math.ceil((now.getTime() - new Date(report.createdAt).getTime()) / DAY_MS));
  const base = confirmations * daysOpen;
  const dengueBonus = report.category === 'dengue' ? DENGUE_BONUS : 0;
  const equityWeight = equityWeightFor(report);
  const total = report.status === 'resolvido' ? 0 : base + dengueBonus + equityWeight;
  return { total, confirmations, daysOpen, base, dengueBonus, equityWeight };
}

export function sortByPriority(reports: Report[], now: Date = new Date()): Report[] {
  return [...reports]
    .map((r) => ({ r, s: priorityScore(r, now).total }))
    .sort((a, b) => b.s - a.s)
    .map(({ r }) => r);
}

/** Relato contestado: alguem disse "Voltou / Nao foi resolvido" apos o fechamento. */
export function isContested(r: Report): boolean {
  return r.validationsReopen > 0 && r.validationsReopen >= r.validationsOk;
}
