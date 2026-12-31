import { describe, expect, it, vi } from 'vitest';
import { dismissSnackbar, showSnackbar, subscribeSnackbar, type SnackbarMessage } from './snackbar';

describe('snackbar', () => {
  it('mostra uma mensagem por vez, na ordem', () => {
    vi.useFakeTimers();
    const seen: (string | null)[] = [];
    const off = subscribeSnackbar((m: SnackbarMessage | null) => seen.push(m?.text ?? null));
    showSnackbar('primeira');
    showSnackbar('segunda');
    expect(seen.at(-1)).toBe('primeira');
    dismissSnackbar();
    expect(seen.at(-1)).toBeNull();
    vi.advanceTimersByTime(250);
    expect(seen.at(-1)).toBe('segunda');
    off();
    vi.useRealTimers();
  });
});
