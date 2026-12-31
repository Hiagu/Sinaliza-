import data from '../data/municipio.json';
import type { Municipality } from '../types';

/**
 * Municipio atendido: Piripiri-PI. Dados oficiais gerados por `npm run localidade`
 * (IBGE: limites, nomes e contornos dos bairros do Censo 2022; ruas do OpenStreetMap).
 */
export const MUNICIPALITIES: Municipality[] = [
  {
    id: 'piripiri',
    ibgeCode: data.id,
    name: data.name,
    uf: data.uf,
    center: data.center,
    polygon: data.polygon,
    neighborhoods: data.neighborhoods,
  },
];

/** Ruas com nome (OpenStreetMap), usadas na busca de local ao relatar. */
export const STREETS = data.streets;

/** Creditos das fontes de dados, exibidos no app. */
export const DATA_SOURCES = data.sources;

export function getMunicipality(id: string): Municipality | undefined {
  return MUNICIPALITIES.find((m) => m.id === id);
}
