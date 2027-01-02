import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { buttonClasses } from '../../components/m3/Button';
import { Card } from '../../components/m3/Card';
import { GUIDE } from './guide';
import { StatusList } from './StatusList';

/** Ajuda em linguagem simples: o mesmo guia do tutorial, todo numa pagina so. */
export default function Help() {
  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-surface">
      <header className="sticky top-0 z-10 bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center gap-1 px-1">
          <Link to="/" className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Voltar ao início" title="Voltar ao início">
            <Icon name="arrow_back" />
          </Link>
          <h1 className="type-title-large-emphasized">Como usar</h1>
        </div>
      </header>

      <main className="space-y-3 px-4 pt-2 pb-10">
        <p className="type-body-large text-on-surface-variant">
          Viu um problema na rua? Avise a Prefeitura de Piripiri em poucos toques. É de graça e não precisa dizer seu nome.
        </p>
        {GUIDE.map((s) => (
          <Card key={s.title} className="p-4">
            <h2 className="mb-2 flex items-center gap-3 type-title-medium-emphasized">
              <span className="grid size-10 shrink-0 place-items-center rounded-corner-md bg-secondary-container text-on-secondary-container" aria-hidden="true">
                <Icon name={s.icon} size={22} />
              </span>
              {s.title}
            </h2>
            <div className="space-y-2 type-body-large text-on-surface-variant">
              {s.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
              {s.statuses && <StatusList />}
            </div>
          </Card>
        ))}
        <Link to="/privacidade" className="state-layer inline-flex h-12 items-center gap-2 rounded-full px-3 type-title-medium text-primary">
          Como cuidamos dos seus dados
          <Icon name="chevron_right" size={20} />
        </Link>
        <Link to="/reportar" className={buttonClasses({ variant: 'filled', size: 'm', fullWidth: true })}>
          <Icon name="add" />
          Reportar problema
        </Link>
      </main>
    </div>
  );
}
