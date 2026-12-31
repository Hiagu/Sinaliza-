import { describe, expect, it } from 'vitest';
import { makeReport } from '../test/fixtures';
import { DENGUE_BONUS, isContested, priorityScore, sortByPriority } from './score';

const now = new Date('2027-01-10T12:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

describe('priorityScore', () => {
  it('aplica (confirmacoes x dias) + dengue + equidade', () => {
    const r = makeReport({ category: 'dengue', confirmations: 4, createdAt: daysAgo(3), neighborhood: 'Vale do Gavião' });
    const s = priorityScore(r, now);
    expect(s.confirmations).toBe(5);
    expect(s.daysOpen).toBe(3);
    expect(s.base).toBe(15);
    expect(s.dengueBonus).toBe(DENGUE_BONUS);
    expect(s.equityWeight).toBe(30);
    expect(s.total).toBe(15 + DENGUE_BONUS + 30);
  });
  it('conta no minimo 1 dia e zera relatos resolvidos', () => {
    expect(priorityScore(makeReport({ createdAt: now.toISOString() }), now).daysOpen).toBe(1);
    expect(priorityScore(makeReport({ status: 'resolvido', confirmations: 9 }), now).total).toBe(0);
  });
  it('ordena do mais prioritario para o menos', () => {
    const a = makeReport({ id: 'a', confirmations: 0, createdAt: daysAgo(1) });
    const b = makeReport({ id: 'b', confirmations: 10, createdAt: daysAgo(5) });
    expect(sortByPriority([a, b], now).map((r) => r.id)).toEqual(['b', 'a']);
  });
});

describe('isContested', () => {
  it('marca como contestado quando "Voltou" empata ou supera "Ficou bom"', () => {
    expect(isContested(makeReport({ validationsOk: 1, validationsReopen: 1 }))).toBe(true);
    expect(isContested(makeReport({ validationsOk: 3, validationsReopen: 1 }))).toBe(false);
    expect(isContested(makeReport())).toBe(false);
  });
});
