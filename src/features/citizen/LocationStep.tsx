import * as L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui';
import { findMunicipality, nearestNeighborhood } from '../../lib/geo';
import { categoryIcon, createBaseMap } from '../../lib/leaflet';
import { getMunicipality, MUNICIPALITIES } from '../../lib/municipalities';
import type { CategoryId, LatLng, Municipality } from '../../types';

export interface LocationValue {
  point: LatLng;
  municipality: Municipality;
  neighborhood: string | null;
}

type GpsState = 'idle' | 'locating' | 'denied' | 'outside' | 'ok';

/** Passo 3 (RF04): GPS com pino confirmavel + geofencing municipal + escolha manual. */
export function LocationStep({
  category,
  value,
  onChange,
}: {
  category: CategoryId;
  value: LocationValue | null;
  onChange: (v: LocationValue | null) => void;
}) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [gps, setGps] = useState<GpsState>('idle');
  const [outside, setOutside] = useState(false);

  function place(p: LatLng, fly = true) {
    const m = findMunicipality(p);
    setOutside(!m);
    onChange(m ? { point: p, municipality: m, neighborhood: nearestNeighborhood(p, m)?.name ?? null } : null);
    const map = mapRef.current;
    if (!map) return;
    if (!markerRef.current) {
      markerRef.current = L.marker([p.lat, p.lng], { icon: categoryIcon({ category, status: 'recebido' }), draggable: true, autoPan: true })
        .addTo(map)
        .on('dragend', (e) => {
          const ll = (e.target as L.Marker).getLatLng();
          place({ lat: ll.lat, lng: ll.lng }, false);
        });
    } else {
      markerRef.current.setLatLng([p.lat, p.lng]);
    }
    if (fly) map.setView([p.lat, p.lng], 17);
  }

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const start = value?.point ?? MUNICIPALITIES[0].center;
    const map = createBaseMap(mapEl.current, [start.lat, start.lng], value ? 17 : 12);
    map.on('click', (e: L.LeafletMouseEvent) => place({ lat: e.latlng.lat, lng: e.latlng.lng }, false));
    mapRef.current = map;
    if (value) place(value.point, false);
    else locate();
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  function locate() {
    if (!('geolocation' in navigator)) {
      setGps('denied');
      return;
    }
    setGps('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        place(p);
        setGps(findMunicipality(p) ? 'ok' : 'outside');
      },
      () => setGps('denied'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }

  function chooseMunicipality(id: string) {
    const m = getMunicipality(id);
    if (!m) return;
    setGps('idle');
    place(m.center);
  }

  return (
    <div className="space-y-3">
      <div className="relative h-72 overflow-hidden rounded-3xl border border-outline/30">
        <div ref={mapEl} className="absolute inset-0" role="region" aria-label="Mapa para confirmar a localização" />
      </div>
      <p className="text-muted">Toque no mapa ou arraste o pino até o local exato.</p>

      <div aria-live="polite">
        {gps === 'locating' && <p className="font-medium">📡 Buscando sua localização…</p>}
        {gps === 'denied' && <p className="font-medium text-warning">Não conseguimos usar o GPS. Escolha a cidade abaixo e marque no mapa.</p>}
        {outside && (
          <p role="alert" className="rounded-2xl bg-danger/10 p-3 font-medium text-danger">
            Este ponto fica fora das cidades atendidas pelo Sinaliza. Escolha uma cidade da lista.
          </p>
        )}
        {value && !outside && (
          <p className="rounded-2xl bg-primary-container p-3 font-medium text-primary-dark">
            📍 Está certo? {value.neighborhood ? `Perto do bairro ${value.neighborhood}, ` : ''}
            {value.municipality.name} – {value.municipality.uf}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={locate} disabled={gps === 'locating'}>
          <span aria-hidden="true">🎯</span> Usar minha localização
        </Button>
        <label className="sr-only" htmlFor="municipio">Escolher cidade</label>
        <select
          id="municipio"
          className="min-h-12 rounded-full border border-outline/50 bg-surface px-4 text-base"
          value={value?.municipality.id ?? ''}
          onChange={(e) => chooseMunicipality(e.target.value)}
        >
          <option value="" disabled>Escolher cidade…</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m.id} value={m.id}>{m.name} – {m.uf}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
