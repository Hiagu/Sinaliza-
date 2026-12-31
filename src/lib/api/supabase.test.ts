import { describe, expect, it, vi } from 'vitest';
import type { ReportDraft } from '../../types';

const inserted: Record<string, unknown>[] = [];
let uploadError: { message: string } | null = null;

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        upload: async () => ({ data: null, error: uploadError }),
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://proj.supabase.co/storage/v1/object/public/photos/${path}` } }),
      }),
    },
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        inserted.push(row);
        return {
          select: () => ({
            single: async () => ({
              data: { ...row, id: 'id-1', status: 'recebido', resolved_photo_path: null, updated_at: '', resolved_at: null, confirmations: 0, last_confirmation_at: null, validations_ok: 0, validations_reopen: 0 },
              error: null,
            }),
          }),
        };
      },
    }),
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
  }),
}));

const { createSupabaseApi } = await import('./supabase');

const draft = (photo: Blob | null): ReportDraft => ({
  protocol: 'SNZ-AB23-CD45', category: 'buraco', lat: -4.2769, lng: -41.7782, municipalityId: 'piripiri',
  neighborhood: 'Centro', street: null, description: '', photoFar: photo, photoNear: null, createdAt: new Date().toISOString(),
});

describe('cliente supabase', () => {
  const api = createSupabaseApi('https://proj.supabase.co', 'anon');
  const photo = new Blob(['x'], { type: 'image/webp' });

  it('envia apenas o caminho da foto e monta a URL publica no cliente', async () => {
    const r = await api.createReport(draft(photo));
    expect(inserted.at(-1)).toMatchObject({ photo_far_path: 'reports/SNZ-AB23-CD45/longe.webp', photo_near_path: null });
    expect(Object.keys(inserted.at(-1)!).some((k) => k.endsWith('_url'))).toBe(false);
    expect(r.photoFarUrl).toBe('https://proj.supabase.co/storage/v1/object/public/photos/reports/SNZ-AB23-CD45/longe.webp');
  });

  it('reenvio offline: foto que ja existe no storage nao trava a fila', async () => {
    uploadError = { message: 'The resource already exists' };
    await expect(api.createReport(draft(photo))).resolves.toMatchObject({ protocol: 'SNZ-AB23-CD45' });
  });

  it('outros erros de upload continuam sendo erro', async () => {
    uploadError = { message: 'new row violates row-level security policy' };
    await expect(api.createReport(draft(photo))).rejects.toThrow(/row-level security/);
  });
});
