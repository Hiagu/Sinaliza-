import type { Report } from '../types';
import { getCategory, STATUS_LABEL } from './categories';
import { urgency, URGENCY_LABEL } from './score';

/** Celula entre aspas; texto iniciado por = + - @ nao vira formula na planilha. */
function cell(value: string | number): string {
  const s = String(value);
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
}

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '');

/** Planilha dos relatos (separador ";", como o Excel em portugues espera). Sem texto livre do cidadao. */
export function reportsToCsv(reports: Report[], now: Date = new Date()): string {
  const head = ['Protocolo', 'Tipo', 'Situação', 'Rua', 'Bairro', 'Aberto em', 'Resolvido em', 'Apoios', 'Urgência'];
  const rows = reports.map((r) => [
    r.protocol,
    getCategory(r.category).label,
    STATUS_LABEL[r.status],
    r.street ?? '',
    r.neighborhood ?? '',
    date(r.createdAt),
    date(r.resolvedAt),
    r.confirmations,
    r.status === 'resolvido' ? '' : URGENCY_LABEL[urgency(r, now).level],
  ]);
  return [head, ...rows].map((row) => row.map(cell).join(';')).join('\r\n');
}
