/** Topo "redondo" do eixo e as marcas (ex.: 0, 5, 10, 15, 20) para ate ~4 divisoes. */
export function niceTicks(max: number, divisions = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / divisions;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6);
}
