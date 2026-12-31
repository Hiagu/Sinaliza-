import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Cada tela (ou passo do relato) comeca do topo, sem herdar a rolagem da anterior. */
export function useScrollTopOnNavigate(): void {
  const { key } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [key]);
}
