import type { Neighborhood, Report } from '../types';

/**
 * Peso de equidade (Matthews et al. / SeeClickFix): bairros que relatam pouco nem sempre tem
 * menos problemas, muitas vezes tem menos acesso ou costume de usar apps. Para o mapa nao
 * favorecer so quem relata mais, cada bairro ganha ate MAX_EQUITY_WEIGHT pontos na prioridade
 * conforme relata abaixo da media da cidade, medido em relatos por morador (Censo 2022).
 *
 *   taxa do bairro = relatos do bairro / moradores
 *   taxa da cidade = relatos de todos os bairros / todos os moradores
 *   peso = 30 x (1 - taxa do bairro / taxa da cidade), entre 0 e 30
 *
 * Bairro na media ou acima: 0. Bairro sem nenhum relato: 30.
 */
export const MAX_EQUITY_WEIGHT = 30;

export interface EquityInfo {
  population: number;
  reports: number;
  /** Relatos por mil moradores */
  perThousand: number;
  weight: number;
}

export function computeEquity(reports: Pick<Report, 'neighborhood'>[], neighborhoods: Neighborhood[]): Map<string, EquityInfo> {
  const counts = new Map<string, number>();
  for (const r of reports) if (r.neighborhood) counts.set(r.neighborhood, (counts.get(r.neighborhood) ?? 0) + 1);

  const withPop = neighborhoods.filter((n) => (n.population ?? 0) > 0);
  const totalPop = withPop.reduce((a, n) => a + (n.population ?? 0), 0);
  const totalReports = withPop.reduce((a, n) => a + (counts.get(n.name) ?? 0), 0);
  const cityRate = totalPop ? totalReports / totalPop : 0;

  const out = new Map<string, EquityInfo>();
  for (const n of withPop) {
    const population = n.population ?? 0;
    const count = counts.get(n.name) ?? 0;
    const rate = count / population;
    // Sem nenhum relato na cidade nao ha com o que comparar: todos ficam neutros
    const weight = cityRate ? Math.round(MAX_EQUITY_WEIGHT * Math.min(1, Math.max(0, 1 - rate / cityRate))) : 0;
    out.set(n.name, { population, reports: count, perThousand: rate * 1000, weight });
  }
  return out;
}
