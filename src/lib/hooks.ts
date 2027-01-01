import { useCallback, useEffect, useState } from 'react';
import type { Report } from '../types';
import { api } from './api';
import { subscribeOutbox } from './outbox';
import { updateEquity } from './score';
import { showSnackbar } from './snackbar';
import { friendlyError } from './errors';

export function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export function useReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async (): Promise<boolean> => {
    try {
      const list = await api.listReports();
      // Peso de equidade usa todos os relatos (nunca a lista filtrada da tela)
      updateEquity(list);
      setReports(list);
      setError(null);
      return true;
    } catch (e) {
      setError(friendlyError(e, 'Não foi possível carregar os relatos. Tente de novo.'));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { reports, loading, error, refresh, setReports };
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function usePendingCount(): number {
  const [n, setN] = useState(0);
  useEffect(() => subscribeOutbox(setN), []);
  return n;
}

/** Marca local (por aparelho) para evitar apoio/validacao repetidos — sem identificar o cidadao. */
export function useDeviceFlag(key: string): [boolean, () => void] {
  const storageKey = `sinaliza:${key}`;
  const [, force] = useState(0);
  const flag = localStorage.getItem(storageKey) === '1';
  const mark = useCallback(() => {
    localStorage.setItem(storageKey, '1');
    force((x) => x + 1);
  }, [storageKey]);
  return [flag, mark];
}

/**
 * Botao "Atualizar": busca os relatos de novo e avisa o resultado.
 * O giro dura pelo menos 600 ms, para a pessoa perceber que algo aconteceu.
 */
export function useManualRefresh(refresh: () => Promise<boolean>): [boolean, () => void] {
  const [busy, setBusy] = useState(false);
  const run = useCallback(() => {
    if (busy) return;
    setBusy(true);
    const minDelay = new Promise((r) => setTimeout(r, 600));
    void Promise.all([refresh(), minDelay]).then(([ok]) => {
      setBusy(false);
      showSnackbar(ok ? 'Informações atualizadas.' : 'Não foi possível atualizar. Confira sua internet.');
    });
  }, [busy, refresh]);
  return [busy, run];
}
