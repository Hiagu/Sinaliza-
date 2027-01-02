import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { Icon } from '../../components/Icon';
import { Button, buttonClasses } from '../../components/m3/Button';
import { LoadingIndicator } from '../../components/m3/Progress';
import type { IconName } from '../../lib/icons';
import { compressImage } from '../../lib/image';
import { looksExplicit } from '../../lib/nsfw';
import { BlurEditor } from './BlurEditor';

/** Cartao de foto guiada (RF03): camera ou galeria, com compressao silenciosa (RNF02). */
export function PhotoCard({
  title,
  hint,
  icon,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  icon: IconName;
  value: Blob | null;
  onChange: (b: Blob | null) => void;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blurring, setBlurring] = useState(false);

  useEffect(() => {
    if (!value) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  async function handle(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Escolha um arquivo de imagem.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const photo = await compressImage(file);
      if (await looksExplicit(photo)) {
        setError('Essa foto não pode ser usada: ela parece mostrar nudez. Ela não saiu do seu aparelho. Fotografe só o problema da rua.');
        return;
      }
      onChange(photo);
    } catch {
      setError('Não foi possível usar esta foto. Tente outra.');
    } finally {
      setBusy(false);
    }
  }

  /** Limpa o campo: escolher o mesmo arquivo de novo (apos um erro) tambem dispara a conferencia. */
  function pick(e: ChangeEvent<HTMLInputElement>) {
    void handle(e.target.files?.[0]);
    e.target.value = '';
  }

  return (
    <div className="rounded-corner-xl border border-outline-variant bg-surface-container-low p-4">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-corner-lg bg-secondary-container text-on-secondary-container">
          <Icon name={icon} />
        </span>
        <div>
          <h3 className="type-title-medium-emphasized">{title}</h3>
          <p className="type-body-large text-on-surface-variant">{hint}</p>
        </div>
      </div>
      {preview ? (
        <div className="space-y-2">
          <img src={preview} alt={`Prévia: ${title}`} className="aspect-video w-full rounded-corner-lg object-cover" />
          <Button variant="tonal" fullWidth icon="visibility" onClick={() => setBlurring(true)}>
            Borrar rosto ou placa
          </Button>
          <Button variant="text" fullWidth icon="delete" className="!text-error" onClick={() => onChange(null)}>
            Remover foto
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {/* label estilizado como botao: abre a camera/galeria nativa sem JS extra */}
          <label htmlFor={`${id}-cam`} className={`${buttonClasses({ variant: 'filled', size: 'm' })} cursor-pointer has-[+input:focus-visible]:outline-3 has-[+input:focus-visible]:outline-primary`}>
            <Icon name="photo_camera" />
            Câmera
          </label>
          <input id={`${id}-cam`} type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} />
          <label htmlFor={`${id}-gal`} className={`${buttonClasses({ variant: 'tonal', size: 'm' })} cursor-pointer has-[+input:focus-visible]:outline-3 has-[+input:focus-visible]:outline-primary`}>
            <Icon name="image" />
            Galeria
          </label>
          <input id={`${id}-gal`} type="file" accept="image/*" className="sr-only" onChange={pick} />
        </div>
      )}
      {busy && <LoadingIndicator inline label="Conferindo a foto…" />}
      {blurring && value && (
        <BlurEditor
          photo={value}
          onCancel={() => setBlurring(false)}
          onDone={(b) => {
            onChange(b);
            setBlurring(false);
          }}
        />
      )}
      {error && (
        <p role="alert" className="mt-2 type-body-large text-error">
          {error}
        </p>
      )}
    </div>
  );
}
