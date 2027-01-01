// Gera src/data/municipio.json com limites, bairros e ruas do municipio atendido.
// Fontes (todas gratuitas):
//  - IBGE API de localidades e malhas: nome, UF e contorno do municipio
//  - IBGE API SIDRA (Censo 2022, tabela 9923): nomes, codigos e populacao residente dos bairros
//  - IBGE malha de bairros do Censo 2022 (shapefile por UF): contornos dos bairros
//  - OpenStreetMap (Overpass): ruas com nome, para a busca de local
// Uso: npm run localidade [codigo_ibge]   (padrao: 2208403 = Piripiri-PI)
import { writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

type Pt = [number, number]; // [lng, lat]

const IBGE_CODE = process.argv[2] ?? '2208403';
const UA = { 'User-Agent': 'sinaliza-gerador-de-dados/1.0' };
const BAIRROS_URL = (uf: string) =>
  `https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/bairros/shp/UF/${uf}_bairros_CD2022.zip`;

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { ...UA, ...(init?.headers ?? {}) } });
  if (!res.ok) throw new Error(`${res.status} em ${url}`);
  return (await res.json()) as T;
}

/** Le um .zip em memoria (apenas entradas "stored" ou "deflate"); devolve nome -> conteudo. */
function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('zip invalido');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('diretorio do zip invalido');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(local + 26);
    const lExtraLen = buf.readUInt16LE(local + 28);
    const data = buf.subarray(local + 30 + lNameLen + lExtraLen, local + 30 + lNameLen + lExtraLen + csize);
    if (method === 0) out.set(name, Buffer.from(data));
    else if (method === 8) out.set(name, inflateRawSync(data));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** Campos do .dbf (texto) por registro. */
function readDbf(buf: Buffer): Record<string, string>[] {
  const n = buf.readUInt32LE(4);
  const headerLen = buf.readUInt16LE(8);
  const recLen = buf.readUInt16LE(10);
  const fields: { name: string; len: number }[] = [];
  for (let i = 32; buf[i] !== 0x0d; i += 32) fields.push({ name: buf.toString('latin1', i, i + 11).replace(/\0.*$/, ''), len: buf[i + 16] });
  const rows: Record<string, string>[] = [];
  for (let r = 0; r < n; r++) {
    let p = headerLen + r * recLen + 1;
    const row: Record<string, string> = {};
    for (const f of fields) {
      row[f.name] = buf.toString('utf8', p, p + f.len).trim();
      p += f.len;
    }
    rows.push(row);
  }
  return rows;
}

/** Poligonos do .shp (tipo 5), um array de aneis por registro. */
function readShp(buf: Buffer): Pt[][][] {
  const shapes: Pt[][][] = [];
  let p = 100;
  while (p < buf.length) {
    const contentLen = buf.readInt32BE(p + 4) * 2;
    const c = p + 8;
    const type = buf.readInt32LE(c);
    const rings: Pt[][] = [];
    if (type === 5) {
      const numParts = buf.readInt32LE(c + 36);
      const numPoints = buf.readInt32LE(c + 40);
      const parts = Array.from({ length: numParts }, (_, i) => buf.readInt32LE(c + 44 + i * 4));
      const ptsAt = c + 44 + numParts * 4;
      for (let i = 0; i < numParts; i++) {
        const end = i + 1 < numParts ? parts[i + 1] : numPoints;
        const ring: Pt[] = [];
        for (let k = parts[i]; k < end; k++) ring.push([buf.readDoubleLE(ptsAt + k * 16), buf.readDoubleLE(ptsAt + k * 16 + 8)]);
        rings.push(ring);
      }
    }
    shapes.push(rings);
    p = c + contentLen;
  }
  return shapes;
}

/** Douglas-Peucker: simplifica o contorno mantendo a forma (tolerancia em graus). */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 4) return pts;
  const sq = tol * tol;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    let maxD = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      const dx = bx - ax;
      const dy = by - ay;
      const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
      const d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      if (d > maxD) [maxD, idx] = [d, i];
    }
    if (maxD > sq && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const round = (n: number) => Math.round(n * 1e5) / 1e5;
const toLatLng = (ring: Pt[]) => ring.map(([lng, lat]) => ({ lat: round(lat), lng: round(lng) }));

function ringArea(r: Pt[]): number {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
  return a / 2;
}

/** Centroide do maior anel (bom o bastante para posicionar rotulos e o mapa). */
function centroid(r: Pt[]): { lat: number; lng: number } {
  let x = 0;
  let y = 0;
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const f = r[j][0] * r[i][1] - r[i][0] * r[j][1];
    x += (r[j][0] + r[i][0]) * f;
    y += (r[j][1] + r[i][1]) * f;
    a += f;
  }
  return { lat: round(y / (3 * a)), lng: round(x / (3 * a)) };
}

function inside(lng: number, lat: number, ring: Pt[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Ponto garantidamente dentro do contorno: centroide, ou o meio do maior trecho horizontal na mesma latitude. */
function interiorPoint(r: Pt[]): { lat: number; lng: number } {
  const c = centroid(r);
  if (inside(c.lng, c.lat, r)) return c;
  const xs: number[] = [];
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > c.lat !== yj > c.lat) xs.push(((xj - xi) * (c.lat - yi)) / (yj - yi) + xi);
  }
  xs.sort((x, y) => x - y);
  let best = [xs[0], xs[1]];
  for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > best[1] - best[0]) best = [xs[k], xs[k + 1]];
  return { lat: c.lat, lng: round((best[0] + best[1]) / 2) };
}

