import type { Report } from '../types';

export function makeReport(over: Partial<Report> = {}): Report {
  return {
    id: 'r1', protocol: 'SNZ-AAAA-BBBB', category: 'buraco', status: 'recebido',
    lat: -4.27691, lng: -41.77823, municipalityId: 'piripiri', neighborhood: 'Centro', street: null, description: '',
    photoFarUrl: null, photoNearUrl: null, resolvedPhotoUrl: null, photoStatus: null, photoRefusalReason: null, photoReports: 0,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), resolvedAt: null,
    confirmations: 0, lastConfirmationAt: null, validationsOk: 0, validationsReopen: 0, history: [],
    ...over,
  };
}
