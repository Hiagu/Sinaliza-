import { describe, expect, it } from 'vitest';
import { makeReport } from '../test/fixtures';
import { averageResolutionDays, countByCategory, neighborhoodStats, searchHistory, startOfWeek, streetStats, weeklySeries } from './managerStats';

// Quarta-feira, 13/01/2027, meio-dia (horario local)
const now = new Date(2027, 0, 13, 12);
const at = (y: number, m: number, d: number) => new Date(y, m, d, 10).toISOString();

describe('startOfWeek', () => {
  it('volta para a segunda-feira', () => {
    expect(startOfWeek(now)).toEqual(new Date(2027, 0, 11));
    expect(startOfWeek(new Date(2027, 0, 17, 23))).toEqual(new Date(2027, 0, 11)); // domingo
  });
});

describe('weeklySeries', () => {
  it('conta recebidos pela data do relato e resolvidos pela data da resolucao', () => {
    const reports = [
      makeReport({ id: 'a', createdAt: at(2027, 0, 12) }),
      makeReport({ id: 'b', createdAt: at(2027, 0, 5), status: 'resolvido', resolvedAt: at(2027, 0, 12) }),
      makeReport({ id: 'c', createdAt: at(2026, 10, 1) }), // fora da janela
    ];
    const w = weeklySeries(reports, 3, now);
    expect(w.map((p) => p.start)).toEqual([new Date(2026, 11, 28), new Date(2027, 0, 4), new Date(2027, 0, 11)]);
    expect(w.map((p) => [p.received, p.resolved])).toEqual([[0, 0], [1, 0], [1, 1]]);
  });
});

describe('countByCategory', () => {
  it('ordena do maior para o menor e omite tipos sem relato', () => {
    const r = [makeReport({ category: 'lixo' }), makeReport({ category: 'lixo' }), makeReport({ category: 'buraco' })];
    expect(countByCategory(r).map((c) => [c.category, c.count])).toEqual([['lixo', 2], ['buraco', 1]]);
  });
});

describe('averageResolutionDays', () => {
  it('faz a media so dos resolvidos', () => {
    const r = [
      makeReport({ createdAt: at(2027, 0, 1), resolvedAt: at(2027, 0, 3), status: 'resolvido' }),
      makeReport({ createdAt: at(2027, 0, 1), resolvedAt: at(2027, 0, 5), status: 'resolvido' }),
      makeReport({ createdAt: at(2027, 0, 1) }),
    ];
    expect(averageResolutionDays(r)).toBeCloseTo(3);
    expect(averageResolutionDays([makeReport()])).toBeNull();
  });
});

describe('bairros e ruas', () => {
  const r = [
    makeReport({ id: '1', neighborhood: 'Centro', street: 'Rua A' }),
    makeReport({ id: '2', neighborhood: 'Centro', street: 'Rua A', status: 'resolvido' }),
    makeReport({ id: '3', neighborhood: 'Petecas', street: 'Rua A' }),
    makeReport({ id: '4', neighborhood: 'Petecas', street: null }),
    makeReport({ id: '5', neighborhood: null, street: null }),
  ];
  it('agrupa por bairro com abertos, resolvidos e total', () => {
    expect(neighborhoodStats(r).map((s) => [s.name, s.open, s.resolved, s.total])).toEqual([
      ['Petecas', 2, 0, 2],
      ['Centro', 1, 1, 2],
    ]);
  });
  it('separa a mesma rua em bairros diferentes e ignora relato sem rua', () => {
    expect(streetStats(r).map((s) => [s.name, s.neighborhood, s.total])).toEqual([
      ['Rua A', 'Centro', 2],
      ['Rua A', 'Petecas', 1],
    ]);
  });
});

describe('searchHistory', () => {
  it('busca sem acento por rua, bairro, tipo ou protocolo e mostra os mais novos primeiro', () => {
    const r = [
      makeReport({ id: 'velho', createdAt: at(2027, 0, 1), neighborhood: 'São João' }),
      makeReport({ id: 'novo', createdAt: at(2027, 0, 9), neighborhood: 'São João', protocol: 'SNZ-ZZZZ-9999' }),
      makeReport({ id: 'outro', createdAt: at(2027, 0, 5), neighborhood: 'Centro', category: 'lixo' }),
    ];
    expect(searchHistory(r, 'sao joao').map((x) => x.id)).toEqual(['novo', 'velho']);
    expect(searchHistory(r, 'lixo').map((x) => x.id)).toEqual(['outro']);
    expect(searchHistory(r, 'zzzz').map((x) => x.id)).toEqual(['novo']);
    expect(searchHistory(r, '').map((x) => x.id)).toEqual(['novo', 'outro', 'velho']);
  });
});
