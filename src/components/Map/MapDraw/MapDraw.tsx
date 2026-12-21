/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
'use client';

import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol, PMTiles } from 'pmtiles';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import './MapDraw.css';

import {
  getCropFireLatestPoint,
  getAvailableDatesForLayers,
  getLayerPercentage,
  getLULCPercentage,
  getVectorURL,
  getAvailableLayersForCompare,
} from '@/api/ApiService';
import { decryptJose } from '@/utils/decrypt';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { useDispatch, useSelector } from 'react-redux';

import {
  setIsDrawerOpen,
  setIsLeftPanelOpen,
  setZStatForCustomShape,
  selectBoundaryFormat,
} from '@/redux/slices/drawerSlice';

// UI
import { Button } from '@/components/ui/button';
import { Pencil, Trash, RefreshCw, MapPin } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { percentageLayers } from '@/utils/layerPercentageTransform';
import {
  setAreaOfShapeInCustomBoundary,
  setCustomShapeGeojson,
  selectSelectedOsmLocation,
  selectDateFromLayerPanel,
} from '@/redux/slices/unsavedSlices';
import toast from 'react-hot-toast';
import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import { getLocDetails } from '../Config';
import geojsonArea from '@mapbox/geojson-area';
import { useTheme } from '@/hooks/use-theme';
import { getStateBounds } from '../bbox';
import { cleanDate } from '@/utils/formatters';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point as turfPointHelper } from '@turf/helpers';
import { parseCentroid } from '../MapViews/mapUtils';

const convertCoordinateTo3857 = (coord: [number, number]): [number, number] => {
  const lng = coord[0];
  const lat = coord[1];
  const r = 6378137;
  const x = ((lng * Math.PI) / 180) * r;
  const latRad =
    (Math.max(-85.05112878, Math.min(85.05112878, lat)) * Math.PI) / 180;
  const y = Math.log(Math.tan(Math.PI / 4 + latRad / 2)) * r;
  return [x, y];
};

const projectGeometryTo3857 = (geometry: any): any => {
  if (!geometry) return null;
  if (geometry.type === 'Polygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((ring: [number, number][]) =>
        ring.map(convertCoordinateTo3857),
      ),
    };
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((polygon: [number, number][][]) =>
        polygon.map((ring: [number, number][]) =>
          ring.map(convertCoordinateTo3857),
        ),
      ),
    };
  }
  return geometry;
};

const sourceLayerCache: Record<string, string> = {};

async function fetchSourceLayerName(url: string): Promise<string | null> {
  if (sourceLayerCache[url]) return sourceLayerCache[url];

  try {
    const p = new PMTiles(url);
    const metadata = (await p.getMetadata()) as any;

    let vectorLayers: Array<{ id: string }> | undefined = metadata?.vector_layers;

    if (!vectorLayers && metadata?.json) {
      try {
        const parsed =
          typeof metadata.json === 'string'
            ? JSON.parse(metadata.json)
            : metadata.json;
        vectorLayers = parsed?.vector_layers;
      } catch { /* ignore parse errors */ }
    }

    if (vectorLayers && vectorLayers.length > 0) {
      const name = vectorLayers[0].id;
      sourceLayerCache[url] = name;
      return name;
    }

    if (metadata?.generator_options) {
      const match = (metadata.generator_options as string).match(/-l\s+(\S+)/);
      if (match) {
        sourceLayerCache[url] = match[1];
        return match[1];
      }
    }

    const rawFilename = url.split('/').pop()?.split('?')[0] ?? '';
    const stem = rawFilename.replace(/\.pmtiles$/i, '') || null;
    if (stem) {
      sourceLayerCache[url] = stem;
      return stem;
    }
  } catch (err) {
    console.error('fetchSourceLayerName: failed to read PMTiles metadata for', url, err);
  }

  return null;
}

import LIGHT_BASEMAP_STYLE from '../Basemap/basemap-grey';
import DARK_BASEMAP_STYLE from '../Basemap/basemap-dark';
import { BASEMAP_BOUNDS } from '../bbox';
import { switchBasemapStyle } from '../Basemap/switchBasemapStyle';

