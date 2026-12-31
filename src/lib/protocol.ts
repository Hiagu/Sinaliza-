// Sem 0/O, 1/I/L para evitar confusao ao ditar o codigo por telefone/WhatsApp
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Gera protocolo anonimo (RF08), ex.: SNZ-7K3M-Q9PA. Sem nenhum dado pessoal. */
export function generateProtocol(rand: (n: number) => Uint8Array = defaultRandom): string {
  const bytes = rand(8);
  let code = '';
  for (let i = 0; i < 8; i++) code += ALPHABET[bytes[i] % ALPHABET.length];
  return `SNZ-${code.slice(0, 4)}-${code.slice(4)}`;
}

function defaultRandom(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

const PROTOCOL_RE = /^SNZ-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;

/** Normaliza o que o cidadao digitou (minusculas, espacos, sem hifens). */
export function normalizeProtocol(input: string): string | null {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = clean.startsWith('SNZ') ? clean.slice(3) : clean;
  if (body.length !== 8) return null;
  const formatted = `SNZ-${body.slice(0, 4)}-${body.slice(4)}`;
  return PROTOCOL_RE.test(formatted) ? formatted : null;
}

export function whatsappShareUrl(protocol: string, origin: string): string {
  const text = `Acompanhe meu relato no Sinaliza. Protocolo ${protocol}: ${origin}/protocolo/${protocol}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
