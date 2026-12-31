import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Button, buttonClasses } from '../../components/m3/Button';
import { TextField } from '../../components/m3/TextField';
import { api } from '../../lib/api';
import { friendlyError } from '../../lib/errors';

/** Login do gestor. A autorizacao real e feita pela RLS (tabela `managers`). */
export function ManagerLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const demo = api.mode === 'demo';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.signIn(email.trim(), password);
    } catch (err) {
      setError(friendlyError(err, 'Não foi possível entrar. Tente de novo.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 bg-surface p-6">
      <div className="space-y-3 text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-corner-xl bg-primary-container text-on-primary-container">
          <Icon name="shield" size={40} />
        </span>
        <h1 className="type-headline-medium-emphasized">Painel do gestor</h1>
        <p className="type-body-large text-on-surface-variant">Acesso restrito à equipe da prefeitura.</p>
      </div>

      {demo ? (
        <div className="space-y-4 rounded-corner-xl bg-secondary-container p-5 text-on-secondary-container">
          <p className="flex gap-3 type-body-large">
            <Icon name="info" />
            Modo demonstração: os dados ficam só neste aparelho e não há senha.
          </p>
          <Button size="m" fullWidth icon="lock" className="max-[359px]:px-3" disabled={busy} onClick={() => void api.signIn('gestor@demo', '')}>
            Entrar na demonstração
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <TextField
            label="E-mail institucional"
            type="email"
            autoComplete="username"
            required
            leadingIcon="person"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Senha"
            type="password"
            autoComplete="current-password"
            required
            leadingIcon="lock"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          <Button type="submit" size="m" fullWidth disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      )}

      <Link to="/" className={buttonClasses({ variant: 'text', size: 'm' })}>
        <Icon name="arrow_back" />
        Voltar ao mapa público
      </Link>
    </div>
  );
}
