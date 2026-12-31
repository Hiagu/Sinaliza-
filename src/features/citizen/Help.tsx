import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { buttonClasses } from '../../components/m3/Button';
import { Card } from '../../components/m3/Card';
import { STATUS_ICON, STATUS_LABEL } from '../../lib/categories';
import type { IconName } from '../../lib/icons';
import type { Status } from '../../types';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'add', title: 'Toque em “Reportar problema”', text: 'O botão azul fica no canto do mapa.' },
  { icon: 'photo_camera', title: 'Escolha o tipo e tire fotos', text: 'Uma de longe e uma de perto ajudam a achar o lugar. Se não der, pode seguir sem foto.' },
  { icon: 'location_on', title: 'Marque onde fica', text: 'Use sua localização, pesquise a rua ou toque no mapa.' },
  { icon: 'check', title: 'Envie e guarde o número', text: 'Você recebe um protocolo. Com ele, dá para acompanhar o conserto.' },
];

const STATUS_TEXT: Record<Status, string> = {
  recebido: 'A prefeitura recebeu o relato.',
  em_analise: 'A prefeitura já está cuidando do problema.',
  resolvido: 'A prefeitura disse que consertou. Se passar no local, conte se ficou bom.',
};

const TIPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'visibility',
    title: 'O problema já está no mapa?',
    text: 'Toque nele e aperte “Também vi isso”. Quanto mais gente apoia, mais rápido a prefeitura vê.',
  },
  { icon: 'search', title: 'Acompanhar um relato', text: 'Digite o protocolo na busca da tela inicial.' },
  { icon: 'wifi_off', title: 'Sem internet?', text: 'Pode relatar assim mesmo. O relato fica guardado no celular e vai sozinho quando a internet voltar.' },
  { icon: 'lock', title: 'Não precisa se identificar', text: 'Não pedimos nome, telefone nem CPF.' },
];

/** Ajuda em linguagem simples: como relatar, acompanhar e o que cada situacao quer dizer. */
export default function Help() {
  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-surface">
      <header className="sticky top-0 z-10 bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center gap-1 px-1">
          <Link to="/" className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Voltar ao mapa" title="Voltar ao mapa">
            <Icon name="arrow_back" />
          </Link>
          <h1 className="type-title-large-emphasized">Como usar</h1>
        </div>
      </header>

      <main className="space-y-4 px-4 pt-2 pb-10">
        <p className="type-body-large text-on-surface-variant">Viu um problema na rua? Avise a prefeitura em poucos toques.</p>

        <Card className="p-4">
          <h2 className="mb-4 type-title-large-emphasized">Relatar um problema</h2>
          <ol className="space-y-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary type-title-medium-emphasized text-on-primary" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <p className="flex items-center gap-2 type-title-medium-emphasized">
                    <Icon name={s.icon} size={20} className="text-on-surface-variant" />
                    {s.title}
                  </p>
                  <p className="type-body-large text-on-surface-variant">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 type-title-large-emphasized">O que cada situação quer dizer</h2>
          <dl className="space-y-4">
            {(Object.keys(STATUS_TEXT) as Status[]).map((s) => (
              <div key={s} className="flex flex-col gap-1 sm:flex-row sm:gap-4">
                <dt className="flex shrink-0 items-center gap-2 type-title-medium-emphasized sm:w-40">
                  <Icon name={STATUS_ICON[s]} className="text-primary" />
                  {STATUS_LABEL[s]}
                </dt>
                <dd className="type-body-large text-on-surface-variant">{STATUS_TEXT[s]}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 type-title-large-emphasized">Dicas</h2>
          <ul className="space-y-4">
            {TIPS.map((t) => (
              <li key={t.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-corner-md bg-secondary-container text-on-secondary-container" aria-hidden="true">
                  <Icon name={t.icon} size={22} />
                </span>
                <div>
                  <p className="type-title-medium-emphasized">{t.title}</p>
                  <p className="type-body-large text-on-surface-variant">{t.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/privacidade" className="state-layer mt-3 inline-flex h-12 items-center gap-2 rounded-full px-3 type-title-medium text-primary">
            Como cuidamos dos seus dados
            <Icon name="chevron_right" size={20} />
          </Link>
        </Card>

        <Link to="/reportar" className={buttonClasses({ variant: 'filled', size: 'm', fullWidth: true })}>
          <Icon name="add" />
          Reportar problema
        </Link>
      </main>
    </div>
  );
}
