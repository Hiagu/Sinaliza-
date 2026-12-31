import { useEffect, useState } from 'react';
import { LoadingIndicator } from '../../components/m3/Progress';
import { api, type ManagerSession } from '../../lib/api';
import { ManagerDashboard } from './ManagerDashboard';
import { ManagerLogin } from './ManagerLogin';

/** Entrada do painel do gestor, carregada sob demanda (RNF03). */
export default function ManagerApp() {
  const [session, setSession] = useState<ManagerSession | null | undefined>(undefined);

  useEffect(() => {
    void api.getManagerSession().then(setSession);
    return api.onAuthChange(setSession);
  }, []);

  if (session === undefined) return <LoadingIndicator label="Verificando acesso…" />;
  return session ? <ManagerDashboard session={session} /> : <ManagerLogin />;
}
