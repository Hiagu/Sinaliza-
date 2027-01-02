import { describe, expect, it } from 'vitest';
import type { Report } from '../types';
import { reportsToCsv } from './csv';

const report = {
  protocol: 'SNZ-AAAA-BBBB',
  category: 'buraco',
  status: 'recebido',
  street: '=HIPERLINK("x")',
  neighborhood: 'Centro',
  createdAt: '2026-12-01T12:00:00Z',
  resolvedAt: null,
  confirmations: 2,
} as Report;

describe('reportsToCsv', () => {
  it('gera cabecalho e uma linha por relato, sem deixar texto virar formula', () => {
    const lines = reportsToCsv([report]).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('"Protocolo";"Tipo"');
    expect(lines[1]).toContain(`"'=HIPERLINK(""x"")"`);
  });
});
