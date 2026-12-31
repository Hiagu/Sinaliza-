import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../Icon';

/**
 * Campo de texto outlined M3 Expressive: canto de 16dp, padding de 16dp e rotulo SEMPRE visivel
 * (placeholder nunca substitui o rotulo — Nielsen #6 / WCAG 3.3.2).
 */
const FIELD =
  'peer w-full rounded-corner-lg border border-outline bg-transparent px-4 type-body-large text-on-surface placeholder:text-on-surface-variant/70 ' +
  'transition-[border-color,box-shadow] duration-200 ease-effects hover:border-on-surface ' +
  'focus:border-primary focus:shadow-[inset_0_0_0_1px_var(--color-primary)] focus:outline-none ' +
  'aria-[invalid=true]:border-error aria-[invalid=true]:shadow-[inset_0_0_0_1px_var(--color-error)] disabled:opacity-38';

interface Common {
  label: string;
  supportingText?: ReactNode;
  error?: string | null;
  leadingIcon?: IconName;
  counter?: { value: number; max: number };
}

function Frame({ id, label, supportingText, error, counter, children }: Common & { id: string; children: ReactNode }) {
  const describedBy = error || supportingText ? `${id}-help` : undefined;
  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-1 block px-1 type-title-medium text-on-surface-variant">
        {label}
      </label>
      {children}
      {(error || supportingText || counter) && (
        <div className="mt-0.5 flex justify-between gap-4 px-4 type-body-large">
          <p id={describedBy} className={error ? 'text-error' : 'text-on-surface-variant'} role={error ? 'alert' : undefined}>
            {error ?? supportingText}
          </p>
          {counter && (
            <span className="shrink-0 text-on-surface-variant" aria-hidden="true">
              {counter.value}/{counter.max}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function TextField({ label, supportingText, error, leadingIcon, counter, className = '', ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Frame id={id} label={label} supportingText={supportingText} error={error} counter={counter}>
      <div className="relative">
        {leadingIcon && <Icon name={leadingIcon} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-on-surface-variant" />}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error || supportingText ? `${id}-help` : undefined}
          className={`${FIELD} h-14 ${leadingIcon ? 'pl-12' : ''} ${className}`}
          {...props}
        />
      </div>
    </Frame>
  );
}

export function TextArea({ label, supportingText, error, counter, className = '', ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Frame id={id} label={label} supportingText={supportingText} error={error} counter={counter}>
      <textarea
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || supportingText ? `${id}-help` : undefined}
        className={`${FIELD} min-h-28 py-4 ${className}`}
        {...props}
      />
    </Frame>
  );
}

/** Select nativo (melhor acessibilidade e teclado no celular) com o visual do campo M3. */
export function SelectField({ label, supportingText, error, children, className = '', ...props }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Frame id={id} label={label} supportingText={supportingText} error={error}>
      <div className="relative">
        <select id={id} aria-invalid={!!error} className={`${FIELD} h-14 appearance-none pr-12 ${className}`} {...props}>
          {children}
        </select>
        <Icon name="chevron_right" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 rotate-90 text-on-surface-variant" />
      </div>
    </Frame>
  );
}
