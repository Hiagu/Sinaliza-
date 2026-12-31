import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportDraft } from '../types';
import { OfflineError, type Api } from './api/types';
import { flushOutbox, outbox, submitReport } from './outbox';

vi.mock('./api', async () => {
  const types = await vi.importActual<typeof import('./api/types')>('./api/types');
  return { ...types, api: {} };
});

function draft(protocol: string): ReportDraft {
  return {
    protocol, category: 'buraco', lat: -4.2769, lng: -41.7782, municipalityId: 'piripiri',
    neighborhood: 'Centro', street: null, description: '', photoFar: null, photoNear: null, createdAt: new Date().toISOString(),
  };
}

function fakeApi(create: Api['createReport']): Api {
  return { createReport: create } as unknown as Api;
}

describe('fila offline', () => {
  beforeEach(async () => {
    for (const d of await outbox.list()) await outbox.remove(d.protocol);
  });

  it('enfileira quando o envio falha por rede e reenvia depois', async () => {
    const offline = fakeApi(async () => { throw new OfflineError(); });
    const res = await submitReport(draft('SNZ-AAAA-2222'), offline);
    expect(res.status).toBe('queued');
    expect((await outbox.list()).length).toBe(1);

    const create = vi.fn(async () => ({}) as never);
    const sent = await flushOutbox(fakeApi(create));
    expect(sent).toBe(1);
    expect(create).toHaveBeenCalledOnce();
    expect(await outbox.list()).toEqual([]);
  });

  it('nao engole erros de validacao', async () => {
    const bad = fakeApi(async () => { throw new Error('Localização fora dos municípios atendidos'); });
    await expect(submitReport(draft('SNZ-AAAA-3333'), bad)).rejects.toThrow(/fora/);
    expect(await outbox.list()).toEqual([]);
  });

  it('mantem na fila se continuar offline', async () => {
    await outbox.add(draft('SNZ-AAAA-4444'));
    const sent = await flushOutbox(fakeApi(async () => { throw new TypeError('Failed to fetch'); }));
    expect(sent).toBe(0);
    expect((await outbox.list()).length).toBe(1);
  });
});

