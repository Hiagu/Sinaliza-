import { describe, expect, it } from 'vitest';
import { redactPersonalData } from './redact';

describe('ocultar dados pessoais', () => {
  it('oculta e-mail, CPF e telefone ficticios', () => {
    expect(redactPersonalData('Fale com fulano@exemplo.com')).toBe('Fale com [oculto]');
    expect(redactPersonalData('CPF 000.000.000-00 aqui')).toBe('CPF [oculto] aqui');
    expect(redactPersonalData('ligue (86) 90000-0000')).toBe('ligue [oculto]');
    expect(redactPersonalData('ligue 86900000000')).toBe('ligue [oculto]');
  });
  it('mantem numeros comuns do relato', () => {
    const t = 'Buraco em frente ao número 1250, há 15 dias, desde 2026.';
    expect(redactPersonalData(t)).toBe(t);
  });
});
