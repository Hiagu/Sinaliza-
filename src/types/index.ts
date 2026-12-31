export type CategoryId = 'buraco' | 'iluminacao' | 'lixo' | 'acessibilidade' | 'dengue' | 'outro';

export type Status = 'recebido' | 'em_analise' | 'resolvido';

export interface Category {
  id: CategoryId;
  label: string;
  /** Pictograma (nunca dependemos so da cor — RNF04) */
  icon: string;
  /** Cor de destaque com contraste AA sobre branco */
  color: string;
  hint: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Neighborhood {
  name: string;
  center: LatLng;
  /** Peso de equidade (0–30): bairros com menor acesso digital recebem mais */
  equityWeight: number;
}

export interface Municipality {
  id: string;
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

export interface Report {
  id: string;
  protocol: string;
  category: CategoryId;
  status: Status;
  lat: number;
  lng: number;
  municipalityId: string;
  neighborhood: string | null;
  description: string;
  photoFarUrl: string | null;
  photoNearUrl: string | null;
  resolvedPhotoUrl: string | null;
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
  description: string;
  photoFar: Blob | null;
  photoNear: Blob | null;
  createdAt: string;
}
