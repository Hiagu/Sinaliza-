import { describe, expect, it } from 'vitest';
import { niceTicks } from './scale';

describe('niceTicks', () => {
  it('arredonda o topo do eixo para valores limpos', () => {
    expect(niceTicks(7)).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks(18)).toEqual([0, 5, 10, 15, 20]);
    expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
  });
  it('mostra um eixo minimo quando nao ha dados', () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});
