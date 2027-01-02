/** Troca dados pessoais digitados na descricao por [oculto], antes de enviar. Nomes nao sao detectados. */
const PATTERNS = [
  /[\w.+-]+@[\w-]+(\.[\w-]+)+/g, // e-mail
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, // CPF
  /(\+?55[\s.-]?)?(\(\d{2}\)|\b\d{2})?[\s.-]?\b9?\d{4}[\s.-]?\d{4}\b/g, // telefone
];

export function redactPersonalData(text: string): string {
  return PATTERNS.reduce((t, p) => t.replace(p, (m) => `${/^\s/.test(m) ? ' ' : ''}[oculto]`), text);
}
