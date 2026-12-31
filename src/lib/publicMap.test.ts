import { describe, expect, it } from 'vitest';
import { makeReport } from '../test/fixtures';
import { isOnPublicMap, RESOLVED_ON_MAP_DAYS } from './publicMap';

const now = new Date('2027-02-01T12:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

describe('mapa publico', () => {
  it('mostra sempre os relatos abertos', () => {
    expect(isOnPublicMap(makeReport({ status: 'recebido', createdAt: daysAgo(400) }), now)).toBe(true);
    expect(isOnPublicMap(makeReport({ status: 'em_analise' }), now)).toBe(true);
  });
  it('mostra o resolvido por um tempo e depois tira do mapa', () => {
    expect(isOnPublicMap(makeReport({ status: 'resolvido', resolvedAt: daysAgo(RESOLVED_ON_MAP_DAYS - 1) }), now)).toBe(true);
    expect(isOnPublicMap(makeReport({ status: 'resolvido', resolvedAt: daysAgo(RESOLVED_ON_MAP_DAYS + 1) }), now)).toBe(false);
  });
  it('sem data de resolucao, usa a ultima atualizacao', () => {
    expect(isOnPublicMap(makeReport({ status: 'resolvido', resolvedAt: null, updatedAt: daysAgo(2) }), now)).toBe(true);
  });
});
