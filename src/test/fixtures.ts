import type { Report } from '../types';

export function makeReport(over: Partial<Report> = {}): Report {
  return {
    id: 'r1', protocol: 'SNZ-AAAA-BBBB', category: 'buraco', status: 'recebido',
    lat: -5.0892, lng: -42.8019, municipalityId: 'teresina', neighborhood: 'Centro', description: '',
    photoFarUrl: null, photoNearUrl: null, resolvedPhotoUrl: null,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), resolvedAt: null,
    confirmations: 0, lastConfirmationAt: null, validationsOk: 0, validationsReopen: 0, history: [],
    ...over,
  };
}
