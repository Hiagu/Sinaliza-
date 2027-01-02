import { demoApi } from './demo';
import { lazySupabase } from './lazy';
import type { Api } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase quando configurado; caso contrario, modo demonstracao local. */
export const api: Api = url && key ? lazySupabase(url, key) : demoApi;

export * from './types';
