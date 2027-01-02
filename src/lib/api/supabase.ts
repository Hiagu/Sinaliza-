import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Report, ReportDraft, Status, StatusEvent } from '../../types';
import { isNetworkFailure, OfflineError, type Api, type ManagerSession } from './types';
import { AppError } from '../errors';

const BUCKET = 'photos';
/** Area privada: fotos do morador ficam aqui ate o gestor liberar */
const PENDING = 'photos-pending';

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
  photo_status: Report['photoStatus'];
  photo_refusal_reason: string | null;
  photo_reports: number;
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
  'id,protocol,category,status,lat,lng,municipality_id,neighborhood,street,description,photo_far_path,photo_near_path,resolved_photo_path,photo_status,photo_refusal_reason,photo_reports,created_at,updated_at,resolved_at,confirmations,last_confirmation_at,validations_ok,validations_reopen';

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
    photoStatus: row.photo_status,
    photoRefusalReason: row.photo_refusal_reason,
    photoReports: row.photo_reports,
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
  async function upload(path: string, blob: Blob, bucket = BUCKET): Promise<string> {
    const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
    if (error && !/already exists|duplicate/i.test(error.message)) check({ data: null, error });
    return path;
  }

  /** Troca o endereco das fotos em analise por links temporarios (so o gestor consegue gera-los). */
  async function signPending(rows: ReportRow[], reports: Report[]) {
    const { data } = await sb.auth.getSession();
    const paths = rows.filter((r) => r.photo_status === 'pendente').flatMap((r) => [r.photo_far_path, r.photo_near_path]).filter((p) => p !== null);
    if (!data.session || !paths.length) return reports;
    const signed = check(await sb.storage.from(PENDING).createSignedUrls(paths, 3600));
    const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
    return reports.map((r, i) =>
      r.photoStatus === 'pendente'
        ? { ...r, photoFarUrl: urls.get(rows[i].photo_far_path) ?? null, photoNearUrl: urls.get(rows[i].photo_near_path) ?? null }
        : r,
    );
  }

  return {
    mode: 'supabase',
    async listReports() {
      const rows = check(
        await sb.from('reports').select(LIST_COLUMNS).order('created_at', { ascending: false }).limit(2000),
      ) as ReportRow[];
      return signPending(rows, rows.map(map));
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
        const photoFar = d.photoFar ? await upload(`${base}/longe.${extFor(d.photoFar)}`, d.photoFar, PENDING) : null;
        const photoNear = d.photoNear ? await upload(`${base}/perto.${extFor(d.photoNear)}`, d.photoNear, PENDING) : null;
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
    async reportPhoto(id) {
      check(await sb.from('photo_flags').insert({ report_id: id }));
    },
    async reviewPhoto(id, decision, reason) {
      const row = check(await sb.from('reports').select('photo_status,photo_far_path,photo_near_path').eq('id', id).single()) as Pick<
        ReportRow,
        'photo_status' | 'photo_far_path' | 'photo_near_path'
      >;
      const paths = [row.photo_far_path, row.photo_near_path].filter((p) => p !== null);
      const from = row.photo_status === 'pendente' ? PENDING : BUCKET;
      if (decision === 'recusada') {
        // Apaga das duas areas: uma liberacao interrompida pode ter deixado parte ja publica
        if (paths.length) for (const bucket of [PENDING, BUCKET]) check(await sb.storage.from(bucket).remove(paths));
      } else if (from === PENDING) {
        for (const path of paths) {
          const { error } = await sb.storage.from(PENDING).move(path, path, { destinationBucket: BUCKET });
          // Nova tentativa depois de uma falha no meio: o arquivo ja pode ter sido movido
          if (error && !/not.?found|already exists|duplicate/i.test(error.message)) check({ data: null, error });
        }
      }
      check(
        await sb
          .from('reports')
          .update({
            photo_status: decision,
            photo_reports: 0,
            photo_refusal_reason: decision === 'recusada' ? (reason ?? null) : null,
            ...(decision === 'recusada' ? { photo_far_path: null, photo_near_path: null } : {}),
          })
          .eq('id', id)
          .select('id')
          .single(),
      );
    },
    async clearDescription(id) {
      check(await sb.from('reports').update({ description: '' }).eq('id', id).select('id').single());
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
