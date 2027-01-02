import type { IconName } from '../lib/icons';

export type CategoryId = 'buraco' | 'iluminacao' | 'lixo' | 'acessibilidade' | 'dengue' | 'outro';

export type Status = 'recebido' | 'em_analise' | 'resolvido';

export interface Category {
  id: CategoryId;
  label: string;
  /** Icone Material Symbols (nunca dependemos so da cor — RNF04) */
  icon: IconName;
  /** Cor da categoria (token gerado em theme.css, AA nos temas claro e escuro) */
  color: string;
  /** Cor do conteudo sobre `color` */
  onColor: string;
  container: string;
  onContainer: string;
  hint: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Neighborhood {
  /** Codigo oficial do bairro no IBGE (Censo 2022) */
  code?: string;
  /** Nome usado no app e salvo nos relatos (ex.: "Petecas") */
  name: string;
  /** Nome oficial completo (ex.: "Petecas e Residenciais Petecas 1, 2, 3 e 4") */
  officialName?: string;
  center: LatLng;
  /** Contorno oficial simplificado */
  polygon?: LatLng[];
  /** Moradores (IBGE, Censo 2022). Base do peso de equidade (ver lib/equity.ts) */
  population?: number;
}

export interface Municipality {
  id: string;
  /** Codigo do municipio no IBGE */
  ibgeCode?: string;
  name: string;
  uf: string;
  center: LatLng;
  /** Poligono simplificado (anel externo) usado no geofencing */
  polygon: LatLng[];
  neighborhoods: Neighborhood[];
}

export interface StatusEvent {
  status: Status;
  at: string;
  note?: string;
}

export type PhotoStatus = 'pendente' | 'liberada' | 'recusada';

export interface Report {
  id: string;
  protocol: string;
  category: CategoryId;
  status: Status;
  lat: number;
  lng: number;
  municipalityId: string;
  neighborhood: string | null;
  /** Nome da rua (escolhido na busca ou a mais proxima do pino) */
  street: string | null;
  description: string;
  photoFarUrl: string | null;
  photoNearUrl: string | null;
  resolvedPhotoUrl: string | null;
  /** Analise das fotos do morador pelo gestor (null = relato sem foto) */
  photoStatus: PhotoStatus | null;
  photoRefusalReason: string | null;
  /** Denuncias "esta foto e impropria" ainda nao analisadas */
  photoReports: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  /** Apoios "Tambem vi isso" (nao inclui o relato original) */
  confirmations: number;
  lastConfirmationAt: string | null;
  validationsOk: number;
  validationsReopen: number;
  history: StatusEvent[];
}

/** Relato ainda nao enviado (pode estar na fila offline) */
export interface ReportDraft {
  protocol: string;
  category: CategoryId;
  lat: number;
  lng: number;
  municipalityId: string;
  neighborhood: string | null;
  /** Nome da rua (escolhido na busca ou a mais proxima do pino) */
  street: string | null;
  description: string;
  photoFar: Blob | null;
  photoNear: Blob | null;
  createdAt: string;
}
