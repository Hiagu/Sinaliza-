import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { BottomSheet } from '../../components/m3/BottomSheet';
import { TextField } from '../../components/m3/TextField';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { matchesQuery } from '../../lib/text';

/** Escolha de bairro, usada na tela inicial e no mapa (null = todos). */
export function NeighborhoodSheet({
  open,
  value,
  onClose,
  onPick,
}: {
  open: boolean;
  value: string | null;
  onClose: () => void;
  onPick: (name: string | null) => void;
}) {
  const [query, setQuery] = useState('');
  const options = [
    { name: null as string | null, label: 'Todos os bairros', detail: undefined as string | undefined },
    ...MUNICIPALITIES[0].neighborhoods.map((n) => ({ name: n.name, label: n.name, detail: n.officialName !== n.name ? n.officialName : undefined })),
  ].filter((o) => !query || (o.name && matchesQuery(`${o.label} ${o.detail ?? ''}`, query)));

  function close() {
    setQuery('');
    onClose();
  }

  return (
    <BottomSheet open={open} onClose={close} title="Escolha o bairro">
      <div className="sticky -top-px z-10 -mx-4 bg-surface-container-low px-4 pt-px pb-2">
        <TextField label="Pesquisar bairro" leadingIcon="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </div>
      <ul className="-mx-2 mt-2" aria-label="Bairros">
        {options.map((o) => (
          <li key={o.label}>
            <button
              type="button"
              aria-pressed={value === o.name}
              onClick={() => {
                onPick(o.name);
                close();
              }}
              className="state-layer flex min-h-14 w-full items-center gap-4 rounded-corner-lg px-4 text-left type-body-large text-on-surface"
            >
              <Icon name={value === o.name ? 'check' : 'location_on'} className={value === o.name ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="py-2">
                <span className="block">{o.label}</span>
                {o.detail && <span className="block text-on-surface-variant">{o.detail}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
