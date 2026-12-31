/** Texto para comparacao: minusculo e sem acentos ("São João" -> "sao joao"). */
export function foldText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Busca simples: todas as palavras digitadas aparecem no texto, sem ligar para acentos. */
export function matchesQuery(text: string, query: string): boolean {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  const t = foldText(text);
  return words.every((w) => t.includes(w));
}
