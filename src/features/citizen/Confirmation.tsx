import { useState } from 'react';
import { Link } from 'react-router-dom';
import { whatsappShareUrl } from '../../lib/protocol';

/** Confirmacao (RF08): protocolo anonimo, copia rapida e compartilhamento no WhatsApp. */
export function Confirmation({ protocol, queued }: { protocol: string; queued: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(protocol);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 p-6 text-center">
      <div className="text-6xl" aria-hidden="true">{queued ? '📶' : '✅'}</div>
      <h1 className="text-2xl font-bold">{queued ? 'Relato guardado no aparelho' : 'Relato enviado!'}</h1>
      <p className="text-muted">
        {queued
          ? 'Você está sem internet. Vamos enviar sozinho assim que a conexão voltar — não precisa fazer nada.'
          : 'Obrigado por cuidar da sua cidade. Guarde o número abaixo para acompanhar.'}
      </p>

      <div className="rounded-3xl bg-primary-container p-5">
        <p className="text-sm font-medium text-primary-dark">Seu protocolo</p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-primary-dark" aria-live="polite">
          {protocol}
        </p>
        <p className="mt-2 text-sm text-primary-dark">Anônimo: não guardamos seu nome, telefone ou CPF.</p>
      </div>

      <div className="grid gap-3">
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-12 rounded-full bg-primary-container px-6 font-semibold text-primary-dark"
        >
          {copied ? '✓ Copiado!' : '📋 Copiar protocolo'}
        </button>
        <a
          href={whatsappShareUrl(protocol, window.location.origin)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1a7f37] px-6 font-semibold text-white"
        >
          <span aria-hidden="true">💬</span> Enviar no WhatsApp
        </a>
        {!queued && (
          <Link to={`/protocolo/${protocol}`} className="flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-semibold text-on-primary">
            Acompanhar relato
          </Link>
        )}
        <Link to="/" className="flex min-h-12 items-center justify-center rounded-full px-6 font-semibold text-primary">
          Voltar ao mapa
        </Link>
      </div>
    </div>
  );
}
