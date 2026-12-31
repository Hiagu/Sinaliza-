import { describe, expect, it } from 'vitest';
import { iconSvg, ICONS } from './icons';

describe('icones material symbols', () => {
  it('carrega o path de todos os icones', () => {
    for (const [name, d] of Object.entries(ICONS)) expect(d.length, name).toBeGreaterThan(10);
  });
  it('path contem apenas comandos SVG (seguro para o HTML do Leaflet)', () => {
    for (const [name, d] of Object.entries(ICONS)) expect(d, name).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/);
  });
  it('gera svg sem conteudo externo', () => {
    const svg = iconSvg('lightbulb', 20);
    expect(svg).toContain('width="20"');
    expect(svg).not.toMatch(/<script|on\w+=|href/i);
  });
});
