import type { Report } from '../types';

/**
 * Por quantos dias um relato resolvido continua no mapa publico, com o icone de resolvido.
 * Mostra para a vizinhanca que o aviso deu resultado (Banco Mundial: retorno ao cidadao);
 * depois sai do mapa para nao poluir e fica so no historico (pelo protocolo e no painel do gestor).
 */
export const RESOLVED_ON_MAP_DAYS = 30;

const DAY = 24 * 60 * 60 * 1000;

export function isOnPublicMap(r: Pick<Report, 'status' | 'resolvedAt' | 'updatedAt'>, now: Date = new Date()): boolean {
  if (r.status !== 'resolvido') return true;
  const at = Date.parse(r.resolvedAt ?? r.updatedAt);
  return Number.isFinite(at) && now.getTime() - at <= RESOLVED_ON_MAP_DAYS * DAY;
}
