import { Icon } from './Icon';
import { useGoBack } from '../lib/useGoBack';

/** Seta de voltar: leva para a pagina de onde a pessoa veio. */
export function BackButton() {
  const goBack = useGoBack();
  return (
    <button type="button" onClick={goBack} className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Voltar" title="Voltar">
      <Icon name="arrow_back" />
    </button>
  );
}
