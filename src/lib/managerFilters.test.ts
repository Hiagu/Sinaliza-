import { describe, expect, it } from 'vitest';
import { makeReport } from '../test/fixtures';
import { applyManagerFilter, criticalAreas, DEFAULT_FILTER, heatIntensity, isHot } from './managerFilters';

const now = new Date('2027-01-10T12:00:00Z');
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

describe('applyManagerFilter', () => {
  const reports = [
    makeReport({ id: 'a', category: 'dengue', createdAt: hoursAgo(24) }),
    makeReport({ id: 'b', municipalityId: 'outro-municipio', neighborhood: 'Centro', createdAt: hoursAgo(24 * 20) }),
    makeReport({ id: 'c', status: 'resolvido', validationsReopen: 2, validationsOk: 1 }),
    makeReport({ id: 'd', status: 'resolvido', validationsOk: 3 }),
  ];
  const ids = (f: Partial<typeof DEFAULT_FILTER>) => applyManagerFilter(reports, { ...DEFAULT_FILTER, ...f }, now).map((r) => r.id);

  it('comeca em Piripiri e mostra apenas abertos', () => {
    expect(DEFAULT_FILTER.municipalityId).toBe('piripiri');
    expect(ids({})).toEqual(['a']);
    expect(ids({ municipalityId: 'todos' })).toEqual(['a', 'b']);
  });
  it('combina municipio, categoria e periodo', () => {
    expect(ids({ municipalityId: 'outro-municipio' })).toEqual(['b']);
    expect(ids({ municipalityId: 'todos', category: 'dengue' })).toEqual(['a']);
    expect(ids({ municipalityId: 'todos', periodDays: 7 })).toEqual(['a']);
  });
  it('filtra apenas contestados apos fechamento', () => {
    expect(ids({ status: 'todos', onlyContested: true })).toEqual(['c']);
  });
});

describe('isHot', () => {
  it('destaca relato com muitas confirmacoes recentes', () => {
    expect(isHot(makeReport({ confirmations: 6, lastConfirmationAt: hoursAgo(10) }), now)).toBe(true);
    expect(isHot(makeReport({ confirmations: 6, lastConfirmationAt: hoursAgo(100) }), now)).toBe(false);
    expect(isHot(makeReport({ confirmations: 2, lastConfirmationAt: hoursAgo(1) }), now)).toBe(false);
  });
});

describe('heatIntensity e criticalAreas', () => {
  it('pondera intensidade pelas confirmacoes, limitada a 1', () => {
    expect(heatIntensity(makeReport({ confirmations: 0 }))).toBeCloseTo(0.1);
    expect(heatIntensity(makeReport({ confirmations: 50 }))).toBe(1);
  });
  it('ordena bairros pela soma do score', () => {
    const areas = criticalAreas(
      [
        makeReport({ id: '1', neighborhood: 'Centro', createdAt: hoursAgo(24) }),
        makeReport({ id: '2', neighborhood: 'Petecas', createdAt: hoursAgo(24) }),
        makeReport({ id: '3', neighborhood: 'Petecas', createdAt: hoursAgo(24) }),
      ],
      5,
      now,
    );
    expect(areas[0]).toMatchObject({ neighborhood: 'Petecas', open: 2 });
  });
});
