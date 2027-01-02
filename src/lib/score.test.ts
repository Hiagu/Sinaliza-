import { describe, expect, it } from 'vitest';
import { makeReport } from '../test/fixtures';
import { MUNICIPALITIES } from './municipalities';
import { DENGUE_BONUS, equityWeightFor, isContested, priorityScore, sortByPriority, updateEquity, urgency } from './score';

const now = new Date('2027-01-10T12:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

describe('priorityScore', () => {
  it('aplica (confirmacoes x dias) + dengue + equidade', () => {
    const r = makeReport({ category: 'dengue', confirmations: 4, createdAt: daysAgo(3), neighborhood: 'Centro' });
    const s = priorityScore(r, now);
    expect(s.confirmations).toBe(5);
    expect(s.daysOpen).toBe(3);
    expect(s.base).toBe(15);
    expect(s.dengueBonus).toBe(DENGUE_BONUS);
    expect(s.equityWeight).toBe(equityWeightFor(r));
    expect(s.total).toBe(15 + DENGUE_BONUS + s.equityWeight);
  });
  it('usa o peso de equidade calculado com todos os relatos da cidade', () => {
    // Todos os relatos no Centro: os outros bairros de Piripiri relatam abaixo da media
    const outro = MUNICIPALITIES[0].neighborhoods.find((n) => n.name !== 'Centro' && n.population)!.name;
    updateEquity([makeReport({ neighborhood: 'Centro' }), makeReport({ neighborhood: 'Centro' })]);
    expect(equityWeightFor({ municipalityId: 'piripiri', neighborhood: outro })).toBe(30);
    expect(equityWeightFor({ municipalityId: 'piripiri', neighborhood: 'Centro' })).toBe(0);
    expect(equityWeightFor({ municipalityId: 'piripiri', neighborhood: 'Inexistente' })).toBe(0);
    expect(equityWeightFor({ municipalityId: 'outro-municipio', neighborhood: outro })).toBe(0);
    updateEquity([]);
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

describe('urgency', () => {
  const level = (over: Parameters<typeof makeReport>[0]) => urgency(makeReport({ neighborhood: null, createdAt: daysAgo(1), ...over }), now).level;

  it('separa os tres niveis por pessoas e tempo de espera', () => {
    updateEquity([]);
    expect(level({})).toBe(2);
    expect(level({ confirmations: 2 })).toBe(1);
    expect(level({ createdAt: daysAgo(8) })).toBe(1);
    expect(level({ confirmations: 9 })).toBe(0);
    expect(level({ createdAt: daysAgo(31) })).toBe(0);
  });
  it('dengue sobe um nivel e conserto contestado volta para o topo', () => {
    expect(level({ category: 'dengue' })).toBe(1);
    expect(level({ category: 'dengue', confirmations: 20 })).toBe(0);
    expect(level({ status: 'resolvido', validationsReopen: 1 })).toBe(0);
    expect(level({ status: 'resolvido' })).toBe(2);
  });
});
