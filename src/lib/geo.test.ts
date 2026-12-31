import { describe, expect, it } from 'vitest';
import { makeReport } from '../test/fixtures';
import { distanceMeters, findMunicipality, findNearbyDuplicates, nearestNeighborhood, pointInPolygon } from './geo';
import { MUNICIPALITIES } from './municipalities';


describe('distanceMeters', () => {
  it('retorna 0 para o mesmo ponto', () => {
    expect(distanceMeters({ lat: -5, lng: -42 }, { lat: -5, lng: -42 })).toBe(0);
  });
  it('calcula ~111 km por grau de latitude', () => {
    const d = distanceMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(d).toBeGreaterThan(110_000);
    expect(d).toBeLessThan(112_000);
  });
});

describe('geofencing municipal', () => {
  const square = [
    { lat: 0, lng: 0 }, { lat: 0, lng: 1 }, { lat: 1, lng: 1 }, { lat: 1, lng: 0 },
  ];
  it('detecta ponto dentro e fora do poligono', () => {
    expect(pointInPolygon({ lat: 0.5, lng: 0.5 }, square)).toBe(true);
    expect(pointInPolygon({ lat: 1.5, lng: 0.5 }, square)).toBe(false);
  });
  it('encontra Teresina pelo centro e rejeita Fortaleza', () => {
    expect(findMunicipality({ lat: -5.0892, lng: -42.8019 })?.id).toBe('teresina');
    expect(findMunicipality({ lat: -3.7319, lng: -38.5267 })).toBeNull();
  });
  it('todos os centros e bairros caem dentro do proprio municipio', () => {
    for (const m of MUNICIPALITIES) {
      expect(findMunicipality(m.center)?.id).toBe(m.id);
      for (const n of m.neighborhoods) expect(findMunicipality(n.center)?.id).toBe(m.id);
    }
  });
  it('retorna o bairro mais proximo', () => {
    const the = MUNICIPALITIES[0];
    expect(nearestNeighborhood({ lat: -5.0885, lng: -42.7335 }, the)?.name).toBe('Dirceu Arcoverde');
  });
});

describe('findNearbyDuplicates', () => {
  const base = { lat: -5.0892, lng: -42.8019 };
  it('sugere relato aberto da mesma categoria a ate 30 m', () => {
    const near = makeReport({ id: 'a', lat: base.lat + 0.0001 }); // ~11 m
    const far = makeReport({ id: 'b', lat: base.lat + 0.001 }); // ~111 m
    const otherCat = makeReport({ id: 'c', category: 'lixo' });
    const resolved = makeReport({ id: 'd', status: 'resolvido' });
    const res = findNearbyDuplicates(base, 'buraco', [near, far, otherCat, resolved]);
    expect(res.map((r) => r.id)).toEqual(['a']);
  });
});
