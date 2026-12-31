import { describe, expect, it } from 'vitest';
import { fitWidth } from './image';

describe('fitWidth (compressao)', () => {
  it('limita a 1280 px mantendo proporcao', () => {
    expect(fitWidth(4000, 3000)).toEqual({ width: 1280, height: 960 });
  });
  it('nao amplia imagens pequenas', () => {
    expect(fitWidth(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
