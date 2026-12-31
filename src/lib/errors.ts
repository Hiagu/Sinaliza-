/**
 * Erros que o proprio app escreve para a pessoa ler (em portugues simples).
 * Qualquer outro erro (rede, banco, navegador) vem em linguagem tecnica, as vezes em ingles,
 * e nunca e mostrado como veio (Nielsen #9).
 */
export class AppError extends Error {
  override name = 'AppError';
}

export const OFFLINE_MESSAGE = 'Sem internet. Tente de novo quando a conexão voltar.';

/** Texto para mostrar na tela: a mensagem do app, aviso de sem internet ou o texto padrao da acao. */
export function friendlyError(e: unknown, fallback: string, online: boolean = typeof navigator === 'undefined' || navigator.onLine): string {
  if (e instanceof AppError) return e.message;
  // fetch sem conexao falha com TypeError ("Failed to fetch", "Load failed"...)
  if (!online || e instanceof TypeError || (e instanceof Error && e.name === 'OfflineError')) return OFFLINE_MESSAGE;
  return fallback;
}
