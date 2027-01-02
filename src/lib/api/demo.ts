import type { CategoryId, Report, ReportDraft, Status } from '../../types';
import { CATEGORIES } from '../categories';
import { findNearbyDuplicates, pointInPolygon } from '../geo';
import { idb } from '../idb';
import { blobToDataUrl } from '../image';
import { MUNICIPALITIES, STREETS } from '../municipalities';
import { nearestStreet } from '../place';
import { generateProtocol } from '../protocol';
import type { Api, ManagerSession } from './types';
import { AppError } from '../errors';

/**
 * Modo demonstracao: tudo fica no IndexedDB do proprio aparelho.
 * Usado quando VITE_SUPABASE_URL/ANON_KEY nao estao configuradas (ex.: banca do hackathon).
 */
const SESSION_KEY = 'sinaliza-demo-manager';
const listeners = new Set<(s: ManagerSession | null) => void>();

function nowIso() {
  return new Date().toISOString();
}

function seedReports(): Report[] {
  // Gerador deterministico para a demo ficar igual em todo aparelho
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out: Report[] = [];
  const statuses: Status[] = ['recebido', 'recebido', 'em_analise', 'resolvido'];
  for (const m of MUNICIPALITIES) {
    for (let i = 0; i < 60; i++) {
      // Sorteio proporcional aos moradores: bairros grandes (como o Centro) tem mais relatos
      let pick = rnd() * m.neighborhoods.reduce((sum, x) => sum + (x.population ?? 0), 0);
      const n = m.neighborhoods.find((x) => (pick -= x.population ?? 0) < 0) ?? m.neighborhoods[0];
      // Ponto sorteado perto do centro do bairro, mas sempre dentro do contorno oficial
      let pt = n.center;
      for (let t = 0; t < 60; t++) {
        const c = { lat: n.center.lat + (rnd() - 0.5) * 0.012, lng: n.center.lng + (rnd() - 0.5) * 0.012 };
        if (!n.polygon || pointInPolygon(c, n.polygon)) {
          pt = c;
          break;
        }
      }
      const cat = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)].id;
      const daysAgo = Math.floor(rnd() * 40);
      const created = new Date(Date.now() - daysAgo * 86_400_000 - rnd() * 86_400_000);
      const status = statuses[Math.floor(rnd() * statuses.length)];
      const confirmations = Math.floor(rnd() ** 2 * 25);
      const history: Report['history'] = [{ status: 'recebido', at: created.toISOString() }];
      // Datas de andamento nunca passam de agora (relatos de hoje nao "resolvem no futuro")
      const later = (days: number) => new Date(Math.min(Date.now(), created.getTime() + days * 86_400_000)).toISOString();
      if (status !== 'recebido') history.push({ status: 'em_analise', at: later(1) });
      if (status === 'resolvido') history.push({ status: 'resolvido', at: later(3) });
      const last = history[history.length - 1].at;
      out.push({
        id: `demo-${m.id}-${i}`,
        protocol: generateProtocol((k) => Uint8Array.from({ length: k }, () => Math.floor(rnd() * 256))),
        category: cat,
        status,
        lat: pt.lat,
        lng: pt.lng,
        municipalityId: m.id,
        neighborhood: n.name,
        street: nearestStreet(pt, STREETS, 400)?.name ?? null,
        description: '',
        photoFarUrl: null,
        photoNearUrl: null,
        resolvedPhotoUrl: null,
        photoStatus: null,
        photoRefusalReason: null,
        photoReports: 0,
        createdAt: created.toISOString(),
        updatedAt: last,
        resolvedAt: status === 'resolvido' ? last : null,
        confirmations,
        lastConfirmationAt: confirmations ? new Date(Date.now() - rnd() * daysAgo * 86_400_000).toISOString() : null,
        validationsOk: status === 'resolvido' ? Math.floor(rnd() * 4) : 0,
        validationsReopen: status === 'resolvido' ? Math.floor(rnd() * 3) : 0,
        history,
      });
    }
  }
  return out;
}

const SEED_VERSION = 'piripiri-6';

async function ensureSeeded() {
  if ((await idb.get<string | boolean>('meta', 'seeded')) === SEED_VERSION) return;
  // Troca de municipio/dados: descarta relatos de demonstracao antigos
  for (const r of await idb.getAll<Report>('demo-reports')) await idb.delete('demo-reports', r.id);
  for (const r of seedReports()) await idb.put('demo-reports', r);
  await idb.put('meta', SEED_VERSION, 'seeded');
}

async function all(): Promise<Report[]> {
  await ensureSeeded();
  return idb.getAll<Report>('demo-reports');
}

