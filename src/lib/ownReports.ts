/**
 * Relatos feitos neste aparelho. Guardamos so o protocolo (nada pessoal). Serve para a tela
 * "Meus relatos" e para a propria pessoa nao contar "Tambem vi isso" no relato que ela fez.
 */
const PREFIX = 'sinaliza:meu:';

export function markOwnReport(protocol: string): void {
  try {
    localStorage.setItem(PREFIX + protocol, '1');
  } catch {
    // Armazenamento bloqueado (modo privado): o servidor continua aceitando o apoio
  }
}

export function removeOwnReport(protocol: string): void {
  try {
    localStorage.removeItem(PREFIX + protocol);
  } catch {
    // Sem armazenamento nao ha o que remover
  }
}

export function listOwnReports(): string[] {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .map((k) => k.slice(PREFIX.length));
  } catch {
    return [];
  }
}

export function isOwnReport(protocol: string): boolean {
  try {
    return localStorage.getItem(PREFIX + protocol) === '1';
  } catch {
    return false;
  }
}
