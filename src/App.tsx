import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingIndicator } from './components/m3/Progress';
import { SnackbarHost } from './components/m3/Snackbar';
import Help from './features/citizen/Help';
import Privacy from './features/citizen/Privacy';
import PublicMap from './features/citizen/PublicMap';
import ReportWizard from './features/citizen/ReportWizard';
import Tracking from './features/citizen/Tracking';
import { startAutoSync } from './lib/outbox';
import { showSnackbar } from './lib/snackbar';
import { useScrollTopOnNavigate } from './lib/useScrollTopOnNavigate';

// RNF03: painel do gestor e mapa de calor fora do bundle inicial do cidadao
const ManagerApp = lazy(() => import('./features/manager/ManagerApp'));

export default function App() {
  useScrollTopOnNavigate();
  // RF06: reenvia relatos guardados offline assim que a conexao volta
  useEffect(
    () => startAutoSync((n) => showSnackbar(n === 1 ? 'A internet voltou: 1 relato guardado foi enviado.' : `A internet voltou: ${n} relatos guardados foram enviados.`)),
    [],
  );

  return (
    <>
      <Routes>
        <Route path="/" element={<PublicMap />} />
        <Route path="/reportar" element={<ReportWizard />} />
        <Route path="/protocolo/:code" element={<Tracking />} />
        <Route path="/privacidade" element={<Privacy />} />
        <Route path="/ajuda" element={<Help />} />
        <Route
          path="/gestor"
          element={
            <Suspense fallback={<LoadingIndicator label="Carregando painel…" />}>
              <ManagerApp />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SnackbarHost />
    </>
  );
}
