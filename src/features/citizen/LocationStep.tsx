import * as L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/m3/Button';
import { LoadingIndicator } from '../../components/m3/Progress';
import { TextField } from '../../components/m3/TextField';
import { findMunicipality, nearestNeighborhood } from '../../lib/geo';
import { categoryIcon, createBaseMap, destroyMap } from '../../lib/leaflet';
import { MUNICIPALITIES } from '../../lib/municipalities';
import { nearestStreet, placeLabel, searchStreets, type Street } from '../../lib/place';
import type { CategoryId, LatLng, Municipality } from '../../types';

export interface LocationValue {
  point: LatLng;
  municipality: Municipality;
  neighborhood: string | null;
  street: string | null;
}

type GpsState = 'idle' | 'locating' | 'denied' | 'outside' | 'ok';

/** Passo 3 (RF04): GPS ou busca de rua, pino confirmavel e geofencing municipal. */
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
  const searchEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [gps, setGps] = useState<GpsState>('idle');
  const [outside, setOutside] = useState(false);
  const [streetQuery, setStreetQuery] = useState('');
  const suggestions = searchStreets(streetQuery);

  /** Marca o ponto; rua e bairro vem da rua escolhida ou da rua mais proxima do pino. */
  function place(p: LatLng, fly = true, chosen?: Street) {
    const m = findMunicipality(p);
    setOutside(!m);
    const street = chosen ?? nearestStreet(p);
    onChange(
      m
        ? {
            point: p,
            municipality: m,
            neighborhood: chosen?.neighborhood ?? nearestNeighborhood(p, m)?.name ?? street?.neighborhood ?? null,
            street: street?.name ?? null,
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
    const map = createBaseMap(mapEl.current, [start.lat, start.lng], value ? 17 : 14);
    map.on('click', (e: L.LeafletMouseEvent) => place({ lat: e.latlng.lat, lng: e.latlng.lng }, false));
    mapRef.current = map;
    if (value) place(value.point, false);
    else locate();
    return () => {
      destroyMap(map);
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

  function chooseStreet(s: Street) {
    setGps('idle');
    setStreetQuery('');
    place({ lat: s.lat, lng: s.lng }, true, s);
    // Traz o mapa de volta para a tela, com o pino visivel no centro
    mapEl.current?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  return (
    <div className="space-y-4">
      {/* Busca antes do mapa: no celular o teclado ocupa metade da tela, e as ruas sugeridas
          precisam aparecer logo abaixo do campo, nunca atras do botao fixo do rodape */}
      <div ref={searchEl} className="scroll-mt-32">
        <TextField
          onFocus={() => searchEl.current?.scrollIntoView({ block: 'start', behavior: 'auto' })}
          label="Pesquise a rua"
          leadingIcon="search"
          value={streetQuery}
          onChange={(e) => setStreetQuery(e.target.value)}
          placeholder="Ex.: Pádua Mendes"
          autoComplete="off"
          supportingText={streetQuery.trim().length >= 2 && !suggestions.length ? 'Nenhuma rua encontrada. Toque no mapa para marcar o local.' : undefined}
        />
        {suggestions.length > 0 && (
          <ul aria-label="Ruas encontradas" className="mt-2 max-h-[min(18rem,40dvh)] overflow-y-auto overscroll-contain rounded-corner-lg bg-surface-container">
            {suggestions.map((s) => (
              <li key={s.name}>
                <button
                  type="button"
                  onClick={() => chooseStreet(s)}
                  className="state-layer flex min-h-14 w-full items-center gap-4 px-4 py-2 text-left"
                >
                  <Icon name="location_on" className="text-on-surface-variant" />
                  <span>
                    <span className="block type-body-large text-on-surface">{s.name}</span>
                    {s.neighborhood && <span className="block type-body-large text-on-surface-variant">Bairro {s.neighborhood}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="relative h-[clamp(220px,38dvh,360px)] overflow-hidden rounded-corner-xl">
        <div ref={mapEl} className="absolute inset-0" role="region" aria-label="Mapa para marcar o local" />
      </div>
      <p className="type-body-large text-on-surface-variant">Toque no mapa ou arraste o pino até o local exato.</p>

      <div aria-live="polite" className="space-y-2">
        {gps === 'locating' && <LoadingIndicator inline label="Buscando sua localização…" />}
        {gps === 'denied' && (
          <p className="flex gap-3 rounded-corner-lg bg-surface-container-high p-4 type-body-large">
            <Icon name="info" className="text-on-surface-variant" />
            Não conseguimos usar o GPS. Pesquise a rua no campo acima ou toque no mapa.
          </p>
        )}
        {outside && (
          <p role="alert" className="flex gap-3 rounded-corner-lg bg-error-container p-4 type-body-large text-on-error-container">
            <Icon name="warning" />
            Este ponto fica fora de {MUNICIPALITIES[0].name}. Pesquise a rua acima ou toque no mapa dentro da cidade.
          </p>
        )}
        {value && !outside && (
          <p className="flex gap-3 rounded-corner-lg bg-primary-container p-4 type-body-large text-on-primary-container">
            <Icon name="location_on" />
            <span>
              <strong className="type-body-large-emphasized">Está certo?</strong> {placeLabel(value)}. {value.municipality.name} – {value.municipality.uf}
            </span>
          </p>
        )}
      </div>

      <Button variant="tonal" size="m" fullWidth icon="my_location" onClick={locate} disabled={gps === 'locating'}>
        Usar minha localização
      </Button>
    </div>
  );
}
