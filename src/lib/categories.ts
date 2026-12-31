import type { Category, CategoryId, Status } from '../types';

export const CATEGORIES: Category[] = [
  { id: 'buraco', label: 'Buraco na via', icon: '🕳️', color: '#b3261e', hint: 'Buracos, asfalto ou calçamento danificado' },
  { id: 'iluminacao', label: 'Luz apagada', icon: '💡', color: '#8a5300', hint: 'Poste apagado, piscando ou aceso de dia' },
  { id: 'lixo', label: 'Lixo irregular', icon: '🗑️', color: '#4a6b00', hint: 'Entulho, lixo acumulado ou descarte irregular' },
  { id: 'acessibilidade', label: 'Acessibilidade', icon: '♿', color: '#0b57d0', hint: 'Calçada sem rampa, obstáculos, piso tátil' },
  { id: 'dengue', label: 'Foco de dengue', icon: '🦟', color: '#7d2ea8', hint: 'Água parada, terreno baldio, pneus' },
  { id: 'outro', label: 'Outro problema', icon: '❗', color: '#4f5b62', hint: 'Algo que não está na lista' },
];

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): Category {
  return byId.get(id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const STATUS_LABEL: Record<Status, string> = {
  recebido: 'Recebido',
  em_analise: 'Em análise',
  resolvido: 'Resolvido',
};

export const STATUS_ICON: Record<Status, string> = {
  recebido: '📥',
  em_analise: '🔎',
  resolvido: '✅',
};

export const STATUS_ORDER: Status[] = ['recebido', 'em_analise', 'resolvido'];