async function mutate(id: string, fn: (r: Report) => void) {
  const r = await idb.get<Report>('demo-reports', id);
  if (!r) throw new AppError('Relato não encontrado');
  fn(r);
  r.updatedAt = nowIso();
  await idb.put('demo-reports', r);
}

/** Relatos de exemplo da demonstracao: quem instala pode apagar e trazer de volta. */
export const demoExamples = {
  /** Apaga so os exemplos; os relatos feitos no aparelho ficam. */
  async clear(): Promise<void> {
    for (const r of await all()) if (r.id.startsWith('demo-')) await idb.delete('demo-reports', r.id);
  },
  async restore(): Promise<void> {
    for (const r of seedReports()) await idb.put('demo-reports', r);
  },
};

function currentSession(): ManagerSession | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  return raw ? (JSON.parse(raw) as ManagerSession) : null;
}

export const demoApi: Api = {
  mode: 'demo',
  listReports: all,
  async getByProtocol(protocol) {
    return (await all()).find((r) => r.protocol === protocol) ?? null;
  },
  async findNearby(lat, lng, category: CategoryId) {
    return findNearbyDuplicates({ lat, lng }, category, await all());
  },
  async createReport(d: ReportDraft) {
    await ensureSeeded();
    const report: Report = {
      id: crypto.randomUUID(),
      protocol: d.protocol,
      category: d.category,
      status: 'recebido',
      lat: d.lat,
      lng: d.lng,
      municipalityId: d.municipalityId,
      neighborhood: d.neighborhood,
      street: d.street,
      description: d.description,
      photoFarUrl: d.photoFar ? await blobToDataUrl(d.photoFar) : null,
      photoNearUrl: d.photoNear ? await blobToDataUrl(d.photoNear) : null,
      resolvedPhotoUrl: null,
      photoStatus: d.photoFar || d.photoNear ? 'pendente' : null,
      photoRefusalReason: null,
      photoReports: 0,
      createdAt: d.createdAt,
      updatedAt: nowIso(),
      resolvedAt: null,
      confirmations: 0,
      lastConfirmationAt: null,
      validationsOk: 0,
      validationsReopen: 0,
      history: [{ status: 'recebido', at: nowIso() }],
    };
    await idb.put('demo-reports', report);
    return report;
  },
  confirmReport: (id) =>
    mutate(id, (r) => {
      r.confirmations += 1;
      r.lastConfirmationAt = nowIso();
    }),
  validateResolution: (id, ok) =>
    mutate(id, (r) => {
      if (r.status !== 'resolvido') throw new AppError('Relato ainda não foi resolvido');
      if (ok) r.validationsOk += 1;
      else r.validationsReopen += 1;
    }),
  reportPhoto: (id) =>
    mutate(id, (r) => {
      r.photoReports += 1;
    }),
  async reviewPhoto(id, decision, reason) {
    if (!currentSession()) throw new AppError('Apenas gestores autenticados podem analisar fotos');
    await mutate(id, (r) => {
      r.photoStatus = decision;
      r.photoReports = 0;
      r.photoRefusalReason = decision === 'recusada' ? (reason ?? null) : null;
      // Recusada: a imagem e apagada de vez (LGPD)
      if (decision === 'recusada') r.photoFarUrl = r.photoNearUrl = null;
    });
  },
  async clearDescription(id) {
    if (!currentSession()) throw new AppError('Apenas gestores autenticados podem apagar textos');
    await mutate(id, (r) => {
      r.description = '';
    });
  },
  async getManagerSession() {
    return currentSession();
  },
  onAuthChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  async signIn(email) {
    // Modo demonstracao: sem senha real. Em producao, use Supabase Auth.
    const s = { email: email || 'gestor@demo' };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    listeners.forEach((l) => l(s));
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
    listeners.forEach((l) => l(null));
  },
  async updateStatus(id, status, resolvedPhoto, note) {
    if (!currentSession()) throw new AppError('Apenas gestores autenticados podem alterar o status');
    if (status === 'resolvido' && !resolvedPhoto) throw new AppError('Foto do local corrigido é obrigatória');
    const photo = resolvedPhoto ? await blobToDataUrl(resolvedPhoto) : null;
    await mutate(id, (r) => {
      r.status = status;
      r.history.push({ status, at: nowIso(), note });
      if (status === 'resolvido') {
        r.resolvedPhotoUrl = photo;
        r.resolvedAt = nowIso();
        r.validationsOk = 0;
        r.validationsReopen = 0;
      } else {
        r.resolvedAt = null;
      }
    });
  },
};
