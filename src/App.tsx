import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PublicMap from './features/citizen/PublicMap';
import ReportWizard from './features/citizen/ReportWizard';
import Tracking from './features/citizen/Tracking';
import { startAutoSync } from './lib/outbox';

export default function App() {
  // RF06: reenvia relatos guardados offline assim que a conexao volta
  useEffect(() => startAutoSync(), []);

  return (
    <Routes>
      <Route path="/" element={<PublicMap />} />
      <Route path="/reportar" element={<ReportWizard />} />
      <Route path="/protocolo/:code" element={<Tracking />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
