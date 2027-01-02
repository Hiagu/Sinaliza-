import { describe, expect, it } from 'vitest';
import { isExplicit } from './nsfw';

const p = (className: string, probability: number) => ({ className, probability });

describe('limite de conteudo explicito', () => {
  it('bloqueia quando as classes explicitas somam o limite', () => {
    expect(isExplicit([p('Porn', 0.5), p('Hentai', 0.25), p('Neutral', 0.25)])).toBe(true);
  });
  it('deixa passar foto comum', () => {
    expect(isExplicit([p('Neutral', 0.9), p('Drawing', 0.05), p('Sexy', 0.05)])).toBe(false);
  });
});
