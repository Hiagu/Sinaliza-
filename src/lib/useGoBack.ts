import { useNavigate } from 'react-router-dom';

/** Volta uma pagina dentro do app; quem abriu o endereco direto (sem historico) vai para o inicio. */
export function useGoBack(): () => void {
  const navigate = useNavigate();
  return () => {
    // O roteador numera as entradas do historico: 0 e a primeira pagina aberta no app
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1);
    else navigate('/', { replace: true });
  };
}
