import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Report, ReportDraft, Status, StatusEvent } from '../../types';
import { isNetworkFailure, OfflineError, type Api, type ManagerSession } from './types';
import { AppError } from '../errors';

const BUCKET = 'photos';

interface ReportRow {
  id: string;
  protocol: string;
  category: Report['category'];
  status: Status;
  lat: number;
  lng: number;
  municipality_id: string;
  neighborhood: string | null;
  street: string | null;
  description: string;
  photo_far_path: string | null;
  photo_near_path: string | null;
  resolved_photo_path: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  confirmations: number;
  last_confirmation_at: string | null;
  validations_ok: number;
  validations_reopen: number;
  status_events?: { status: Status; created_at: string; note: string | null }[];
}

const LIST_COLUMNS =
  'id,protocol,category,status,lat,lng,municipality_id,neighborhood,street,description,photo_far_path,photo_near_path,resolved_photo_path,created_at,updated_at,resolved_at,confirmations,last_confirmation_at,validations_ok,validations_reopen';

/** URL publica montada no cliente a partir do caminho validado no banco (nunca URL livre). */
type PathToUrl = (path: string | null) => string | null;

function toReport(row: ReportRow, toUrl: PathToUrl): Report {
  const history: StatusEvent[] = (row.status_events ?? [])
    .map((e) => ({ status: e.status, at: e.created_at, note: e.note ?? undefined }))
    .sort((a, b) => a.at.localeCompare(b.at));
  return {
    id: row.id,
    protocol: row.protocol,
    category: row.category,
    status: row.status,
    lat: row.lat,
    lng: row.lng,
    municipalityId: row.municipality_id,
    neighborhood: row.neighborhood,
    street: row.street,
    description: row.description,
    photoFarUrl: toUrl(row.photo_far_path),
    photoNearUrl: toUrl(row.photo_near_path),
    resolvedPhotoUrl: toUrl(row.resolved_photo_path),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
    confirmations: row.confirmations,
    lastConfirmationAt: row.last_confirmation_at,
    validationsOk: row.validations_ok,
    validationsReopen: row.validations_reopen,
    history,
  };
}

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (isNetworkFailure(res.error)) throw new OfflineError();
    // P0001 = "raise exception" das nossas funcoes no banco: mensagem escrita para a pessoa, em portugues
    if (res.error.code === 'P0001') throw new AppError(res.error.message);
    throw new Error(res.error.message);
  }
  return res.data;
}

function extFor(blob: Blob) {
  return blob.type === 'image/webp' ? 'webp' : 'jpg';
}

export function createSupabaseApi(url: string, anonKey: string): Api {
  const sb: SupabaseClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });

  const toUrl: PathToUrl = (path) => (path ? sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null);
  const map = (row: ReportRow) => toReport(row, toUrl);

  /** Envia a foto e retorna o caminho. Reenvio da fila offline: arquivo ja existente conta como sucesso. */
  async function upload(path: string, blob: Blob): Promise<string> {
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, upsert: false });
    if (error && !/already exists|duplicate/i.test(error.message)) check({ data: null, error });
    return path;
  }

  return {
    mode: 'supabase',
    async listReports() {
      const rows = check(
        await sb.from('reports').select(LIST_COLUMNS).order('created_at', { ascending: false }).limit(2000),
      ) as ReportRow[];
      return rows.map(map);
    },
    async getByProtocol(protocol) {
      const row = check(
        await sb
          .from('reports')
          .select(`${LIST_COLUMNS},status_events(status,created_at,note)`)
          .eq('protocol', protocol)
          .maybeSingle(),
      ) as ReportRow | null;
      return row ? map(row) : null;
    },
    async findNearby(lat, lng, category) {
      const rows = check(
        await sb.rpc('nearby_open_reports', { p_lat: lat, p_lng: lng, p_category: category, p_radius_m: 30 }),
      ) as ReportRow[];
      return rows.map(map);
    },
    async createReport(d: ReportDraft) {
      try {
        const base = `reports/${d.protocol}`;
        const photoFar = d.photoFar ? await upload(`${base}/longe.${extFor(d.photoFar)}`, d.photoFar) : null;
        const photoNear = d.photoNear ? await upload(`${base}/perto.${extFor(d.photoNear)}`, d.photoNear) : null;
        const row = check(
          await sb
            .from('reports')
            .insert({
              protocol: d.protocol,
              category: d.category,
              lat: d.lat,
              lng: d.lng,
              municipality_id: d.municipalityId,
              neighborhood: d.neighborhood,
              street: d.street,
              description: d.description,
              photo_far_path: photoFar,
              photo_near_path: photoNear,
              created_at: d.createdAt,
            })
            .select(LIST_COLUMNS)
            .single(),
        ) as ReportRow;
        return map(row);
      } catch (err) {
        if (isNetworkFailure(err)) throw new OfflineError();
        throw err;
      }
    },
    async confirmReport(id) {
      check(await sb.from('report_confirmations').insert({ report_id: id }));
    },
    async validateResolution(id, ok) {
      check(await sb.from('report_validations').insert({ report_id: id, ok }));
    },
    async getManagerSession() {
      const { data } = await sb.auth.getSession();
      const email = data.session?.user.email;
      return email ? { email } : null;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, session) => {
        const email = session?.user.email;
        cb(email ? ({ email } satisfies ManagerSession) : null);
      });
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new AppError('E-mail ou senha inválidos');
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async updateStatus(id, status, resolvedPhoto, note) {
      let resolvedPhotoPath: string | null = null;
      if (status === 'resolvido') {
        if (!resolvedPhoto) throw new AppError('Foto do local corrigido é obrigatória');
        resolvedPhotoPath = await upload(`resolutions/${id}/${Date.now()}.${extFor(resolvedPhoto)}`, resolvedPhoto);
      }
      // A RLS rejeita a atualizacao se o usuario nao estiver na tabela `managers`.
      check(
        await sb
          .from('reports')
          .update({ status, resolved_photo_path: resolvedPhotoPath, status_note: note ?? null })
          .eq('id', id)
          .select('id')
          .single(),
      );
    },
  };
}
