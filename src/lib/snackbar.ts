/** Fila simples de snackbars (M3): uma mensagem por vez, sem dependencias. */
export interface SnackbarMessage {
  id: number;
  text: string;
  action?: { label: string; onClick: () => void };
}

type Listener = (m: SnackbarMessage | null) => void;
const listeners = new Set<Listener>();
const queue: SnackbarMessage[] = [];
let current: SnackbarMessage | null = null;
let seq = 0;

function emit() {
  for (const l of listeners) l(current);
}

export function showSnackbar(text: string, action?: SnackbarMessage['action']): void {
  queue.push({ id: ++seq, text, action });
  if (!current) next();
}

export function dismissSnackbar(): void {
  current = null;
  emit();
  setTimeout(next, 200);
}

function next() {
  if (current) return;
  current = queue.shift() ?? null;
  emit();
}

export function subscribeSnackbar(l: Listener): () => void {
  listeners.add(l);
  l(current);
  return () => listeners.delete(l);
}
