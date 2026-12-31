import { useState } from 'react';
import { Button } from '../../components/m3/Button';
import { Dialog } from '../../components/m3/Dialog';
import { IconButton } from '../../components/m3/IconButton';
import { GUIDE, type GuideStep } from './guide';
import { StatusList } from './StatusList';

const WELCOME: GuideStep = {
  icon: 'waving_hand',
  title: 'Bem-vindo ao Sinaliza',
  text: [
    'Aqui você avisa a Prefeitura de Piripiri sobre problemas na rua: buraco, poste apagado, lixo, calçada quebrada ou foco de dengue.',
    'É de graça e você não precisa dizer seu nome. Vamos mostrar como funciona em poucos passos.',
  ],
};

/**
 * Tutorial da primeira visita: boas-vindas e o "Como usar" completo, um passo por vez,
 * sobre o fundo desfocado. Da para pular a qualquer momento.
 */
export function Tutorial({ open, onClose }: { open: boolean; onClose: () => void }) {
  const steps = [WELCOME, ...GUIDE];
  const [i, setI] = useState(0);
  const step = steps[i];
  const first = i === 0;
  const last = i === steps.length - 1;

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
            <Button variant="text" onClick={onClose} className="mr-auto">
              Pular
            </Button>
          )}
          {!first && <IconButton icon="arrow_back" label="Voltar" variant="outlined" onClick={() => setI(i - 1)} />}
          <Button icon={last ? 'check' : undefined} trailingIcon={last ? undefined : 'chevron_right'} onClick={() => (last ? onClose() : setI(i + 1))}>
            {first ? 'Ver como usar' : last ? 'Começar' : 'Próximo'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-center">
        {!first && (
          <p className="type-label-large text-on-surface-variant" aria-live="polite">
            Passo {i} de {steps.length - 1}
          </p>
        )}
        {step.text.map((t) => (
          <p key={t}>{t}</p>
        ))}
        {step.statuses && <StatusList />}
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {steps.map((s, n) => (
            <span
              key={s.title}
              className={`h-2 rounded-full transition-[width,background-color] duration-300 ease-spatial ${n === i ? 'w-6 bg-primary' : 'w-2 bg-outline-variant'}`}
            />
          ))}
        </div>
        {last && <p className="type-body-medium">Para rever este guia, toque no ícone de ajuda (?) no topo da tela.</p>}
      </div>
    </Dialog>
  );
}
