import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/m3/Button';

/** Tamanho do bloco e raio do dedo, em proporcao a largura da foto. */
const BLOCK = 1 / 32;
const BRUSH = 1 / 16;

/**
 * Borrar partes da foto com o dedo (placas, rostos, documentos). O borrao e aplicado na propria
 * imagem antes do envio: os pixels originais nao saem do aparelho.
 */
export function BlurEditor({ photo, onDone, onCancel }: { photo: Blob; onDone: (b: Blob) => void; onCancel: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pixels = useRef<HTMLCanvasElement | null>(null);
  const strokes = useRef<ImageData[]>([]);
  const painting = useRef(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void createImageBitmap(photo).then((bitmap) => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext('2d', { willReadFrequently: true })!.drawImage(bitmap, 0, 0);
      // Copia em blocos grandes, usada como "tinta"
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(1 / BLOCK));
      small.height = Math.max(1, Math.round(small.width * (bitmap.height / bitmap.width)));
      small.getContext('2d')!.drawImage(bitmap, 0, 0, small.width, small.height);
      const big = document.createElement('canvas');
      big.width = bitmap.width;
      big.height = bitmap.height;
      const ctx = big.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, big.width, big.height);
      pixels.current = big;
      bitmap.close();
    });
    return () => {
      cancelled = true;
    };
  }, [photo]);

  function paint(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || !pixels.current) return;
    const box = canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) * canvas.width) / box.width;
    const y = ((e.clientY - box.top) * canvas.height) / box.height;
    const ctx = canvas.getContext('2d')!;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, canvas.width * BRUSH, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(pixels.current, 0, 0);
    ctx.restore();
  }

  function start(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || !pixels.current) return;
    canvas.setPointerCapture(e.pointerId);
    strokes.current.push(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height));
    setCount(strokes.current.length);
    painting.current = true;
    paint(e);
  }

  function undo() {
    const last = strokes.current.pop();
    if (last) canvasRef.current?.getContext('2d')!.putImageData(last, 0, 0);
    setCount(strokes.current.length);
  }

  function done() {
    canvasRef.current?.toBlob((b) => b && onDone(b), photo.type || 'image/jpeg', 0.8);
  }

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Borrar partes da foto" className="fixed inset-0 z-[3000] flex flex-col gap-3 bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <p className="type-title-large-emphasized">Passe o dedo no que quer esconder</p>
      <p className="type-body-large text-on-surface-variant">Rostos, placas de carro, documentos e números de casa.</p>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <canvas
          ref={canvasRef}
          onPointerDown={start}
          onPointerMove={(e) => painting.current && paint(e)}
          onPointerUp={() => (painting.current = false)}
          onPointerCancel={() => (painting.current = false)}
          className="max-h-full max-w-full touch-none rounded-corner-lg"
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Button variant="text" size="m" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="tonal" size="m" icon="undo" disabled={!count} onClick={undo}>
          Desfazer
        </Button>
        <Button size="m" icon="check" onClick={done}>
          Pronto
        </Button>
      </div>
    </div>,
    document.body,
  );
}
