import { describe, expect, it } from 'vitest';
import { needsReview, publicPhoto } from './moderation';

const photo = { photoFarUrl: 'longe.jpg', photoNearUrl: 'perto.jpg' };

describe('moderacao de fotos', () => {
  it('so mostra ao publico a foto liberada', () => {
    expect(publicPhoto({ ...photo, photoStatus: 'pendente' })).toBeNull();
    expect(publicPhoto({ ...photo, photoStatus: 'recusada' })).toBeNull();
    expect(publicPhoto({ ...photo, photoStatus: 'liberada' })).toBe('perto.jpg');
  });
  it('poe na fila a foto nova e a denunciada', () => {
    expect(needsReview({ photoStatus: 'pendente', photoReports: 0 })).toBe(true);
    expect(needsReview({ photoStatus: 'liberada', photoReports: 0 })).toBe(false);
    expect(needsReview({ photoStatus: 'liberada', photoReports: 1 })).toBe(true);
    expect(needsReview({ photoStatus: 'recusada', photoReports: 3 })).toBe(false);
  });
});
