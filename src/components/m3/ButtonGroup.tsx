import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

/**
 * Grupo de botoes conectado (M3 Expressive) para escolha unica: cantos externos redondos,
 * cantos internos de 8dp, selecionado fica com canto totalmente redondo e cor secondary.
 */
export function ConnectedButtonGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: IconName }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-0.5">
      {options.map((o, i) => {
        const selected = o.value === value;
        const first = i === 0;
        const last = i === options.length - 1;
        const shape = selected
          ? 'rounded-full'
          : `${first ? 'rounded-l-full' : 'rounded-l-corner-sm'} ${last ? 'rounded-r-full' : 'rounded-r-corner-sm'}`;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`state-layer relative inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 px-3 type-title-medium transition-[border-radius,background-color] duration-350 ease-spatial-fast after:absolute after:inset-x-0 after:top-1/2 after:h-12 after:-translate-y-1/2 ${shape} ${
              selected ? 'bg-secondary text-on-secondary' : 'bg-secondary-container text-on-secondary-container'
            }`}
          >
            {/* Selecao = cor + formato (pilula inteira). Nenhum icone entra ou sai ao trocar,
                entao o texto nao pula e os tres botoes cabem ate em tela de 320px */}
            {o.icon && <Icon name={o.icon} size={20} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