export default function MapDraw() {
  const { theme } = useTheme();

  const isDark = theme === 'dark';

  const dispatch = useDispatch();
  const reduxLayerDetails = useSelector(selectLayerDetails);

  const selectedBoundary = useSelector(selectBoundaryFormat);

  const [activeTool, setActiveTool] = useState<'draw' | 'delete' | null>(null);
  const [latestDateFromApi, setLatestDateFromApi] = useState(null);
  const [updatedGeometry, setUpdatedGeometry] = useState<any>(null);
  const [showRecalculate, setShowRecalculate] = useState(false);
  const [updatedFeature, setUpdatedFeature] = useState<any>(null);

  const dateSelected = useSelector(selectDateFromLayerPanel);
  const [vectorUrl, setVectorUrl] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // console.log(
  //   'updatedFeatuyre',
  //   updatedFeature,
  //   updatedGeometry,
  //   showRecalculate,
  // );

  const deleteTimeoutRef = useRef<any>(null);
  const drawRef = useRef<MapboxDraw | null>(null);
  const protocolRegistered = useRef(false);

  const regionSelectedID = useSelector(selectSelectedRegionId);
  const regionSelected = useSelector(selectSelectedRegion);
  const selectedOsmLocation = useSelector(selectSelectedOsmLocation);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  const [retryTrigger, setRetryTrigger] = useState(0);
  const [isVectorLayerError, setIsVectorLayerError] = useState(false);
  const apiRetryCountRef = useRef(0);
  const tileRetryCountRef = useRef(0);

  useEffect(() => {
    apiRetryCountRef.current = 0;
    tileRetryCountRef.current = 0;
    setIsVectorLayerError(false);
  }, [reduxLayerDetails?.layer_id, regionSelected, dateSelected]);

  useEffect(() => {
    if (isVectorLayerError) {
      setMessage('Error loading vector layer. Retrying...');
    } else {
      setMessage('Select the polygon icon to start drawing');
    }
  }, [isVectorLayerError]);

  const [centerLatLong, setCenterLatLong] = useState({
    lat: '',
    long: '',
  });

  const getDrawStyles = (isDark: boolean) => [
    {
      id: 'gl-draw-polygon-fill',
      type: 'fill',
      filter: ['all', ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
      paint: {
        'fill-color': '#E5872F',
        'fill-opacity': isDark ? 0.35 : 0.25,
      },
    },
    {
      id: 'gl-draw-polygon-stroke-active',
      type: 'line',
      filter: ['all', ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
      paint: {
        'line-color': isDark ? '#FFD6A5' : '#E5872F',
        'line-width': 2,
      },
    },
    {
      id: 'gl-draw-polygon-and-line-vertex-active',
      type: 'circle',
      filter: ['all', ['==', 'meta', 'vertex'], ['!=', 'mode', 'static']],
      paint: {
        'circle-radius': 5,
        'circle-color': isDark ? '#FFD6A5' : '#E5872F',
      },
    },
  ];

  useEffect(() => {
    if (!regionSelectedID) return;

    const locDetails = getLocDetails(regionSelectedID);
    // console.log('locDetails', locDetails);

    if (locDetails) {
      setCenterLatLong((prev) => ({
        ...prev,
        lat: locDetails.latnew,
        long: locDetails.longnew,
      }));
    }

    // fetchLayers.current(selectedStateId);
  }, [regionSelectedID]);

  // CRITICAL PATCH - STORE FRESH VALUES IN REFS
  const layerDetailsRef = useRef<any>(null);
  const latestDateRef = useRef<any>(null);

  // keep latest redux layerDetails in a ref
  useEffect(() => {
    layerDetailsRef.current = reduxLayerDetails;
  }, [reduxLayerDetails]);

  // keep latest date in a ref
  useEffect(() => {
    latestDateRef.current = latestDateFromApi;
  }, [latestDateFromApi]);

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [message, setMessage] = useState(
    'Select the polygon icon to start drawing',
  );

  const getButtonClasses = (isActive: boolean) =>
    `
      h-12 w-12 p-0 rounded-xl 
      backdrop-blur-xl bg-white/40 
      border shadow-xl
      flex items-center justify-center hover:cursor-pointer
      ${isActive ? 'border-black' : 'border-white/30 hover:bg-white/30'}
    `;

  // Fetch Latest Date
  const fetchLatestDate = async () => {
    // layer id must be present before calling
    if (!reduxLayerDetails?.layer_id) return;
    try {
      const isFire =
        reduxLayerDetails?.layer_name === 'FIRE EVENTS' ||
        reduxLayerDetails?.layer_id === 'fireevents';
      const boundaryLower = selectedBoundary?.toLowerCase();
      const res = await getAvailableDatesForLayers({
        state_name: regionSelected,
        layer_id: reduxLayerDetails.layer_id,
        layer_type: isFire
          ? 'point'
          : boundaryLower === 'district' || boundaryLower === 'custom'
            ? 'district'
            : 'subdistrict',
      });

      if (res?.status === 200 && res.data) {
        const decrypted = await decryptJose(res.data);
        if (decrypted?.latest_date) {
          setLatestDateFromApi(decrypted.latest_date);
        }
      }
    } catch (e) {
      // console.log('e', e);
    }
  };

  useEffect(() => {
    fetchLatestDate();
  }, [reduxLayerDetails?.id]);

  // Listen to OSM search location selection in Custom mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedOsmLocation) {
      // Clear marker if selectedOsmLocation becomes null
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }

      // Reset map view to state bounds
      if (regionSelected) {
        const bounds = getStateBounds(regionSelected);
        if (bounds) {
          try {
            map.fitBounds(
              [
                [bounds[0], bounds[1]],
                [bounds[2], bounds[3]],
              ],
              {
                padding: 50,
                animate: true,
                duration: 2000,
              },
            );
          } catch (e) {
            console.warn('Failed to zoom out on clearing search:', e);
          }
        }
      }
      return;
    }

    const lat = selectedOsmLocation.lat;
    const lng = selectedOsmLocation.lon;

    // FLY TO SELECTED POINT
    try {
      map.flyTo({
        center: [lng, lat],
        zoom: 12,
        essential: true,
      });
    } catch (err) {
      console.warn('Failed to fly to selected OSM location:', err);
    }

    // PLACE PIN MARKER
    const createMarkerElement = () => {
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const root = createRoot(el);
      root.render(
        <MapPin
          size={25}
          strokeWidth={2.2}
          className="text-red-700 drop-shadow-md"
        />,
      );
      return el;
    };

    if (markerRef.current) {
      markerRef.current.setLngLat([lng, lat]);
    } else {
      markerRef.current = new maplibregl.Marker({
        element: createMarkerElement(),
        anchor: 'bottom',
      })
        .setLngLat([lng, lat])
        .addTo(map);
    }
  }, [selectedOsmLocation]);

  // FETCH VECTOR URL
  useEffect(() => {
    if (!reduxLayerDetails?.layer_id || !regionSelected) return;
    if (dateSelected) return;
    if (reduxLayerDetails?.vector_status === false) return;

    let cancelled = false;

    (async () => {
      const payload = {
        layer_id: reduxLayerDetails.layer_id,
        admbound: 'district',
        state_name: regionSelected,
      };
      try {
        const res = await getVectorURL(payload);
        if (!cancelled && res?.status === 200 && res?.data?.code === 200 && res?.data?.vectorUrl) {
          setVectorUrl(res.data.vectorUrl);
          setIsVectorLayerError(false);
          apiRetryCountRef.current = 0;
          return;
        }
      } catch (err) {
        console.warn('MapDraw: Failed to fetch vector URL', err);
      }

      if (!cancelled) {
        setIsVectorLayerError(true);
        if (apiRetryCountRef.current < 5) {
          apiRetryCountRef.current += 1;
          console.log(`Retrying Vector API (no date): Attempt ${apiRetryCountRef.current}`);
          setTimeout(() => {
            if (!cancelled) {
              setRetryTrigger((prev) => prev + 1);
            }
          }, 3000);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reduxLayerDetails?.layer_id, regionSelected, dateSelected, retryTrigger]);

  useEffect(() => {
    if (!dateSelected || !reduxLayerDetails?.layer_id || !regionSelected) return;
    if (reduxLayerDetails?.vector_status === false) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await getAvailableLayersForCompare({
          date: cleanDate(dateSelected),
          layer_id: reduxLayerDetails.layer_id,
          layer_type: 'district',
          state_name: regionSelected,
        });
        if (!cancelled && res?.status === 200 && res.data) {
          const decrypted = await decryptJose(res.data);
          if (!cancelled) {
            if (decrypted?.compair_url) {
              setVectorUrl(decrypted.compair_url);
              setIsVectorLayerError(false);
              apiRetryCountRef.current = 0;
              return;
            }
          }
        }
      } catch (err) {
        console.warn('MapDraw: Failed to fetch compare layer by date', err);
      }

      if (!cancelled) {
        setIsVectorLayerError(true);
        if (apiRetryCountRef.current < 5) {
          apiRetryCountRef.current += 1;
          console.log(`Retrying Vector API (with date): Attempt ${apiRetryCountRef.current}`);
          setTimeout(() => {
            if (!cancelled) {
              setRetryTrigger((prev) => prev + 1);
            }
          }, 3000);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dateSelected, reduxLayerDetails?.layer_id, regionSelected, retryTrigger]);

  // LOAD TRANSPARENT VECTOR LAYER
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !vectorUrl) return;

    let cancelled = false;

    (async () => {
      const layerName = await fetchSourceLayerName(vectorUrl);
      if (!layerName || cancelled) return;

      try {
        if (map.getLayer('custom-vector-fill')) map.removeLayer('custom-vector-fill');
        if (map.getSource('customIndiaDistricts')) map.removeSource('customIndiaDistricts');

        map.addSource('customIndiaDistricts', {
          type: 'vector',
          url: `pmtiles://${vectorUrl}`,
        });

        map.addLayer({
          id: 'custom-vector-fill',
          type: 'fill',
          source: 'customIndiaDistricts',
          'source-layer': layerName,
          paint: {
            'fill-color': '#cccccc',
            'fill-opacity': 0, // completely transparent
          },
        });

        setIsVectorLayerError(false);
        tileRetryCountRef.current = 0;
        apiRetryCountRef.current = 0;
      } catch (err) {
        console.warn('MapDraw: Error adding transparent vector layer', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mapLoaded, vectorUrl]);

  // CLIENT-SIDE STATS AGGREGATION FROM VECTOR FEATURES
  const calculateStatsFromVectorLayer = (geometry: any, currentLayer: any) => {
    const map = mapRef.current;
    if (!map) return null;

    const layerName = currentLayer?.layer_name;
    const colorAttr = (() => {
      if (!currentLayer?.layer_id) return 'mean';
      if (['NDWI_DPPD', 'LAI_DPPD', 'NDVI_DPPD', 'LST_DPPD'].includes(layerName)) {
        return 'DPPD score';
      }
      if (['NO2_DPPD', 'DPPD'].includes(layerName)) return 'Slope Score';
      return 'mean';
    })();

    // Calculate geographical bounding box of the drawn geometry (Polygon / MultiPolygon)
    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    const processCoords = (coords: any[]) => {
      coords.forEach((coord) => {
        if (Array.isArray(coord[0])) {
          processCoords(coord);
        } else if (typeof coord[0] === 'number' && typeof coord[1] === 'number') {
          const lng = coord[0];
          const lat = coord[1];
          if (lng < minLng) minLng = lng;
          if (lng > maxLng) maxLng = lng;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        }
      });
    };

    if (geometry?.coordinates) {
      processCoords(geometry.coordinates);
    }

    const hasBbox = isFinite(minLng) && isFinite(maxLng) && isFinite(minLat) && isFinite(maxLat);

    let renderedFeatures: maplibregl.MapGeoJSONFeature[] = [];
    try {
      const layersToQuery = [];
      if (map.getLayer('district-fill')) layersToQuery.push('district-fill');
      if (map.getLayer('custom-vector-fill')) layersToQuery.push('custom-vector-fill');

      if (layersToQuery.length > 0) {
        if (hasBbox) {
          // Project geographical bounding box to screen pixel coordinates
          const p1 = map.project([minLng, minLat]);
          const p2 = map.project([maxLng, maxLat]);
          const pixelBbox: [maplibregl.PointLike, maplibregl.PointLike] = [
            [Math.min(p1.x, p2.x), Math.min(p1.y, p2.y)],
            [Math.max(p1.x, p2.x), Math.max(p1.y, p2.y)]
          ];
          renderedFeatures = map.queryRenderedFeatures(pixelBbox, {
            layers: layersToQuery,
          });
        } else {
          renderedFeatures = map.queryRenderedFeatures({
            layers: layersToQuery,
          });
        }
      }
    } catch (err) {
      console.warn('MapDraw: queryRenderedFeatures error', err);
    }

    const getFeatureCentroid = (f: any): [number, number] | null => {
      const rawCentroid = f.properties?.centroid;
      if (Array.isArray(rawCentroid) && rawCentroid.length === 2 && typeof rawCentroid[0] === 'number' && typeof rawCentroid[1] === 'number') {
        return rawCentroid as [number, number];
      }
      if (typeof rawCentroid === 'string') {
        return parseCentroid(rawCentroid);
      }
      return null;
    };

    const filterFeaturesByPolygon = (features: any[]) => {
      if (!hasBbox) return features;
      const polyCenter: [number, number] = [
        (minLng + maxLng) / 2,
        (minLat + maxLat) / 2,
      ];
      return features.filter((f) => {
        // Check if district centroid is inside the drawn polygon's bounding box
        const centroid = getFeatureCentroid(f);
        if (centroid) {
          const [lng, lat] = centroid;
          if (lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat) {
            return true;
          }
        }

        // Check if polygon center is inside the district's geometry
        if (f.geometry) {
          try {
            if (booleanPointInPolygon(turfPointHelper(polyCenter), f.geometry)) {
              return true;
            }
          } catch (err) { /* ignore */ }
        }

        return false;
      });
    };

    let featuresToUse = filterFeaturesByPolygon(renderedFeatures);

    if (featuresToUse.length === 0) {
      try {
        const mapLayer = (map.getLayer('district-fill') || map.getLayer('custom-vector-fill')) as any;
        const sourceLayer = mapLayer?.sourceLayer || mapLayer?.['source-layer'] || (vectorUrl ? sourceLayerCache[vectorUrl] : undefined);

        const sourcesToTry = ['indiaDistricts', 'customIndiaDistricts'];
        for (const sourceId of sourcesToTry) {
          if (map.getSource(sourceId)) {
            const sourceFeatures = map.querySourceFeatures(sourceId, {
              sourceLayer,
            });
            const filtered = filterFeaturesByPolygon(sourceFeatures);
            if (filtered.length > 0) {
              featuresToUse = filtered;
              break;
            }
          }
        }
      } catch (err) {
        console.warn('MapDraw: querySourceFeatures error', err);
      }
    }

    // Deduplicate features by administrative boundary uid
    const seenUids = new Set<any>();
    featuresToUse = featuresToUse.filter((f) => {
      const uid = f.properties?.uid || f.properties?.district_name || f.properties?.subdistrict_name || f.id;
      if (!uid) return true;
      if (seenUids.has(uid)) return false;
      seenUids.add(uid);
      return true;
    });

    if (featuresToUse.length === 0) {
      return null;
    }

    let min = Infinity;
    let max = -Infinity;
    let sumMean = 0;
    let sumMedian = 0;
    let validCount = 0;
    const aggregatedHistogram: Record<string, number> = {};

    featuresToUse.forEach((f) => {
      const fMin = f.properties?.min;
      const fMax = f.properties?.max;
      const fMean = f.properties?.[colorAttr] !== undefined
        ? f.properties[colorAttr]
        : f.properties?.mean;
      const fMedian = f.properties?.median;

      if (typeof fMin === 'number' && fMin < min) min = fMin;
      if (typeof fMax === 'number' && fMax > max) max = fMax;

      if (typeof fMean === 'number') {
        sumMean += fMean;
        validCount++;
      }
      if (typeof fMedian === 'number') {
        sumMedian += fMedian;
      }

      const fHistStr = f.properties?.histogram;
      if (fHistStr) {
        try {
          const histObj = JSON.parse(fHistStr);
          Object.entries(histObj).forEach(([rangeKey, countValue]) => {
            const count = Number(countValue);
            if (!isNaN(count)) {
              aggregatedHistogram[rangeKey] = (aggregatedHistogram[rangeKey] || 0) + count;
            }
          });
        } catch (err) {
          // ignore
        }
      }
    });

    const finalMin = min === Infinity ? 0 : min;
    const finalMax = max === -Infinity ? 0 : max;
    const finalMean = validCount > 0 ? sumMean / validCount : 0;
    const finalMedian = validCount > 0 ? sumMedian / validCount : 0;

    return {
      min: finalMin,
      max: finalMax,
      mean: finalMean,
      [colorAttr]: finalMean,
      median: finalMedian,
      histogram: JSON.stringify(aggregatedHistogram),
    };
  };

  const fallbackPercentageClasses: Record<string, Record<string, string>> = {
    'LULC': {
      '1': 'Water',
      '2': 'Trees',
      '4': 'Flooded Vegetation',
      '5': 'Crops',
      '7': 'Built Area',
      '8': 'Bare Ground',
      '9': 'Snow/Ice',
      '10': 'Clouds',
      '11': 'Rangeland'
    },
    'CROP INTENSITY': {
      '1': 'Single Crop',
      '2': 'Double Crop',
      '3': 'Triple Crop',
      '4': 'Other LULC'
    },
    'CROPLAND': {
      '1': 'Cropland',
      '2': 'Non-Cropland'
    },
    'CROP TYPE': {
      '2': 'Kharif crop',
      '3': 'Rabi crop',
      '4': 'Summer crop',
      '5': 'Double crop',
      '6': 'Triple crop',
      '7': 'Rice–Fallow',
      '8': 'Mixed crops',
      '1': 'Other LULC'
    },
    'CROP STRESS': {
      '1': 'No crop stress',
      '2': 'Mild stress',
      '3': 'Moderate stress',
      '4': 'Severe stress',
      '5': 'Cropland/cloud',
      '6': 'Water bodies',
      '7': 'Other LULC'
    },
    'FLOODED PADDY': {
      '1': 'Floodwater',
      '2': 'Paddy',
      '3': 'Paddy'
    }
  };

  const triggerFallback = (geometry: any, currentLayer: any, features: any[], isRecalculate = false) => {
    const layerNameUpper = String(currentLayer?.layer_name || '').trim().toUpperCase();
    const isPercentageOrLulc = ['CROP INTENSITY', 'CROPLAND', 'CROP TYPE', 'CROP STRESS', 'LULC', 'FLOODED PADDY'].includes(layerNameUpper) || currentLayer?.layer_id === 'cropland' || currentLayer?.layer_id === 'fldpaddy';

    let fallbackStats: any;
    if (isPercentageOrLulc) {
      const lookupKey = currentLayer?.layer_id === 'cropland' ? 'CROPLAND' : layerNameUpper;
      const classes = fallbackPercentageClasses[lookupKey] || {};
      const dataVal: Record<string, number> = {};
      Object.keys(classes).forEach(k => {
        dataVal[k] = 0;
      });
      fallbackStats = {
        code: 200,
        classes,
        data: {
          'no_date': dataVal
        },
        trend: {},
        isFallback: true
      };
    } else {
      const stats = calculateStatsFromVectorLayer(geometry, currentLayer);
      fallbackStats = stats
        ? { ...stats, isFallback: true }
        : { min: 0, max: 0, mean: 0, median: 0, histogram: '{}', isFallback: true };
    }

    dispatch(setZStatForCustomShape(fallbackStats));
    dispatch(
      setCustomShapeGeojson({
        type: 'FeatureCollection',
        features: features,
      }),
    );
    dispatch(setIsDrawerOpen(true));
    setMessage(isRecalculate ? 'Polygon updated' : 'Polygon created');
    if (isRecalculate) {
      setShowRecalculate(false);
    }
  };


  // MAP INITIALIZATION
  useEffect(() => {
    if (!mapContainer.current || !centerLatLong?.lat || !centerLatLong?.long)
      return;
    if (mapRef.current) return;

    if (!protocolRegistered.current) {
      try {
        const pm = new Protocol();
        maplibregl.setWorkerUrl(workerUrl);
        maplibregl.addProtocol('pmtiles', pm.tile);
        protocolRegistered.current = true;
      } catch (err) {
        console.warn('pmtiles protocol registration failed:', err);
      }
    }

    const isMobileView =
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 767px)').matches;

    mapRef.current = new maplibregl.Map({
      container: mapContainer.current,
      style: (isDark ? DARK_BASEMAP_STYLE : LIGHT_BASEMAP_STYLE) as any,
      center: [Number(centerLatLong?.long), Number(centerLatLong?.lat)],
      zoom: 8,
      minZoom: isMobileView ? 5 : 6,
      ...(isMobileView ? { maxZoom: 12 } : {}),
      maxBounds: BASEMAP_BOUNDS,
      attributionControl: { compact: true },
    });

    const map = mapRef.current;
    // maplibre-gl v6 types only permit its own event names; mapbox-gl-draw
    // emits draw.* through the same emitter.
    const mapDraw = map as unknown as {
      on(type: string, listener: (e: any) => void): void;
    };

    map.on('error', (e) => {
      const msg = (e.error?.message || '').toLowerCase();
      const isCustomTile404 = msg.includes('404') && (msg.includes('customindiadistricts') || msg.includes('indiadistricts') || msg.includes('pmtiles'));

      if (isCustomTile404) {
        setIsVectorLayerError(true);
        if (tileRetryCountRef.current < 5) {
          tileRetryCountRef.current += 1;
          console.log(`Vector tile load error (404). Retrying... Attempt ${tileRetryCountRef.current}`);
          setTimeout(() => {
            setRetryTrigger((prev) => prev + 1);
          }, 3000);
        }
      }
    });

    map.on('sourcedata', (e) => {
      if ((e.sourceId === 'customIndiaDistricts' || e.sourceId === 'indiaDistricts') && e.isSourceLoaded) {
        setIsVectorLayerError(false);
        tileRetryCountRef.current = 0;
        apiRetryCountRef.current = 0;
      }
    });

    const boundaryUrl =
      import.meta.env.VITE_REACT_INDIA_BOUNDARY_URL +
      '/parameters-v3/boundary/india_state_boundary.pmtiles';

    map.on('load', () => {
      setMapLoaded(true);
      try {
        if (!map.getSource('indiaBoundary')) {
          map.addSource('indiaBoundary', {
            type: 'vector',
            url: `pmtiles://${boundaryUrl}`,
          });
        }
        if (!map.getLayer('india-outline')) {
          map.addLayer({
            id: 'india-outline',
            type: 'line',
            source: 'indiaBoundary',
            'source-layer': 'zcta',
            paint: { 'line-color': '#d65522', 'line-width': 0.5 },
          });
        }
      } catch (err) {
        console.warn('Error loading India boundary:', err);
      }
    });

    // const draw = new MapboxDraw({
    //   displayControlsDefault: false,
    //   controls: { polygon: true, trash: true },
    // });

    drawRef.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: true, trash: true },
      styles: getDrawStyles(isDark),
    });

    map.addControl(drawRef.current, 'top-right');

    // DRAW MODE CHANGE
    mapDraw.on('draw.modechange', (e) => {
      if (e.mode === 'draw_polygon') {
        setMessage('Double click the last point to complete draw');
      } else {
        setMessage('Select the polygon icon to start drawing');
      }
    });

    // DRAW CREATE
    mapDraw.on('draw.create', async (e) => {
      setShowRecalculate(false);
      setUpdatedGeometry(null);
      setUpdatedFeature(null);
      dispatch(setIsLeftPanelOpen(false));
      const geometry = e.features?.[0]?.geometry;
      const currentLayer = layerDetailsRef.current;

      // Debug
      // console.log('currentLayer =', currentLayer);

      if (!geometry || !currentLayer) return;
      const projectedGeometry = projectGeometryTo3857(geometry);
      void projectedGeometry;

      // Normalize layer_name safely
      const layerKey = String(currentLayer.layer_name || '')
        .trim()
        .toLowerCase();

      const isPercentageLayer =
        percentageLayers.includes(layerKey.toUpperCase()) ||
        currentLayer?.layer_id === 'cropland';

      // console.log(
      //   'layerKey =',
      //   layerKey,
      //   'isPercentageLayer =',
      //   isPercentageLayer
      // );
      if (geometry && geometry.type === 'Polygon') {
        const area = geojsonArea.geometry(geometry) / 1_000_000;
        // console.log('sq km):', area.toFixed(2));

        dispatch(setAreaOfShapeInCustomBoundary(area));
      }
      try {
        if (currentLayer?.layer_name === 'FIRE EVENTS') {
          // All payload fields must be present
          if (!currentLayer.layer_id || !geometry || !regionSelected) {
            toast.error('Missing required data to fetch fire events.');
            return;
          }

          let formattedDate = latestDateRef.current;
          if (formattedDate && typeof formattedDate === 'string') {
            const clean = formattedDate.trim();
            const parts = clean.split(/[-/]/);
            if (parts.length === 3) {
              if (parts[2].length === 4) {
                // DD-MM-YYYY -> YYYY-MM-DD
                formattedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
              } else if (parts[0].length === 4) {
                // YYYY-MM-DD -> YYYY-MM-DD
                formattedDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
              }
            }
          }

          const payload = {
            layer_id: currentLayer.layer_id,
            geojson: geometry,
            enddate: formattedDate,
            startdate: '2021-01-01',
            state_name: regionSelected,
          };

          // console.log('payload', payload);

          try {
            const res = await getCropFireLatestPoint(payload);
            // console.log('res', res);

            if (res?.status === 200 && res.data) {
              dispatch(setZStatForCustomShape(res.data[1]));
              dispatch(
                setCustomShapeGeojson({
                  type: 'FeatureCollection',
                  features: e.features,
                }),
              );
              dispatch(setIsDrawerOpen(true));
              setMessage('Polygon created');
            } else {
              toast.error('No data available for the given date range. Displaying local histogram data.');
              triggerFallback(geometry, currentLayer, e.features);
            }
          } catch (err) {
            toast.error('Failed to fetch fire events. Displaying local histogram data.');
            triggerFallback(geometry, currentLayer, e.features);
          }

          return;
        }

        //LULC LAYER
        if (currentLayer?.layer_name === 'LULC') {
          // All payload fields must be present
          if (!currentLayer.layer_id || !geometry || !regionSelected) {
            toast.error('Missing required data for LULC calculation.');
            return;
          }

          const payload = {
            layer_id: currentLayer.layer_id,
            geojson: geometry,
            state_name: regionSelected,
          };

          // console.log('payload in LULC==>', payload);

          try {
            const res = await getLULCPercentage(payload);
            // console.log('res', res);

            if (res?.status === 200 && res.data.code === 200) {
              dispatch(setZStatForCustomShape(res.data));
              dispatch(
                setCustomShapeGeojson({
                  type: 'FeatureCollection',
                  features: e.features,
                }),
              );
              dispatch(setIsDrawerOpen(true));
              setMessage('Polygon created');
            } else {
              toast.error('Failed to calculate LULC. Displaying local histogram data.');
              triggerFallback(geometry, currentLayer, e.features);
            }
          } catch (err) {
            toast.error('Error fetching LULC. Displaying local histogram data.');
            triggerFallback(geometry, currentLayer, e.features);
          }

          return;
        }

        // NORMAL LAYERS
        if (!isPercentageLayer) {
          const stats = calculateStatsFromVectorLayer(geometry, currentLayer);
          if (stats) {
            dispatch(setZStatForCustomShape(stats));
            dispatch(
              setCustomShapeGeojson({
                type: 'FeatureCollection',
                features: e.features,
              }),
            );
            dispatch(setIsDrawerOpen(true));
            setMessage('Polygon created');
          } else {
            toast.error('Could not aggregate vector features inside the drawn area.');
          }
          return;
        }

        // PERCENTAGE LAYERS
        // Every field is mandatory, bail if any is missing
        if (
          !currentLayer.layer_id ||
          !geometry ||
          !regionSelected ||
          !layerKey
        ) {
          toast.error('Missing required data for percentage calculation.');
          return;
        }

        const payload = {
          layer_name: layerKey,
          geojson: geometry,
          layer_id: currentLayer.layer_id,
          state_name: regionSelected,
        };

        // console.log('Calling getTrendForVector for', payload);

        try {
          const res = await getLayerPercentage(payload);

          if (res?.status === 200 && res.data.code === 200) {
            dispatch(setZStatForCustomShape(res.data));
            dispatch(
              setCustomShapeGeojson({
                type: 'FeatureCollection',
                features: e.features,
              }),
            );
            dispatch(setIsDrawerOpen(true));
            setMessage('Polygon created');
          } else {
            toast.error('Failed to get layer percentage. Displaying local histogram data.');
            triggerFallback(geometry, currentLayer, e.features);
          }
        } catch (err) {
          toast.error('Error fetching layer percentage. Displaying local histogram data.');
          triggerFallback(geometry, currentLayer, e.features);
        }
      } catch (err) {
        // console.log('Error:', err);
      }
    });

    // DRAW UPDATE
    mapDraw.on('draw.update', (e) => {
      setMessage('Polygon updated');
      const geometry = e.features?.[0]?.geometry;
      if (geometry) {
        // console.log('Updated geometry (4326):', geometry);
        // console.log('Updated geometry (3857):', projectedGeometry);
        setUpdatedGeometry(geometry);
        setUpdatedFeature(e.features?.[0]);
        setShowRecalculate(true);

        dispatch(setIsDrawerOpen(false));
        dispatch(setZStatForCustomShape(null));
        dispatch(setCustomShapeGeojson(null));
      }
    });

    // DRAW DELETE
    mapDraw.on('draw.delete', () => {
      setMessage('Polygon removed');
      setUpdatedGeometry(null);
      setUpdatedFeature(null);
      setShowRecalculate(false);

      setTimeout(() => {
        setMessage('Select the polygon icon to start drawing');
      }, 1000);

      setActiveTool('delete');

      if (deleteTimeoutRef.current) clearTimeout(deleteTimeoutRef.current);
      deleteTimeoutRef.current = setTimeout(() => setActiveTool(null), 1000);
    });

    return () => {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
  }, [
    reduxLayerDetails?.id,
    regionSelectedID,
    centerLatLong?.lat,
    centerLatLong?.long,
  ]);

  // FETCH DRAW INSTANCE
  const getDrawInstance = () => {
    if (!mapRef.current) return null;
    return (mapRef.current as any)._controls.find(
      (c: any) => c instanceof MapboxDraw,
    );
  };

  // CHANGE BASEMAP ON THEME TOGGLE
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    if (drawRef.current) {
      map.removeControl(drawRef.current);
      drawRef.current = null;
    }

    // ADD NEW DRAW WITH CORRECT STYLES
    drawRef.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: true, trash: true },
      styles: getDrawStyles(isDark),
    });

    map.addControl(drawRef.current, 'top-right');

    if (mapRef.current) {
      switchBasemapStyle(mapRef.current, isDark);
    }
  }, [isDark]);

  // RECALCULATE CUSTOM BOUNDARY
  const handleRecalculate = async () => {
    const geometry = updatedGeometry;
    const currentLayer = layerDetailsRef.current;

    if (!geometry || !currentLayer || !updatedFeature) return;
    const projectedGeometry = projectGeometryTo3857(geometry);
    void projectedGeometry;

    // Normalize layer_name safely
    const layerKey = String(currentLayer.layer_name || '')
      .trim()
      .toLowerCase();

    const isPercentageLayer =
      percentageLayers.includes(layerKey.toUpperCase()) ||
      currentLayer?.layer_id === 'cropland';

    if (geometry && geometry.type === 'Polygon') {
      const area = geojsonArea.geometry(geometry) / 1_000_000;
      dispatch(setAreaOfShapeInCustomBoundary(area));
    }

    try {
      const geojsonObj = {
        type: 'FeatureCollection',
        features: [updatedFeature],
      };

      if (currentLayer?.layer_name === 'FIRE EVENTS') {
        if (
          !currentLayer.layer_id ||
          !geometry ||
          !regionSelected ||
          !reduxLayerDetails?.last_updated
        ) {
          toast.error('Missing required data to fetch fire events.');
          return;
        }

        const payload = {
          layer_id: currentLayer.layer_id,
          geojson: geometry,
          enddate: reduxLayerDetails.last_updated,
          startdate: '2021-01-01',
          state_name: regionSelected,
        };

        try {
          const res = await getCropFireLatestPoint(payload);
          if (res?.status === 200 && res.data) {
            dispatch(setZStatForCustomShape(res.data[1]));
            dispatch(setCustomShapeGeojson(geojsonObj));
            dispatch(setIsDrawerOpen(true));
            setMessage('Polygon updated');
            setShowRecalculate(false);
          } else {
            toast.error('No data available for the given date range. Displaying local histogram data.');
            triggerFallback(geometry, currentLayer, [updatedFeature], true);
          }
        } catch (e) {
          toast.error('Failed to fetch fire events. Displaying local histogram data.');
          triggerFallback(geometry, currentLayer, [updatedFeature], true);
        }
        return;
      }

      // LULC LAYER
      if (currentLayer?.layer_name === 'LULC') {
        if (!currentLayer.layer_id || !geometry || !regionSelected) {
          toast.error('Missing required data for LULC calculation.');
          return;
        }

        const payload = {
          layer_id: currentLayer.layer_id,
          geojson: geometry,
          state_name: regionSelected,
        };

        try {
          const res = await getLULCPercentage(payload);
          if (res?.status === 200 && res.data.code === 200) {
            dispatch(setZStatForCustomShape(res.data));
            dispatch(setCustomShapeGeojson(geojsonObj));
            dispatch(setIsDrawerOpen(true));
            setMessage('Polygon updated');
            setShowRecalculate(false);
          } else {
            toast.error('Failed to calculate LULC. Displaying local histogram data.');
            triggerFallback(geometry, currentLayer, [updatedFeature], true);
          }
        } catch (err) {
          toast.error('Error fetching LULC. Displaying local histogram data.');
          triggerFallback(geometry, currentLayer, [updatedFeature], true);
        }
        return;
      }

      // NORMAL LAYERS
      if (!isPercentageLayer) {
        const stats = calculateStatsFromVectorLayer(geometry, currentLayer);
        if (stats) {
          dispatch(setZStatForCustomShape(stats));
          dispatch(setCustomShapeGeojson(geojsonObj));
          dispatch(setIsDrawerOpen(true));
          setMessage('Polygon updated');
          setShowRecalculate(false);
        } else {
          toast.error('Could not aggregate vector features inside the drawn area.');
        }
        return;
      }

      // PERCENTAGE LAYERS
      if (!currentLayer.layer_id || !geometry || !regionSelected || !layerKey) {
        toast.error('Missing required data for percentage calculation.');
        return;
      }

      const payload = {
        layer_name: layerKey,
        geojson: geometry,
        layer_id: currentLayer.layer_id,
        state_name: regionSelected,
      };

      try {
        const res = await getLayerPercentage(payload);
        if (res?.status === 200 && res.data.code === 200) {
          dispatch(setZStatForCustomShape(res.data));
          dispatch(setCustomShapeGeojson(geojsonObj));
          dispatch(setIsDrawerOpen(true));
          setMessage('Polygon updated');
          setShowRecalculate(false);
        } else {
          toast.error('Failed to get layer percentage. Displaying local histogram data.');
          triggerFallback(geometry, currentLayer, [updatedFeature], true);
        }
      } catch (err) {
        toast.error('Error fetching layer percentage. Displaying local histogram data.');
        triggerFallback(geometry, currentLayer, [updatedFeature], true);
      }
    } catch (err) {
      // console.log('Error recalculating:', err);
    }
  };

  // UI + BUTTONS + MAP
  return (
    <div className="relative w-full h-full rounded-lg">
      {/* Instruction Message */}
      <div
        className="
          absolute top-16 left-1/2 -translate-x-1/2 md:top-4 z-20
          w-max max-w-[calc(100vw-2rem)] text-center
          backdrop-blur-xl

          bg-background/70
          border border-border
          shadow-xl

          dark:bg-[#7A7A7A]/80
          dark:border-white/20
          dark:shadow-[0_8px_25px_rgba(0,0,0,0.35)]

          rounded-md px-4 py-2 md:px-6 md:py-3
          text-sm md:text-base font-semibold
          text-foreground
          tracking-wide
        "
      >
        {message}
      </div>

      {/* Right-side Buttons */}
      <div
        className="
        absolute top-1/2 right-4 -translate-y-1/2 z-30 
        flex flex-col gap-4 items-end
      "
      >
        <Button
          variant="ghost"
          disabled={isVectorLayerError}
          onClick={() => {
            const draw = getDrawInstance();
            if (draw) {
              draw.changeMode('draw_polygon');
              setMessage('Double click the last point to complete draw');
              setActiveTool('draw');
            }
          }}
          className={`
            ${getButtonClasses(activeTool === 'draw')}
            text-foreground
            hover:bg-muted
            dark:hover:bg-white/10
          `}
        >
          <Pencil size={20} color="#E5872F" />
        </Button>

        {/* Delete Polygon */}
        <Button
          variant="ghost"
          disabled={isVectorLayerError}
          onClick={() => {
            const draw = getDrawInstance();
            if (draw) {
              draw.trash();
              setMessage('Polygon removed');
              setActiveTool('delete');

              if (deleteTimeoutRef.current)
                clearTimeout(deleteTimeoutRef.current);

              deleteTimeoutRef.current = setTimeout(
                () => setActiveTool(null),
                1000,
              );
            }
          }}
          className={`
            ${getButtonClasses(activeTool === 'delete')}
            text-foreground
            hover:bg-muted
            dark:hover:bg-white/10
          `}
        >
          <Trash size={20} color="#E5872F" />
        </Button>

        {/* Recalculate Button */}
        {showRecalculate && (
          <Button
            onClick={handleRecalculate}
            disabled={isVectorLayerError}
            className="h-12 px-4 rounded-xl backdrop-blur-xl bg-[#C47B55] hover:bg-[#a86542] text-white border border-[#C47B55]/40 shadow-xl flex items-center justify-center gap-2 hover:cursor-pointer font-semibold text-xs uppercase tracking-wider w-max whitespace-nowrap"
          >
            <RefreshCw size={16} />
            Recalculate
          </Button>
        )}
      </div>

      <div className="w-full h-full" ref={mapContainer} />
    </div>
  );
}
