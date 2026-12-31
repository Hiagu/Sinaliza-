import type { ReportDraft } from '../types';
import { api, isNetworkFailure, type Api } from './api';
import { idb } from './idb';

/** Fila offline-first (RF06 / RNF06) persistida no IndexedDB. */
type Listener = (pending: number) => void;
const listeners = new Set<Listener>();
let flushing: Promise<number> | null = null;

async function notify() {
  const n = (await idb.getAll<ReportDraft>('outbox')).length;
  listeners.forEach((l) => l(n));
}

export function subscribeOutbox(l: Listener): () => void {
  listeners.add(l);
  void notify();
  return () => listeners.delete(l);
}

export const outbox = {
  list: () => idb.getAll<ReportDraft>('outbox'),
  get: (protocol: string) => idb.get<ReportDraft>('outbox', protocol),
  async add(d: ReportDraft) {
    await idb.put('outbox', d);
    await notify();
  },
  async remove(protocol: string) {
    await idb.delete('outbox', protocol);
    await notify();
  },
};

/** Envia tudo o que estiver na fila. Retorna quantos foram enviados. */
export function flushOutbox(client: Api = api): Promise<number> {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = 0;
    for (const draft of await outbox.list()) {
      try {
        await client.createReport(draft);
        await outbox.remove(draft.protocol);
        sent++;
      } catch (err) {
        if (isNetworkFailure(err)) break; // continua offline: tenta de novo no proximo evento `online`
        // Erro de validacao (ex.: protocolo duplicado ja enviado) — evita loop infinito
        if (/duplicate|unique/i.test(String((err as Error).message))) await outbox.remove(draft.protocol);
        else console.warn('Falha ao sincronizar relato', draft.protocol, err);
      }
    }
    return sent;
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export type SubmitResult = { status: 'sent' } | { status: 'queued' };

/** Tenta enviar; se nao houver rede, salva na fila sem perder nada. */
export async function submitReport(draft: ReportDraft, client: Api = api): Promise<SubmitResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    await outbox.add(draft);
    return { status: 'queued' };
  }
  try {
    await client.createReport(draft);
    return { status: 'sent' };
  } catch (err) {
    if (!isNetworkFailure(err)) throw err;
    await outbox.add(draft);
    return { status: 'queued' };
  }
}

/** Reenvio automatico quando a rede volta. */
export function startAutoSync(onSent?: (n: number) => void): () => void {
  const handler = () => {
    void flushOutbox().then((n) => n && onSent?.(n));
  };
  window.addEventListener('online', handler);
  if (navigator.onLine) handler();
  return () => window.removeEventListener('online', handler);
}
