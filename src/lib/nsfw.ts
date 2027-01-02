/**
 * Bloqueio de nudez no proprio aparelho (NSFWJS, MIT). A foto nao sai do celular para ser analisada.
 * Nao e infalivel: por isso toda foto ainda passa pela liberacao do gestor.
 */
export const EXPLICIT_LIMIT = 0.7;

export function isExplicit(predictions: { className: string; probability: number }[]): boolean {
  const total = predictions.reduce((sum, p) => (p.className === 'Porn' || p.className === 'Hentai' ? sum + p.probability : sum), 0);
  return total >= EXPLICIT_LIMIT;
}

async function loadModel() {
  const [{ load }, { MobileNetV2Model }] = await Promise.all([import('nsfwjs/core'), import('nsfwjs/models/mobilenet_v2')]);
  return load('MobileNetV2', { modelDefinitions: [MobileNetV2Model] });
}

let model: ReturnType<typeof loadModel> | undefined;

/** false quando o filtro nao carrega (ex.: sem internet): a foto segue e fica na analise do gestor. */
export async function looksExplicit(photo: Blob): Promise<boolean> {
  try {
    const nsfw = await (model ??= loadModel());
    const bitmap = await createImageBitmap(photo);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
    bitmap.close();
    return isExplicit(await nsfw.classify(canvas));
  } catch (e) {
    console.warn('Filtro de fotos indisponível', e);
    model = undefined;
    return false;
  }
}
