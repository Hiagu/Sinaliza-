import { useEffect, useId, useState } from 'react';
import { compressImage } from '../../lib/image';

/** Cartao de foto guiada (RF03): camera ou galeria, com compressao silenciosa (RNF02). */
export function PhotoCard({
  title,
  hint,
  emoji,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  emoji: string;
  value: Blob | null;
  onChange: (b: Blob | null) => void;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      onChange(await compressImage(file));
    } catch {
      setError('Não foi possível usar esta foto. Tente outra.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border-2 border-dashed border-outline/40 p-4">
      <div className="mb-3 flex items-start gap-3">
        <span className="text-3xl" aria-hidden="true">{emoji}</span>
        <div>
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="text-muted">{hint}</p>
        </div>
      </div>
      {preview ? (
        <div className="space-y-2">
          <img src={preview} alt={`Prévia: ${title}`} className="aspect-video w-full rounded-2xl object-cover" />
          <button type="button" className="min-h-12 w-full rounded-full font-semibold text-danger hover:bg-danger/10" onClick={() => onChange(null)}>
            Remover foto
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <label
            htmlFor={`${id}-cam`}
            className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-4 font-semibold text-on-primary"
          >
            <span aria-hidden="true">📷</span> Câmera
          </label>
          <input id={`${id}-cam`} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void handle(e.target.files?.[0])} />
          <label
            htmlFor={`${id}-gal`}
            className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary-container px-4 font-semibold text-primary-dark"
          >
            <span aria-hidden="true">🖼️</span> Galeria
          </label>
          <input id={`${id}-gal`} type="file" accept="image/*" className="sr-only" onChange={(e) => void handle(e.target.files?.[0])} />
        </div>
      )}
      {busy && <p role="status" className="mt-2 text-muted">Preparando foto…</p>}
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
    </div>
  );
}
