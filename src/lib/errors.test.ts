import { describe, expect, it } from 'vitest';
import { OfflineError } from './api/types';
import { AppError, friendlyError, OFFLINE_MESSAGE } from './errors';

describe('friendlyError', () => {
  it('mostra a mensagem escrita pelo app', () => {
    expect(friendlyError(new AppError('Relato não encontrado'), 'Padrão', true)).toBe('Relato não encontrado');
  });
  it('troca erro de rede por aviso de sem internet', () => {
    expect(friendlyError(new TypeError('Failed to fetch'), 'Padrão', true)).toBe(OFFLINE_MESSAGE);
    expect(friendlyError(new Error('qualquer coisa'), 'Padrão', false)).toBe(OFFLINE_MESSAGE);
    expect(friendlyError(new OfflineError(), 'Padrão', true)).toBe(OFFLINE_MESSAGE);
  });
  it('nunca mostra mensagem tecnica de outros sistemas', () => {
    expect(friendlyError(new Error('new row violates row-level security policy'), 'Não foi possível enviar.', true)).toBe('Não foi possível enviar.');
    expect(friendlyError('estranho', 'Padrão', true)).toBe('Padrão');
  });
});
