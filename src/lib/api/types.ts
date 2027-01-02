import type { CategoryId, Report, ReportDraft, Status } from '../../types';

export interface ManagerSession {
  email: string;
}

export interface Api {
  mode: 'supabase' | 'demo';
  listReports(): Promise<Report[]>;
  getByProtocol(protocol: string): Promise<Report | null>;
  findNearby(lat: number, lng: number, category: CategoryId): Promise<Report[]>;
  createReport(draft: ReportDraft): Promise<Report>;
  /** "Tambem vi isso" (RF07) */
  confirmReport(id: string): Promise<void>;
  /** Validacao comunitaria de fechamento (RF10) */
  validateResolution(id: string, ok: boolean): Promise<void>;

  /** Denuncia de foto impropria: manda a foto de volta para a analise */
  reportPhoto(id: string): Promise<void>;

  // Gestor (RF11–RF13) — a permissao real e garantida por RLS no servidor
  getManagerSession(): Promise<ManagerSession | null>;
  onAuthChange(cb: (s: ManagerSession | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  updateStatus(id: string, status: Status, resolvedPhoto?: Blob | null, note?: string): Promise<void>;
  /** Libera ou recusa as fotos do morador. Recusar apaga os arquivos. */
  reviewPhoto(id: string, decision: 'liberada' | 'recusada', reason?: string): Promise<void>;
  /** Apaga o texto improprio escrito no relato */
  clearDescription(id: string): Promise<void>;
}

/** Falha de rede: o relato deve ir para a fila offline em vez de ser descartado. */
export class OfflineError extends Error {
  constructor(message = 'Sem conexão') {
    super(message);
    this.name = 'OfflineError';
  }
}

export function isNetworkFailure(err: unknown): boolean {
  if (err instanceof OfflineError) return true;
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /failed to fetch|networkerror|load failed|network request failed/i.test(msg);
}
