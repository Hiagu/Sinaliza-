import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Button, buttonClasses } from '../../components/m3/Button';
import { whatsappShareUrl } from '../../lib/protocol';
import { showSnackbar } from '../../lib/snackbar';

/** Confirmacao (RF08): protocolo anonimo, copia rapida e compartilhamento no WhatsApp. */
export function Confirmation({ protocol, queued }: { protocol: string; queued: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(protocol);
      setCopied(true);
      showSnackbar('Protocolo copiado');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showSnackbar('Não foi possível copiar. Anote o protocolo.');
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 bg-surface p-6">
      <span
        className={`grid size-24 place-items-center self-center rounded-corner-xxl ${queued ? 'bg-tertiary-container text-on-tertiary-container' : 'bg-primary text-on-primary'}`}
        aria-hidden="true"
      >
        <Icon name={queued ? 'cloud_upload' : 'task_alt'} size={48} />
      </span>
      <div className="space-y-2 text-center">
        <h1 className="type-headline-medium-emphasized">{queued ? 'Relato guardado no aparelho' : 'Relato enviado'}</h1>
        <p className="type-body-large text-on-surface-variant">
          {queued
            ? 'Você está sem internet. Vamos enviar sozinho assim que a conexão voltar, não precisa fazer nada.'
            : 'Obrigado por cuidar da sua cidade. Guarde o número abaixo para acompanhar.'}
        </p>
      </div>

      <div className="rounded-corner-xl bg-primary-container p-6 text-center text-on-primary-container">
        <p className="type-title-medium">Seu protocolo</p>
        <p className="mt-1 font-mono type-headline-medium-emphasized tracking-wider">{protocol}</p>
        <p className="mt-3 flex items-center justify-center gap-2 type-body-large">
          <Icon name="lock" size={20} />
          Anônimo: não guardamos nome, telefone ou CPF.
        </p>
        <Link to="/privacidade" className="mt-1 inline-flex min-h-12 items-center type-title-medium underline underline-offset-2">
          Como tratamos seus dados
        </Link>
      </div>

      <div className="grid gap-3">
        <Button variant="tonal" size="m" icon={copied ? 'check' : 'content_copy'} onClick={() => void copy()}>
          {copied ? 'Copiado' : 'Copiar protocolo'}
        </Button>
        <a
          href={whatsappShareUrl(protocol, window.location.origin)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({ variant: 'outlined', size: 'm' })}
        >
          <Icon name="share" />
          Enviar no WhatsApp
        </a>
        {!queued && (
          <Link to={`/protocolo/${protocol}`} className={buttonClasses({ variant: 'filled', size: 'm' })}>
            <Icon name="manage_search" />
            Acompanhar relato
          </Link>
        )}
        <Link to="/" className={buttonClasses({ variant: 'text', size: 'm' })}>
          <Icon name="arrow_back" />
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
