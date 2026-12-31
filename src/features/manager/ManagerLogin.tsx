import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui';
import { api } from '../../lib/api';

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
      setError(err instanceof Error ? err.message : 'Não foi possível entrar');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <img src="/favicon.svg" alt="" className="mx-auto size-14" />
        <h1 className="mt-3 text-2xl font-bold">Painel do gestor</h1>
        <p className="text-muted">Acesso restrito à equipe da prefeitura.</p>
      </div>

      {demo ? (
        <div className="space-y-3 rounded-3xl bg-primary-container p-5 text-primary-dark">
          <p className="font-medium">Modo demonstração: os dados ficam só neste aparelho e não há senha.</p>
          <Button className="w-full" disabled={busy} onClick={() => void api.signIn('gestor@demo', '')}>
            Entrar no modo demonstração
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block font-medium">E-mail institucional</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 w-full rounded-2xl border border-outline/50 px-4 text-base"
            />
          </div>
          <div>
            <label htmlFor="senha" className="mb-1 block font-medium">Senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-12 w-full rounded-2xl border border-outline/50 px-4 text-base"
            />
          </div>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      )}

      <Link to="/" className="text-center font-medium text-primary">← Voltar ao mapa público</Link>
    </div>
  );
}
