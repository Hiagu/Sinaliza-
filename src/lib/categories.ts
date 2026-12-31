import type { Category, CategoryId, Status } from '../types';
import type { IconName } from './icons';

function cat(id: CategoryId, label: string, icon: IconName, hint: string): Category {
  return {
    id,
    label,
    icon,
    hint,
    color: `var(--md-cat-${id})`,
    onColor: `var(--md-cat-${id}-on)`,
    container: `var(--md-cat-${id}-container)`,
    onContainer: `var(--md-cat-${id}-on-container)`,
  };
}

export const CATEGORIES: Category[] = [
  cat('buraco', 'Buraco na rua', 'remove_road', 'Buraco no asfalto ou calçamento quebrado'),
  cat('iluminacao', 'Luz apagada', 'lightbulb', 'Poste apagado, piscando ou aceso de dia'),
  cat('lixo', 'Lixo na rua', 'delete', 'Lixo ou entulho jogado na rua ou no terreno'),
  cat('acessibilidade', 'Calçada ou rampa', 'accessible', 'Calçada quebrada, sem rampa ou com coisas no caminho'),
  cat('dengue', 'Foco de dengue', 'pest_control', 'Água parada, pneu velho ou terreno abandonado'),
  cat('outro', 'Outro problema', 'error', 'Algo que não está na lista'),
];

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): Category {
  return byId.get(id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const STATUS_LABEL: Record<Status, string> = {
  recebido: 'Recebido',
  em_analise: 'Em andamento',
  resolvido: 'Resolvido',
};

export const STATUS_ICON: Record<Status, IconName> = {
  recebido: 'inbox',
  em_analise: 'manage_search',
  resolvido: 'task_alt',
};

export const STATUS_ORDER: Status[] = ['recebido', 'em_analise', 'resolvido'];
