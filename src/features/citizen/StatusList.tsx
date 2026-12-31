import { Icon } from '../../components/Icon';
import { STATUS_ICON, STATUS_LABEL, STATUS_ORDER } from '../../lib/categories';
import { STATUS_TEXT } from './guide';

/** O que quer dizer cada situacao do relato (tutorial e tela de ajuda). */
export function StatusList() {
  return (
    <dl className="space-y-3 text-left">
      {STATUS_ORDER.map((s) => (
        <div key={s} className="flex gap-3">
          <Icon name={STATUS_ICON[s]} className="mt-0.5 text-primary" />
          <div>
            <dt className="type-title-medium-emphasized text-on-surface">{STATUS_LABEL[s]}</dt>
            <dd className="type-body-large text-on-surface-variant">{STATUS_TEXT[s]}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
