import * as L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { LoadingIndicator } from '../../components/m3/Progress';
import { SelectField } from '../../components/m3/TextField';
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
    onChange(
      m
        ? {
            point: p,
            municipality: m,
            neighborhood: nearestNeighborhood(p, m)?.name ?? null,
          }
        : null,
    );
    const map = mapRef.current;
    if (!map) return;
    if (!markerRef.current) {
      markerRef.current = L.marker([p.lat, p.lng], {
        icon: categoryIcon({ category, status: 'recebido' }),
        draggable: true,
        autoPan: true,
      })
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
    <div className="space-y-4">
      <div className="relative h-[clamp(220px,38dvh,360px)] overflow-hidden rounded-corner-xl">
        <div ref={mapEl} className="absolute inset-0" role="region" aria-label="Mapa para confirmar a localização" />
      </div>
      <p className="type-body-large text-on-surface-variant">Toque no mapa ou arraste o pino até o local exato.</p>

      <div aria-live="polite" className="space-y-2">
        {gps === 'locating' && <LoadingIndicator inline label="Buscando sua localização…" />}
        {gps === 'denied' && (
          <p className="flex gap-3 rounded-corner-lg bg-surface-container-high p-4 type-body-large">
            <Icon name="info" className="text-on-surface-variant" />
            Não conseguimos usar o GPS. Escolha a cidade abaixo e marque no mapa.
          </p>
        )}
        {outside && (
          <p role="alert" className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
            <Icon name="warning" />
            Este ponto fica fora das cidades atendidas pelo Sinaliza. Escolha uma cidade da lista.
          </p>
        )}
        {value && !outside && (
          <p className="flex gap-3 rounded-corner-lg bg-primary-container p-4 type-body-large text-on-primary-container">
            <Icon name="location_on" />
            <span>
              <strong className="type-body-large-emphasized">Está certo?</strong> {value.neighborhood ? `Perto do bairro ${value.neighborhood}, ` : ''}
              {value.municipality.name} – {value.municipality.uf}
            </span>
          </p>
        )}
      </div>

      <Button variant="tonal" size="m" fullWidth icon="my_location" onClick={locate} disabled={gps === 'locating'}>
        Usar minha localização
      </Button>
      <SelectField label="Ou escolha a cidade" value={value?.municipality.id ?? ''} onChange={(e) => chooseMunicipality(e.target.value)}>
        <option value="" disabled>
          Escolher cidade…
        </option>
        {MUNICIPALITIES.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} – {m.uf}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
