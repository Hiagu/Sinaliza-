import type { Report } from '../types';

export const REFUSAL_REASONS = [
  'A foto não mostra o problema',
  'Tem conteúdo impróprio',
  'Mostra rosto, placa ou documento',
  'Está escura ou tremida',
];

/** Foto do problema que qualquer pessoa pode ver: so depois que o gestor libera. */
export function publicPhoto(r: Pick<Report, 'photoStatus' | 'photoFarUrl' | 'photoNearUrl'>): string | null {
  return r.photoStatus === 'liberada' ? (r.photoNearUrl ?? r.photoFarUrl) : null;
}

/** Entra na fila do gestor: foto nova ou foto liberada que alguem denunciou. */
export function needsReview(r: Pick<Report, 'photoStatus' | 'photoReports'>): boolean {
  return r.photoStatus === 'pendente' || (r.photoStatus === 'liberada' && r.photoReports > 0);
}
