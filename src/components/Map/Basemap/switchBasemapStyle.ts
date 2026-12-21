import * as maplibregl from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import LIGHT_BASEMAP_STYLE from './basemap-grey';
import DARK_BASEMAP_STYLE from './basemap-dark';

let pmtilesRegistered = false;
export function ensurePmtilesProtocol() {
  if (pmtilesRegistered) return;
  try {
    const pm = new Protocol();
    maplibregl.addProtocol('pmtiles', pm.tile);
    pmtilesRegistered = true;
  } catch (err) {
    console.warn('pmtiles protocol registration failed:', err);
  }
}

// Auto-register on load
ensurePmtilesProtocol();

export const MAP_MAX_BOUNDS: [[number, number], [number, number]] = [
  [37.617188, -3.689055],
  [124.453125, 44.713308],
];

export { LIGHT_BASEMAP_STYLE, DARK_BASEMAP_STYLE };

const BASEMAP_LAYER_IDS = new Set([
  ...(LIGHT_BASEMAP_STYLE.layers || []).map((l: { id: string }) => l.id),
  ...(DARK_BASEMAP_STYLE.layers || []).map((l: { id: string }) => l.id),
]);
const BASEMAP_SOURCE_IDS = new Set([
  ...Object.keys(LIGHT_BASEMAP_STYLE.sources || {}),
  ...Object.keys(DARK_BASEMAP_STYLE.sources || {}),
]);

export function switchBasemapStyle(map: maplibregl.Map, isDark: boolean) {
  if (!map) return;
  try {
    ensurePmtilesProtocol();
    const targetStyle = isDark ? DARK_BASEMAP_STYLE : LIGHT_BASEMAP_STYLE;

    // If style hasn't loaded yet, defer switching until styledata/load
    if (!map.isStyleLoaded()) {
      map.once('styledata', () => {
        switchBasemapStyle(map, isDark);
      });
      return;
    }

    const currentStyle = map.getStyle();

    if (!currentStyle) {
      map.setStyle(targetStyle as any);
      map.setMaxBounds(MAP_MAX_BOUNDS);
      return;
    }

    // Extract custom (non-basemap) sources
    const customSources: Record<string, any> = {};
    if (currentStyle.sources) {
      Object.keys(currentStyle.sources).forEach((sourceId) => {
        if (!BASEMAP_SOURCE_IDS.has(sourceId)) {
          customSources[sourceId] = currentStyle.sources[sourceId];
        }
      });
    }

    // Extract custom (non-basemap) layers
    const customLayers = (currentStyle.layers || []).filter(
      (layer: any) => !BASEMAP_LAYER_IDS.has(layer.id),
    );

    // Merge target basemap style with custom sources and layers
    const mergedStyle = {
      ...targetStyle,
      sources: {
        ...targetStyle.sources,
        ...customSources,
      },
      layers: [...(targetStyle.layers || []), ...customLayers],
    };

    map.setStyle(mergedStyle as any);
    map.setMaxBounds(MAP_MAX_BOUNDS);
  } catch (err) {
    console.warn('Error switching basemap style:', err);
  }
}
