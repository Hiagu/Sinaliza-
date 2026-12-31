import { describe, expect, it } from 'vitest';
import { generateProtocol, normalizeProtocol, whatsappShareUrl } from './protocol';

describe('protocolo anonimo', () => {
  it('gera no formato SNZ-XXXX-XXXX sem caracteres ambiguos', () => {
    for (let i = 0; i < 200; i++) {
      const p = generateProtocol();
      expect(p).toMatch(/^SNZ-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    }
  });
  it('normaliza entrada digitada pelo cidadao', () => {
    expect(normalizeProtocol(' snz 7k3m q9pa ')).toBe('SNZ-7K3M-Q9PA');
    expect(normalizeProtocol('7K3MQ9PA')).toBe('SNZ-7K3M-Q9PA');
    expect(normalizeProtocol('SNZ-0000-1111')).toBeNull();
    expect(normalizeProtocol('abc')).toBeNull();
  });
  it('monta link do WhatsApp com texto codificado', () => {
    const url = whatsappShareUrl('SNZ-7K3M-Q9PA', 'https://sinaliza.app');
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('https://sinaliza.app/protocolo/SNZ-7K3M-Q9PA');
  });
});
