import { StrictMode } from 'react';
import './index.css';
import { createRoot } from 'react-dom/client';

function App() {
  return <h1>Sinaliza</h1>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
