import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isOwnReport, markOwnReport } from './ownReports';

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

describe('relatos feitos neste aparelho', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));

  it('lembra o protocolo de quem relatou', () => {
    expect(isOwnReport('SNZ-AAAA-BBBB')).toBe(false);
    markOwnReport('SNZ-AAAA-BBBB');
    expect(isOwnReport('SNZ-AAAA-BBBB')).toBe(true);
    expect(isOwnReport('SNZ-CCCC-DDDD')).toBe(false);
  });

  it('nao quebra quando o armazenamento esta bloqueado', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    });
    expect(() => markOwnReport('SNZ-AAAA-BBBB')).not.toThrow();
    expect(isOwnReport('SNZ-AAAA-BBBB')).toBe(false);
  });
});
