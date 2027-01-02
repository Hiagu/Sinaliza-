import type { Api, ManagerSession } from './types';

/** Carrega a biblioteca do Supabase so na primeira chamada, para o mapa abrir mais rapido. */
export function lazySupabase(url: string, key: string): Api {
  let loading: Promise<Api> | undefined;
  const load = () => (loading ??= import('./supabase').then((m) => m.createSupabaseApi(url, key)));
  const call = <K extends Exclude<keyof Api, 'mode' | 'onAuthChange'>>(name: K) =>
    (async (...args: unknown[]) => ((await load())[name] as (...a: unknown[]) => unknown)(...args)) as Api[K];

  return {
    mode: 'supabase',
    listReports: call('listReports'),
    getByProtocol: call('getByProtocol'),
    findNearby: call('findNearby'),
    createReport: call('createReport'),
    confirmReport: call('confirmReport'),
    validateResolution: call('validateResolution'),
    getManagerSession: call('getManagerSession'),
    signIn: call('signIn'),
    signOut: call('signOut'),
    updateStatus: call('updateStatus'),
    reportPhoto: call('reportPhoto'),
    reviewPhoto: call('reviewPhoto'),
    clearDescription: call('clearDescription'),
    onAuthChange(cb: (s: ManagerSession | null) => void) {
      let stop: (() => void) | undefined;
      let cancelled = false;
      void load().then((api) => {
        if (!cancelled) stop = api.onAuthChange(cb);
      });
      return () => {
        cancelled = true;
        stop?.();
      };
    },
  };
}