/** Nome curto para chips e filtros: "Petecas e Residenciais Petecas 1, 2…" -> "Petecas". */
function shortName(name: string): string {
  return name.split(/,| e (?=Res|Conj)/)[0].trim();
}

// ---------------------------------------------------------------------------

const info = await getJson<{ nome: string; microrregiao: { mesorregiao: { UF: { sigla: string } } } }>(
  `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${IBGE_CODE}`,
);
const uf = info.microrregiao.mesorregiao.UF.sigla;
console.log(`Municipio: ${info.nome}-${uf} (${IBGE_CODE})`);

const malha = await getJson<{ features: { geometry: { type: string; coordinates: Pt[][] | Pt[][][] } }[] }>(
  `https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${IBGE_CODE}?formato=application/vnd.geo%2Bjson&qualidade=maxima`,
);
const g = malha.features[0].geometry;
const munRing = (g.type === 'Polygon' ? (g.coordinates as Pt[][])[0] : (g.coordinates as Pt[][][])[0][0]) as Pt[];

const sidra = await getJson<Record<string, string>[]>(`https://apisidra.ibge.gov.br/values/t/9923/n102/in%20n6%20${IBGE_CODE}/v/allxp/p/last`);
const officialNames = new Map<string, string>();
const population = new Map<string, number>();
for (const row of sidra.slice(1)) {
  officialNames.set(row.D1C, row.D1N.replace(/ - .+ - [A-Z]{2}$/, ''));
  // V = populacao residente (pessoas); "-" ou "X" quando o IBGE nao divulga
  if (/^\d+$/.test(row.V)) population.set(row.D1C, Number(row.V));
}
console.log(`SIDRA: ${officialNames.size} bairros oficiais`);

const zipRes = await fetch(BAIRROS_URL(uf), { headers: UA });
if (!zipRes.ok) throw new Error(`${zipRes.status} ao baixar a malha de bairros`);
const files = unzip(Buffer.from(await zipRes.arrayBuffer()));
const base = `${uf}_bairros_CD2022`;
const dbf = readDbf(files.get(`${base}.dbf`)!);
const shp = readShp(files.get(`${base}.shp`)!);

const neighborhoods = dbf
  .map((row, i) => ({ row, rings: shp[i] }))
  .filter(({ row }) => row.CD_MUN === IBGE_CODE)
  .map(({ row, rings }) => {
    const outer = rings.reduce((best, r) => (Math.abs(ringArea(r)) > Math.abs(ringArea(best)) ? r : best), rings[0]);
    const officialName = officialNames.get(row.CD_BAIRRO) ?? row.NM_BAIRRO;
    return {
      code: row.CD_BAIRRO,
      /** Nome curto, o que fica salvo no relato e aparece em filtros e graficos */
      name: shortName(officialName),
      officialName,
      center: interiorPoint(outer),
      /** Moradores (Censo 2022): base do peso de equidade, calculado no app pelos relatos por morador */
      population: population.get(row.CD_BAIRRO),
      polygon: toLatLng(simplify(outer, 0.00004)),
      raw: outer,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
console.log(`Malha: ${neighborhoods.length} contornos de bairro`);

const overpass = `[out:json][timeout:90];area["IBGE:GEOCODIGO"="${IBGE_CODE}"]->.a;way["highway"]["name"](area.a);out tags center;`;
const osm = await getJson<{ elements: { tags: { name: string }; center?: { lat: number; lon: number } }[] }>('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  body: new URLSearchParams({ data: overpass }),
});
const byName = new Map<string, { lat: number; lon: number }[]>();
for (const e of osm.elements) if (e.center) byName.set(e.tags.name, [...(byName.get(e.tags.name) ?? []), e.center]);
const streets = [...byName]
  .map(([name, pts]) => {
    const mid = [...pts].sort((a, b) => a.lat - b.lat)[Math.floor(pts.length / 2)];
    const nb = neighborhoods.find((n) => inside(mid.lon, mid.lat, n.raw));
    return { name, lat: round(mid.lat), lng: round(mid.lon), neighborhood: nb?.name ?? null };
  })
  .filter((s) => inside(s.lng, s.lat, munRing))
  .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
console.log(`OSM: ${streets.length} ruas com nome`);

const munSimple = simplify(munRing, 0.0005);
const data = {
  id: IBGE_CODE,
  name: info.nome,
  uf,
  center: neighborhoods.find((n) => n.name === 'Centro')?.center ?? centroid(munRing),
  polygon: toLatLng(munSimple),
  neighborhoods: neighborhoods.map(({ raw: _raw, ...n }) => n),
  streets,
  sources: {
    municipio: 'IBGE — API de localidades e malhas (servicodados.ibge.gov.br)',
    bairros: 'IBGE — Censo 2022: API SIDRA (tabela 9923) e malha de bairros',
    ruas: '© colaboradores do OpenStreetMap (ODbL)',
  },
  generatedAt: new Date().toISOString().slice(0, 10),
};

writeFileSync('src/data/municipio.json', `${JSON.stringify(data)}\n`);
console.log(`Gravado src/data/municipio.json (${(JSON.stringify(data).length / 1024).toFixed(1)} KB)`);
