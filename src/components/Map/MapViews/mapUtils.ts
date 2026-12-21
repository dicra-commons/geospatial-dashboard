/* eslint-disable @typescript-eslint/no-explicit-any */
import type * as maplibregl from 'maplibre-gl';
export function parseCentroid(value: unknown): [number, number] | null {
  if (
    typeof value !== 'string' ||
    !value.startsWith('[') ||
    !value.endsWith(']')
  ) {
    return null;
  }

  let normalized = value.trim();

  // Convert "[x y]" to "[x,y]"
  if (!normalized.includes(',') && normalized.includes(' ')) {
    normalized = normalized.replace(/\s+/, ',');
  }

  try {
    const parsed = JSON.parse(normalized);

    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      typeof parsed[0] === 'number' &&
      typeof parsed[1] === 'number'
    ) {
      return parsed as [number, number];
    }
  } catch (err) {
    console.warn('Invalid centroid format:', err);
  }

  return null;
}

export function createGeoJSON(selectedFeature: any) {
  if (!selectedFeature) return null;

  const centroid = parseCentroid(selectedFeature?.properties?.centroid);

  return {
    type: 'FeatureCollection',
    name: 'GeojsonData',
    features: [
      {
        type: 'Feature',
        properties: {
          centroid: centroid,
        },
        geometry: selectedFeature.geometry || {
          type: 'Polygon',
          coordinates: [],
        },
      },
    ],
  };
}

export function getGeometryBounds(
  geometry: GeoJSON.Geometry | null | undefined,
): [[number, number], [number, number]] {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const processCoords = (coords: unknown): void => {
    if (!coords || !Array.isArray(coords)) return;
    if (typeof coords[0] === 'number') {
      const [lng, lat] = coords as [number, number];
      if (typeof lng === 'number' && typeof lat === 'number') {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    } else {
      (coords as unknown[]).forEach(processCoords);
    }
  };

  processCoords((geometry as { coordinates?: unknown })?.coordinates);

  if (minLng === Infinity || minLat === Infinity) {
    return [
      [70, 15],
      [90, 25],
    ];
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

export function zoomToFeature(
  map: maplibregl.Map,
  geometry: GeoJSON.Geometry | null | undefined,
  centroidProp?: unknown,
) {
  if (!map) return;
  const bounds = getGeometryBounds(geometry);
  if (bounds[0][0] !== 70 || bounds[0][1] !== 15) {
    try {
      map.fitBounds(bounds, {
        padding: 50,
        animate: true,
        duration: 1500,
        maxZoom: 8,
      });
    } catch (e) {
      console.warn('Failed to fit bounds to feature:', e);
    }
  } else if (centroidProp) {
    const centroid = parseCentroid(centroidProp);
    if (centroid) {
      try {
        map.flyTo({
          center: centroid,
          zoom: 9,
          essential: true,
          duration: 1500,
        });
      } catch (e) {
        console.warn('Failed to fly to centroid:', e);
      }
    }
  }
}
