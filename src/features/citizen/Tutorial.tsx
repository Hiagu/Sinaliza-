import { useState } from 'react';
import { Button } from '../../components/m3/Button';
import { Dialog } from '../../components/m3/Dialog';
import type { IconName } from '../../lib/icons';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'add',
    title: 'Avise um problema',
    text: 'Toque em “Reportar problema”, tire uma foto e marque o local. Não precisa se identificar.',
  },
  {
    icon: 'visibility',
    title: 'Já está no mapa?',
    text: 'Toque no problema e aperte “Também vi isso”. Quanto mais gente apoia, mais rápido a prefeitura vê.',
  },
  {
    icon: 'search',
    title: 'Acompanhe o conserto',
    text: 'Guarde o protocolo que aparece no fim. Com ele, você vê quando a prefeitura resolver.',
  },
];

/** Tutorial da primeira visita: 3 passos curtos sobre o fundo desfocado, com opcao de pular. */
export function Tutorial({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      role="dialog"
      blur
      icon={step.icon}
      title={step.title}
      actions={
        <>
          {!last && (
            <Button variant="text" onClick={onClose}>
              Pular
            </Button>
          )}
          {i > 0 && (
            <Button variant="outlined" onClick={() => setI(i - 1)}>
              Voltar
            </Button>
          )}
          <Button icon={last ? 'check' : undefined} onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? 'Começar' : 'Próximo'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <p>{step.text}</p>
        <p className="sr-only" aria-live="polite">
          Passo {i + 1} de {STEPS.length}
        </p>
        <div className="flex gap-2" aria-hidden="true">
          {STEPS.map((s, n) => (
            <span
              key={s.title}
              className={`h-2 rounded-full transition-[width,background-color] duration-300 ease-spatial ${n === i ? 'w-6 bg-primary' : 'w-2 bg-outline-variant'}`}
            />
          ))}
        </div>
        {last && <p className="type-body-medium">Para rever, toque no ícone de ajuda no topo da tela.</p>}
      </div>
    </Dialog>
  );
}
