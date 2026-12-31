import type { Municipality } from '../types';

/**
 * Municipios atendidos no piloto (Piaui). Poligonos simplificados — em producao,
 * substituir pelos limites oficiais do IBGE (tabela `municipalities` no PostGIS).
 */
export const MUNICIPALITIES: Municipality[] = [
  {
    id: 'teresina',
    name: 'Teresina',
    uf: 'PI',
    center: { lat: -5.0892, lng: -42.8019 },
    polygon: [
      { lat: -4.93, lng: -42.88 },
      { lat: -4.95, lng: -42.68 },
      { lat: -5.12, lng: -42.64 },
      { lat: -5.25, lng: -42.70 },
      { lat: -5.25, lng: -42.86 },
      { lat: -5.10, lng: -42.84 },
      { lat: -5.02, lng: -42.90 },
    ],
    neighborhoods: [
      { name: 'Centro', center: { lat: -5.0892, lng: -42.8102 }, equityWeight: 0 },
      { name: 'Jóquei', center: { lat: -5.0660, lng: -42.7780 }, equityWeight: 0 },
      { name: 'Fátima', center: { lat: -5.0750, lng: -42.7930 }, equityWeight: 0 },
      { name: 'Dirceu Arcoverde', center: { lat: -5.0880, lng: -42.7330 }, equityWeight: 20 },
      { name: 'Itararé', center: { lat: -5.1010, lng: -42.7460 }, equityWeight: 20 },
      { name: 'Mocambinho', center: { lat: -5.0300, lng: -42.8000 }, equityWeight: 15 },
      { name: 'Santa Maria da Codipi', center: { lat: -4.9850, lng: -42.7900 }, equityWeight: 30 },
      { name: 'Angelim', center: { lat: -5.1500, lng: -42.7800 }, equityWeight: 25 },
      { name: 'Promorar', center: { lat: -5.1290, lng: -42.7900 }, equityWeight: 25 },
      { name: 'Vale do Gavião', center: { lat: -5.0840, lng: -42.6960 }, equityWeight: 30 },
    ],
  },
  {
    id: 'parnaiba',
    name: 'Parnaíba',
    uf: 'PI',
    center: { lat: -2.9055, lng: -41.7769 },
    polygon: [
      { lat: -2.82, lng: -41.88 },
      { lat: -2.82, lng: -41.68 },
      { lat: -3.02, lng: -41.68 },
      { lat: -3.02, lng: -41.88 },
    ],
    neighborhoods: [
      { name: 'Centro', center: { lat: -2.9040, lng: -41.7740 }, equityWeight: 0 },
      { name: 'São José', center: { lat: -2.8900, lng: -41.7600 }, equityWeight: 10 },
      { name: 'Piauí', center: { lat: -2.9200, lng: -41.7550 }, equityWeight: 15 },
      { name: 'Planalto', center: { lat: -2.9350, lng: -41.7800 }, equityWeight: 25 },
    ],
  },
  {
    id: 'picos',
    name: 'Picos',
    uf: 'PI',
    center: { lat: -7.0769, lng: -41.4669 },
    polygon: [
      { lat: -7.00, lng: -41.55 },
      { lat: -7.00, lng: -41.40 },
      { lat: -7.15, lng: -41.40 },
      { lat: -7.15, lng: -41.55 },
    ],
    neighborhoods: [
      { name: 'Centro', center: { lat: -7.0770, lng: -41.4670 }, equityWeight: 0 },
      { name: 'Junco', center: { lat: -7.0650, lng: -41.4800 }, equityWeight: 15 },
      { name: 'Bomba', center: { lat: -7.0900, lng: -41.4550 }, equityWeight: 25 },
    ],
  },
];

export function getMunicipality(id: string): Municipality | undefined {
  return MUNICIPALITIES.find((m) => m.id === id);
}
