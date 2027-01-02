import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingIndicator } from './components/m3/Progress';
import { SnackbarHost } from './components/m3/Snackbar';
import Home from './features/citizen/Home';
import { startAutoSync } from './lib/outbox';
import { showSnackbar } from './lib/snackbar';
import { useScrollTopOnNavigate } from './lib/useScrollTopOnNavigate';

// RNF03: so a tela inicial entra no primeiro carregamento; o resto vem quando for aberto (e fica no cache offline)
const PublicMap = lazy(() => import('./features/citizen/PublicMap'));
const Help = lazy(() => import('./features/citizen/Help'));
const MyReports = lazy(() => import('./features/citizen/MyReports'));
const Privacy = lazy(() => import('./features/citizen/Privacy'));
const ReportWizard = lazy(() => import('./features/citizen/ReportWizard'));
const Tracking = lazy(() => import('./features/citizen/Tracking'));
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
      <Suspense fallback={<LoadingIndicator label="Carregando…" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/mapa" element={<PublicMap />} />
          <Route path="/reportar" element={<ReportWizard />} />
          <Route path="/protocolo/:code" element={<Tracking />} />
          <Route path="/meus-relatos" element={<MyReports />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/ajuda" element={<Help />} />
          <Route path="/gestor" element={<ManagerApp />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <SnackbarHost />
    </>
  );
}
