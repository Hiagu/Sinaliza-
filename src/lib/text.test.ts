import { describe, expect, it } from 'vitest';
import { foldText, matchesQuery } from './text';

describe('busca sem acentos', () => {
  it('ignora acentos e maiusculas', () => {
    expect(foldText('  São JOÃO ')).toBe('sao joao');
  });
  it('exige todas as palavras digitadas, em qualquer ordem', () => {
    expect(matchesQuery('Avenida Doutor Pádua Mendes', 'padua av')).toBe(true);
    expect(matchesQuery('Avenida Doutor Pádua Mendes', 'padua rua')).toBe(false);
  });
});
