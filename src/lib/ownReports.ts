/**
 * Relatos feitos neste aparelho. Guardamos so o protocolo (nada pessoal), para a
 * propria pessoa nao contar "Tambem vi isso" no relato que ela mesma fez.
 */
const key = (protocol: string) => `sinaliza:meu:${protocol}`;

export function markOwnReport(protocol: string): void {
  try {
    localStorage.setItem(key(protocol), '1');
  } catch {
    // Armazenamento bloqueado (modo privado): o servidor continua aceitando o apoio
  }
}

export function isOwnReport(protocol: string): boolean {
  try {
    return localStorage.getItem(key(protocol)) === '1';
  } catch {
    return false;
  }
}
