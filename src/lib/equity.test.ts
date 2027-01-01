import { describe, expect, it } from 'vitest';
import type { Neighborhood } from '../types';
import { computeEquity, MAX_EQUITY_WEIGHT } from './equity';

const n = (name: string, population?: number): Neighborhood => ({ name, center: { lat: 0, lng: 0 }, population });
const reports = (counts: Record<string, number>) => Object.entries(counts).flatMap(([neighborhood, k]) => Array.from({ length: k }, () => ({ neighborhood })));

describe('peso de equidade', () => {
  const bairros = [n('Centro', 1000), n('Periferia', 1000), n('Meio', 1000)];

  it('bairro sem relatos ganha o peso maximo; na media ou acima, zero', () => {
    // cidade: 30 relatos / 3000 moradores = 10 por mil
    const e = computeEquity(reports({ Centro: 20, Meio: 10 }), bairros);
    expect(e.get('Periferia')?.weight).toBe(MAX_EQUITY_WEIGHT);
    expect(e.get('Meio')?.weight).toBe(0);
    expect(e.get('Centro')?.weight).toBe(0);
  });

  it('compara por morador, nao pelo numero bruto de relatos', () => {
    // Bairro grande com mais relatos brutos, mas menos por morador, recebe peso
    const e = computeEquity(reports({ Grande: 10, Pequeno: 10 }), [n('Grande', 4000), n('Pequeno', 1000)]);
    expect(e.get('Grande')?.reports).toBe(10);
    expect(e.get('Grande')?.perThousand).toBeCloseTo(2.5);
    // cidade: 20 relatos / 5000 moradores = 4 por mil; Grande: 2,5 por mil -> 30 x (1 - 2,5 / 4) = 11
    expect(e.get('Grande')?.weight).toBe(11);
    expect(e.get('Pequeno')?.weight).toBe(0);
  });

  it('sem relatos na cidade ou sem populacao, ninguem ganha peso', () => {
    expect(computeEquity([], bairros).get('Periferia')?.weight).toBe(0);
    expect(computeEquity(reports({ Centro: 5 }), [n('SemDado')]).get('SemDado')).toBeUndefined();
  });
});
