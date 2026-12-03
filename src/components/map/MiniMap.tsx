import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, GeoJSON, Tooltip, Polyline } from 'react-leaflet';
import { loadBoundaries, type BoundaryFC } from '@/services/geo';

export const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Confini <a href="https://www.istat.it/">ISTAT</a>';

/**
 * Mappa compatta: evidenzia il confine ufficiale del Comune e, se presenti, punti verificati.
 * Se il luogo non ha coordinate verificate, viene mostrato solo il territorio comunale.
 */
export function MiniMap({
  center,
  highlightIstat,
  points = [],
  path,
  zoom = 12,
  height = 260,
}: {
  center: [number, number];
  highlightIstat?: string | null;
  points?: { lat: number; lng: number; label: string }[];
  path?: [number, number][];
  zoom?: number;
  height?: number;
}) {
  const [fc, setFc] = useState<BoundaryFC | null>(null);
  useEffect(() => {
    loadBoundaries().then(setFc).catch(() => setFc(null));
  }, []);
  const feature = fc && highlightIstat ? { ...fc, features: fc.features.filter((f) => f.properties.istat === highlightIstat) } : null;
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200" style={{ height }}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer url={OSM_TILES} attribution={OSM_ATTR} />
        {feature && <GeoJSON key={highlightIstat} data={feature} style={{ color: '#1fa8ff', weight: 2, fillColor: '#1fa8ff', fillOpacity: 0.08 }} />}
        {path && <Polyline positions={path} pathOptions={{ color: '#d1a033', weight: 3, dashArray: '6 8' }} />}
        {points.map((p, i) => (
          <CircleMarker key={i} center={[p.lat, p.lng]} radius={8} pathOptions={{ color: '#fff', weight: 2, fillColor: '#0a1430', fillOpacity: 1 }}>
            <Tooltip>{p.label}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
