import { describe, expect, it } from 'vitest';
import { nearestStreet, placeLabel, searchStreets, type Street } from './place';

const streets: Street[] = [
  { name: 'Avenida Doutor Pádua Mendes', lat: -4.2769, lng: -41.7782, neighborhood: 'Centro' },
  { name: 'Rua São João', lat: -4.2550, lng: -41.7640, neighborhood: 'São João' },
];

describe('placeLabel', () => {
  it('monta "rua, bairro" e lida com dados faltando', () => {
    expect(placeLabel({ street: 'Rua A', neighborhood: 'Centro' })).toBe('Rua A, bairro Centro');
    expect(placeLabel({ street: null, neighborhood: 'Centro' })).toBe('Bairro Centro');
    expect(placeLabel({ street: 'Rua A', neighborhood: null })).toBe('Rua A');
    expect(placeLabel({ neighborhood: null })).toBe('Local sem rua ou bairro informado');
  });
});

describe('searchStreets', () => {
  it('encontra por nome da rua ou do bairro, sem acento', () => {
    expect(searchStreets('padua', 8, streets).map((s) => s.name)).toEqual(['Avenida Doutor Pádua Mendes']);
    expect(searchStreets('sao joao', 8, streets).map((s) => s.name)).toEqual(['Rua São João']);
  });
  it('so busca a partir de 2 letras', () => {
    expect(searchStreets('a', 8, streets)).toEqual([]);
  });
});

describe('nearestStreet', () => {
  it('escolhe a rua mais proxima dentro do limite', () => {
    expect(nearestStreet({ lat: -4.2770, lng: -41.7782 }, streets)?.name).toBe('Avenida Doutor Pádua Mendes');
  });
  it('nao chuta rua quando o ponto esta longe de todas', () => {
    expect(nearestStreet({ lat: -4.40, lng: -41.90 }, streets)).toBeNull();
  });
});
