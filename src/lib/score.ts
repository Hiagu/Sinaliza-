import type { Report } from '../types';
import { computeEquity, MAX_EQUITY_WEIGHT, type EquityInfo } from './equity';
import type { IconName } from './icons';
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

/** Ordem da fila: primeiro o nivel de urgencia, depois a pontuacao (pessoas x dias + pesos). */
export function sortByPriority(reports: Report[], now: Date = new Date()): Report[] {
  return [...reports]
    .map((r) => ({ r, level: urgency(r, now).level, s: priorityScore(r, now).total }))
    .sort((a, b) => a.level - b.level || b.s - a.s)
    .map(({ r }) => r);
}

/** Relato contestado: alguem disse "Voltou / Nao foi resolvido" apos o fechamento. */
export function isContested(r: Report): boolean {
  return r.validationsReopen > 0 && r.validationsReopen >= r.validationsOk;
}

/** Nivel de urgencia mostrado ao gestor: 0 = resolver agora, 1 = nesta semana, 2 = pode esperar. */
export type UrgencyLevel = 0 | 1 | 2;

export const URGENCY_LABEL: Record<UrgencyLevel, string> = { 0: 'Resolver agora', 1: 'Nesta semana', 2: 'Pode esperar' };

export interface Urgency {
  level: UrgencyLevel;
  /** Motivos em palavras, mostrados no lugar de uma nota */
  reasons: { icon: IconName; text: string }[];
}

/** Bairro com peso de equidade a partir daqui "relata pouco" e sobe um nivel. */
const LOW_REPORTING = MAX_EQUITY_WEIGHT / 2;

/**
 * Regra (proposta do projeto, RF12):
 *   agora: 10 pessoas ou mais, mais de 30 dias, ou conserto contestado
 *   nesta semana: 3 pessoas ou mais, ou mais de 7 dias
 *   pode esperar: os demais
 * Foco de dengue ou bairro que relata pouco sobem um nivel (no maximo um).
 */
export function urgency(report: Report, now: Date = new Date()): Urgency {
  if (report.status === 'resolvido') {
    return isContested(report)
      ? { level: 0, reasons: [{ icon: 'thumb_down', text: 'conserto contestado' }] }
      : { level: 2, reasons: [{ icon: 'task_alt', text: 'resolvido' }] };
  }
  const { confirmations: people, daysOpen, equityWeight } = priorityScore(report, now);
  const reasons: Urgency['reasons'] = [
    { icon: 'visibility', text: people === 1 ? '1 pessoa' : `${people} pessoas` },
    { icon: 'schedule', text: daysOpen === 1 ? '1 dia' : `${daysOpen} dias` },
  ];
  const base: UrgencyLevel = people >= 10 || daysOpen > 30 ? 0 : people >= 3 || daysOpen > 7 ? 1 : 2;
  if (report.category === 'dengue') reasons.push({ icon: 'pest_control', text: 'foco de dengue' });
  const quiet = equityWeight >= LOW_REPORTING;
  if (quiet) reasons.push({ icon: 'location_city', text: 'bairro relata pouco' });
  const raise = report.category === 'dengue' || quiet ? 1 : 0;
  return { level: Math.max(0, base - raise) as UrgencyLevel, reasons };
}
