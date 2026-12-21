// The globe. MapLibre GL JS with Natural Earth country shapes (public domain), no tile server.
import maplibregl, { type Map as MLMap, type StyleSpecification, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type * as GeoJSON from 'geojson';
import { greatCircle, distanceKm } from '../../shared/score';
import { ballSvg } from './icons';

const C = { sea: '#dfe5e1', land: '#f6f1e6', border: '#cdc3ae', coast: '#bfb49c', grid: 'rgba(26,30,25,0.06)', line: '#1a1e19' };

function graticule() {
  const f: GeoJSON.Feature[] = [];
  for (let lon = -180; lon < 180; lon += 30) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: Array.from({ length: 37 }, (_, i) => [lon, -90 + i * 5]) } });
  for (let lat = -60; lat <= 60; lat += 30) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, lat]) } });
  return { type: 'FeatureCollection', features: f } as GeoJSON.FeatureCollection;
}

const style: StyleSpecification = {
  version: 8,
  projection: { type: 'globe' },
  sky: { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.55, 4, 0.15, 6, 0] , 'sky-color': '#f4efe4', 'horizon-color': '#f4efe4', 'fog-color': '#efe9dc' } as any,
  sources: {
    world: { type: 'geojson', data: '/data/world.json', attribution: 'Map: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>' },
    grid: { type: 'geojson', data: graticule() },
    miss: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  },
  layers: [
    { id: 'sea', type: 'background', paint: { 'background-color': C.sea } },
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': C.grid, 'line-width': 1 } },
    { id: 'land', type: 'fill', source: 'world', paint: { 'fill-color': C.land, 'fill-antialias': true } },
    { id: 'borders', type: 'line', source: 'world', paint: { 'line-color': C.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.4, 5, 1.1] } },
    { id: 'miss', type: 'line', source: 'miss', layout: { 'line-cap': 'round' }, paint: { 'line-color': C.line, 'line-width': 1.6, 'line-dasharray': [1.2, 2.2], 'line-opacity': 0.75 } },
  ],
};

export interface GameMap {
  map: MLMap;
  ready: Promise<void>;
  onTap(cb: ((lngLat: { lat: number; lon: number }) => void) | null): void;
  spin(on: boolean): void;
  overview(): void;
  layout(home: boolean): void;
  reveal(guess: { lat: number; lon: number }, answer: { lat: number; lon: number }, padding: { top: number; bottom: number; right?: number }): void;
  clear(): void;
  zoomBy(d: number): void;
}

const overviewZoom = () => Math.log2(Math.min(innerWidth * (innerWidth >= 900 || innerHeight < 520 ? 0.5 : 0.92), innerHeight * 0.85) / 260) + 0.6;

export function createMap(el: HTMLElement): GameMap {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = innerWidth >= 900;
  const map = new maplibregl.Map({
    container: el,
    style,
    center: [wide ? 40 : 72, 15],
    zoom: overviewZoom(),
    minZoom: 0.6,
    maxZoom: 9,
    attributionControl: { compact: true },
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    renderWorldCopies: false,
    fadeDuration: 0,
  });
  map.touchZoomRotate.disableRotation();
  // On wide screens the home card sits on the left, so centre the globe in the space that's left.
  let homeLayout = true;
  const fitPadding = () => map.setPadding(!homeLayout ? { left: 0, right: 0, top: 0, bottom: 0 } : innerHeight < 520 && innerWidth > innerHeight ? { left: innerWidth * 0.5, right: 0, top: 40, bottom: 0 } : { left: innerWidth >= 900 ? Math.min(620, innerWidth * 0.42) : 0, right: 0, top: 0, bottom: innerWidth < 900 ? Math.min(260, innerHeight * 0.3) : 0 });
  fitPadding();
  addEventListener('resize', fitPadding);
  map.keyboard.disableRotation();
  let tapCb: ((p: { lat: number; lon: number }) => void) | null = null;
  map.on('click', (e) => tapCb?.({ lat: e.lngLat.lat, lon: ((e.lngLat.lng + 540) % 360) - 180 }));
  const ready = new Promise<void>((r) => map.once('load', () => r()));

  let spinning = false;
  let raf = 0;
  let last = 0;
  const step = (t: number) => {
    if (!spinning) return;
    if (last && !map.isMoving()) {
      const c = map.getCenter();
      map.setCenter([c.lng + ((t - last) / 1000) * 3.2, c.lat]);
    }
    last = t;
    raf = requestAnimationFrame(step);
  };
  // Stop the spin as soon as someone grabs the globe.
  for (const ev of ['mousedown', 'touchstart', 'wheel'] as const) map.on(ev, () => api.spin(false));

  const markers: Marker[] = [];
  const api: GameMap = {
    map,
    ready,
    onTap(cb) { tapCb = cb; map.getCanvas().style.cursor = cb ? 'crosshair' : ''; },
    spin(on) {
      if (reduce) on = false;
      if (on === spinning) return;
      spinning = on; last = 0; cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(step);
    },
    layout(home) { homeLayout = home; fitPadding(); },
    overview() {
      const c = map.getCenter();
      map.easeTo({ center: [c.lng, 15], zoom: overviewZoom(), duration: reduce ? 0 : 900 });
    },
    reveal(guess, answer, padding) {
      // MapLibre positions markers with a transform, so the pop-in animation lives on an inner element.
      const gEl = document.createElement('div');
      gEl.className = 'mk-guess';
      gEl.innerHTML = '<div></div>';
      const aEl = document.createElement('div');
      aEl.className = 'mk-answer';
      aEl.innerHTML = ballSvg;
      const g = new Marker({ element: gEl }).setLngLat([guess.lon, guess.lat]).addTo(map);
      const a = new Marker({ element: aEl }).setLngLat([answer.lon, answer.lat]).addTo(map);
      markers.push(g, a);
      const line = greatCircle([guess.lon, guess.lat], [answer.lon, answer.lat]);
      (map.getSource('miss') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } });
      const wrap = (lon: number) => ((lon + 540) % 360) - 180;
      const mid = line[Math.floor(line.length / 2)];
      const km = distanceKm(guess.lat, guess.lon, answer.lat, answer.lon);
      // Zoom so the whole miss fits; on a globe this is close enough without bounds maths,
      // which breaks for lines that cross the date line.
      const usable = Math.max(200, Math.min(innerWidth - 80 - (padding.right ?? 0), innerHeight - padding.top - padding.bottom));
      const zoom = Math.max(0.6, Math.min(6, Math.log2((usable / 512) * (40075 / Math.max(km * 1.35, 60)))));
      const offset: [number, number] = [-(padding.right ?? 0) / 2, (padding.top - padding.bottom) / 2];
      try {
        map.flyTo({ center: [wrap(mid[0]), mid[1]], zoom, offset, duration: reduce ? 0 : 1300, essential: true });
      } catch {
        map.jumpTo({ center: [wrap(answer.lon), answer.lat] });
      }
    },
    clear() {
      markers.splice(0).forEach((m) => m.remove());
      (map.getSource('miss') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [] });
    },
    zoomBy(d) { map.easeTo({ zoom: map.getZoom() + d, duration: reduce ? 0 : 300 }); },
  };
  return api;
}
