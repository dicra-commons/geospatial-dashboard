import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { LngLatBounds } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

type MiniMapProps = {
  feature?: GeoJSON.Feature | GeoJSON.FeatureCollection | null;
};

export default function MiniMap({ feature }: MiniMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || !feature) return;

    // Destroy old map instance
    if (mapInstance.current) {
      mapInstance.current.remove();
    }

    const emptyStyle: maplibregl.StyleSpecification = {
      version: 8,
      name: 'empty',
      sources: {},
      layers: [],
    };

    const map = new maplibregl.Map({
      container: mapRef.current,
      style: emptyStyle,
      interactive: false,
      attributionControl: false,
      zoom: 5,
      center: [0, 0],
    });

    mapInstance.current = map;

    const featureData =
      feature.type === 'FeatureCollection' ? feature.features[0] : feature;

    if (!featureData) return;

    // FIT BOUNDS
    const bounds = new LngLatBounds();
    const geom = featureData.geometry;

    if (geom.type === 'Polygon') {
      geom.coordinates[0].forEach(([lng, lat]) => bounds.extend([lng, lat]));
    } else if (geom.type === 'MultiPolygon') {
      geom.coordinates.forEach((poly) =>
        poly[0].forEach(([lng, lat]) => bounds.extend([lng, lat]))
      );
    } else {
      const processCoords = (coords: any[]) => {
        if (!coords || !Array.isArray(coords)) return;
        if (typeof coords[0] === 'number') {
          bounds.extend(coords as [number, number]);
        } else {
          coords.forEach(processCoords);
        }
      };
      processCoords((geom as any).coordinates);
    }

    let resizeObserver: ResizeObserver | null = null;

    map.on('load', () => {
      map.addSource('mini', {
        type: 'geojson',
        data: featureData,
      });

      // FILL
      map.addLayer({
        id: 'mini-fill',
        type: 'fill',
        source: 'mini',
        paint: {
          'fill-color': '#C47B55',
          'fill-opacity': 0.7,
        },
      });

      // OUTLINE
      map.addLayer({
        id: 'mini-line',
        type: 'line',
        source: 'mini',
        paint: {
          'line-color': '#8B8073',
          'line-width': 1,
        },
      });

      // Initial fit bounds with safe padding
      map.fitBounds(bounds, {
        padding: 15,
        duration: 0,
      });

      // ResizeObserver handles size changes as the parent sidebar panel slides open
      if (mapRef.current) {
        resizeObserver = new ResizeObserver(() => {
          map.resize();
          if (!bounds.isEmpty()) {
            map.fitBounds(bounds, {
              padding: 15,
              duration: 0,
            });
          }
        });
        resizeObserver.observe(mapRef.current);
      }
    });

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      map.remove();
      mapInstance.current = null;
    };
  }, [feature]);

  return (
    <div
      ref={mapRef}
      style={{
        width: 120,
        height: 80,
        borderRadius: 8,
        overflow: 'hidden',
      }}
    />
  );
}
