import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol, PMTiles } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getStateBounds, BASEMAP_BOUNDS } from '../bbox';

import { useDispatch, useSelector } from 'react-redux';
import {
  selectBoundaryFormat,
  selectIsDrawerOpen,
  setIsDrawerOpen,
  setIsLeftPanelOpen,
  incrementMapLoading,
  decrementMapLoading,
} from '@/redux/slices/drawerSlice';
import {
  selectFeatureDetailsForShapeOutline,
  setFeatureDetailsForShapeOutline,
  setRankOfRegion,
  setVectorDetailsGeojson,
  setVectorDetailsOnClick,
  setVectorDetailsOnMouseOver,
} from '@/redux/slices/vectorSlice';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { getAvailableLayersForCompare, getVectorURL } from '@/api/ApiService';
import {
  selectDateFromLayerPanel,
  selectColorRamp,
  selectSelectedDistrictFromSearch,
  selectSelectedMandalFromSearch,
  selectOnlyDppdColorRamp,
  selectOtherDppdColorRamp,
  setTotalRankingIndex,
  setSelectedDistrictFromSearch,
  setSelectedMandalFromSearch,
  setSelectedOsmLocation,
} from '@/redux/slices/unsavedSlices';
import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import { getDistrictList, getLocDetails, getMandalList } from '../Config';
import { decryptJose } from '@/utils/decrypt';
import { cleanDate } from '@/utils/formatters';
import { useTheme } from '@/hooks/use-theme';
import {
  createGeoJSON,
  parseCentroid,
  getGeometryBounds,
  zoomToFeature,
} from './mapUtils';

import LIGHT_BASEMAP_STYLE from '../Basemap/basemap-grey';
import DARK_BASEMAP_STYLE from '../Basemap/basemap-dark';
import { switchBasemapStyle } from '../Basemap/switchBasemapStyle';

const INDIA_BOUNDARY_URL =
  import.meta.env.VITE_REACT_INDIA_BOUNDARY_URL +
  '/parameters-v3/boundary/india_state_boundary.pmtiles';

const DPPD_OTHER_LAYERS = [
  'NDWI_DPPD',
  'LAI_DPPD',
  'NDVI_DPPD',
  'LST_DPPD',
  'NO2_DPPD',
  'PM25_DPPD',
  'SOIL_M_DEV',
] as const;

let pmtilesRegistered = false;
function ensurePmtilesProtocol() {
  if (pmtilesRegistered) return;
  try {
    const pm = new Protocol();
    maplibregl.setWorkerUrl(workerUrl);
    maplibregl.addProtocol('pmtiles', pm.tile);
    pmtilesRegistered = true;
  } catch (err) {
    console.warn('pmtiles protocol registration failed:', err);
  }
}

// PMTiles source-layer cache & resolver

const sourceLayerCache: Record<string, string> = {};

async function fetchSourceLayerName(url: string): Promise<string | null> {
  if (sourceLayerCache[url]) return sourceLayerCache[url];

  try {
    const p = new PMTiles(url);
    const metadata = (await p.getMetadata()) as any;

    let vectorLayers: Array<{ id: string }> | undefined =
      metadata?.vector_layers;

    if (!vectorLayers && metadata?.json) {
      try {
        const parsed =
          typeof metadata.json === 'string'
            ? JSON.parse(metadata.json)
            : metadata.json;
        vectorLayers = parsed?.vector_layers;
      } catch {
        /* ignore parse errors */
      }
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
      console.info(
        `PMTiles: no vector_layers in metadata, using filename stem "${stem}" as source-layer.`,
      );
      sourceLayerCache[url] = stem;
      return stem;
    }
  } catch (err) {
    console.error(
      'fetchSourceLayerName: failed to read PMTiles metadata for',
      url,
      err,
    );
  }

  return null;
}

function buildColorStops(
  min: number,
  max: number,
  palette: string[],
): (number | string)[] {
  let adjustedMin = min;
  let adjustedMax = max;
  if (adjustedMin >= adjustedMax) {
    adjustedMax = adjustedMin + 1;
  }

  const step = (adjustedMax - adjustedMin) / (palette.length - 1);
  const stops: (number | string)[] = [];
  for (let i = 0; i < palette.length; i++) {
    stops.push(adjustedMin + step * i, palette[i]);
  }
  return stops;
}

type FeatureOrCollection = GeoJSON.Feature | GeoJSON.FeatureCollection | null;

function toFeatureCollection(
  input: FeatureOrCollection,
): GeoJSON.FeatureCollection | null {
  if (!input) return null;
  if (input.type === 'FeatureCollection')
    return input as GeoJSON.FeatureCollection;
  if (input.type === 'Feature') {
    return { type: 'FeatureCollection', features: [input] };
  }
  return null;
}

function renderFeatureLayer(
  map: maplibregl.Map,
  featureOrCollection: FeatureOrCollection,
): void {
  const SOURCE_ID = 'selectedFeatureSource';
  const FILL_LAYER = 'selected-feature-fill';
  const OUTLINE_LAYER = 'selected-feature-outline';

  const featureCollection = toFeatureCollection(featureOrCollection);

  if (!featureCollection || featureCollection.features.length === 0) {
    if (map.getLayer(FILL_LAYER)) map.removeLayer(FILL_LAYER);
    if (map.getLayer(OUTLINE_LAYER)) map.removeLayer(OUTLINE_LAYER);
    if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
    return;
  }

  const existing = map.getSource(SOURCE_ID);
  if (existing) {
    (existing as maplibregl.GeoJSONSource).setData(featureCollection);
  } else {
    map.addSource(SOURCE_ID, { type: 'geojson', data: featureCollection });
  }

  if (!map.getLayer(FILL_LAYER)) {
    map.addLayer({
      id: FILL_LAYER,
      type: 'fill',
      source: SOURCE_ID,
      paint: { 'fill-color': '#ff0000', 'fill-opacity': 0.25 },
    });
  }

  if (!map.getLayer(OUTLINE_LAYER)) {
    map.addLayer({
      id: OUTLINE_LAYER,
      type: 'line',
      source: SOURCE_ID,
      paint: { 'line-color': '#ff0000', 'line-width': 2.5 },
    });
  }

  try {
    map.moveLayer(FILL_LAYER);
    map.moveLayer(OUTLINE_LAYER);
  } catch { }
}

const VectorMapView = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const dispatch = useDispatch();

  const selectedRegion = useSelector(selectSelectedRegion);
  const selectedLayer = useSelector(selectLayerDetails);
  const dateSelected = useSelector(selectDateFromLayerPanel);
  const selectedBoundary = useSelector(selectBoundaryFormat);
  const isDrawerOpen = useSelector(selectIsDrawerOpen);
  const defaultRamp = useSelector(selectColorRamp);
  const onlyDppdRamp = useSelector(selectOnlyDppdColorRamp);
  const otherDppdRamp = useSelector(selectOtherDppdColorRamp);
  const regionSelectedID = useSelector(selectSelectedRegionId);
  const featureDetailsForShapeOutline = useSelector(
    selectFeatureDetailsForShapeOutline,
  );

  const features = useSelector(
    selectedBoundary === 'DISTRICT'
      ? selectSelectedDistrictFromSearch
      : selectSelectedMandalFromSearch,
  );

  const layer_type = useMemo(() => {
    if (!selectedBoundary) return undefined;
    const b = selectedBoundary.toLowerCase();
    if (b === 'district') return 'district';
    if (b === 'mandal') return 'mandal';
    if (b === 'custom') return 'custom';
    return undefined;
  }, [selectedBoundary]);

  const colorAttribute = useMemo<string>(() => {
    if (!selectedLayer?.layer_id) return 'mean';
    const name = selectedLayer.layer_name;
    if (['NDWI_DPPD', 'LAI_DPPD', 'NDVI_DPPD', 'LST_DPPD'].includes(name)) {
      return 'DPPD score';
    }
    if (['NO2_DPPD', 'DPPD'].includes(name)) return 'Slope Score';
    return 'mean';
  }, [selectedLayer]);

  const activePalette = useMemo<string[] | null>(() => {
    const name = selectedLayer?.layer_name;
    if (name === 'DPPD') return onlyDppdRamp;
    if (
      DPPD_OTHER_LAYERS.includes(name as (typeof DPPD_OTHER_LAYERS)[number]) ||
      name?.toUpperCase().includes('DPPD')
    ) {
      return otherDppdRamp;
    }
    return defaultRamp;
  }, [selectedLayer, defaultRamp, onlyDppdRamp, otherDppdRamp]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const layerGenerationRef = useRef(0);
  const lastSyncedFeatureRef = useRef<unknown>(null);
  const selectedBoundaryRef = useRef(selectedBoundary);
  const regionSelectedIDRef = useRef(regionSelectedID);
  const featuresRef = useRef(features);
  const featureDetailsForShapeOutlineRef = useRef(
    featureDetailsForShapeOutline,
  );
  const colorAttributeRef = useRef(colorAttribute);
  const activePaletteRef = useRef(activePalette);
  const dynamicSourceLayerRef = useRef<string | null>(null);

  useEffect(() => {
    selectedBoundaryRef.current = selectedBoundary;
  }, [selectedBoundary]);
  useEffect(() => {
    regionSelectedIDRef.current = regionSelectedID;
  }, [regionSelectedID]);
  useEffect(() => {
    featuresRef.current = features;
  }, [features]);
  useEffect(() => {
    featureDetailsForShapeOutlineRef.current = featureDetailsForShapeOutline;
  }, [featureDetailsForShapeOutline]);
  useEffect(() => {
    colorAttributeRef.current = colorAttribute;
  }, [colorAttribute]);
  useEffect(() => {
    activePaletteRef.current = activePalette;
  }, [activePalette]);

  const [vectorUrl, setVectorUrl] = useState<string | null>(null);
  const [meanMin, setMeanMin] = useState<number | null>(null);
  const [meanMax, setMeanMax] = useState<number | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const vectorUrlPendingRef = useRef(false);
  const hasSetRankingRef = useRef<number>(0);
  const [centerLatLong, setCenterLatLong] = useState({ lat: '', long: '' });

  const inc = useCallback(() => dispatch(incrementMapLoading()), [dispatch]);
  const dec = useCallback(() => {
    const map = mapRef.current;
    if (map) {
      if (map.loaded() && map.isStyleLoaded()) {
        dispatch(decrementMapLoading());
      } else {
        let timer: ReturnType<typeof setTimeout> | null = null;
        let fired = false;

        const onIdle = () => {
          if (fired) return;
          fired = true;
          if (timer) clearTimeout(timer);
          dispatch(decrementMapLoading());
        };

        map.once('idle', onIdle);

        // Safety fallback: in case 'idle' doesn't trigger, decrement after 1.5s
        timer = setTimeout(() => {
          if (!fired) {
            fired = true;
            map.off('idle', onIdle);
            dispatch(decrementMapLoading());
          }
        }, 1500);
      }
    } else {
      dispatch(decrementMapLoading());
    }
  }, [dispatch]);

  useEffect(() => {
    if (!regionSelectedID) return;
    const locDetails = getLocDetails(regionSelectedID);
    if (locDetails) {
      setCenterLatLong({ lat: locDetails.latnew, long: locDetails.longnew });
    }
  }, [regionSelectedID]);

  useEffect(() => {
    if (!selectedLayer?.layer_id) return;
    let cancelled = false;
    inc();
    vectorUrlPendingRef.current = true;

    (async () => {
      const payload = {
        layer_id: selectedLayer.layer_id,
        admbound: selectedBoundary === 'MANDAL' ? 'subdistrict' : 'district',
        state_name: selectedRegion,
      };
      let success = false;
      try {
        const res = await getVectorURL(payload);
        if (!cancelled && res?.status === 200 && res?.data?.code === 200) {
          setVectorUrl(res.data.vectorUrl);
          success = true;
        } else if (!cancelled) {
          console.warn('Invalid response from vector API', res);
        }
      } catch (err) {
        console.warn('Failed to fetch vector URL', err);
      } finally {
        if (cancelled || !success) {
          if (vectorUrlPendingRef.current) {
            vectorUrlPendingRef.current = false;
            dec();
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      if (vectorUrlPendingRef.current) {
        vectorUrlPendingRef.current = false;
        dec();
      }
    };
  }, [selectedLayer?.layer_id, selectedBoundary, selectedRegion, inc, dec]);

  useEffect(() => {
    if (!dateSelected || !selectedLayer?.layer_id) return;
    let cancelled = false;
    inc();
    vectorUrlPendingRef.current = true;

    (async () => {
      let success = false;
      try {
        const res = await getAvailableLayersForCompare({
          date: cleanDate(dateSelected),
          layer_id: selectedLayer.layer_id,
          layer_type,
          state_name: selectedRegion,
        });
        if (!cancelled && res?.status === 200 && res.data) {
          const decrypted = await decryptJose(res.data);
          if (!cancelled) {
            setVectorUrl(decrypted?.compair_url ?? '');
            success = true;
          }
        }
      } catch (err) {
        console.warn('Failed to fetch layer by date', err);
      } finally {
        if (cancelled || !success) {
          if (vectorUrlPendingRef.current) {
            vectorUrlPendingRef.current = false;
            dec();
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      if (vectorUrlPendingRef.current) {
        vectorUrlPendingRef.current = false;
        dec();
      }
    };
  }, [
    dateSelected,
    selectedLayer?.layer_id,
    layer_type,
    selectedRegion,
    inc,
    dec,
  ]);

  // Reset colour range whenever the data source changes
  useEffect(() => {
    setMeanMin(null);
    setMeanMax(null);
  }, [selectedLayer, dateSelected]);

  useEffect(() => {
    if (!containerRef.current || !centerLatLong.lat || !centerLatLong.long)
      return;
    if (mapRef.current) return;

    ensurePmtilesProtocol();

    const isMobileView =
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 767px)').matches;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: (isDark ? DARK_BASEMAP_STYLE : LIGHT_BASEMAP_STYLE) as any,
      center: [Number(centerLatLong.long), Number(centerLatLong.lat)],
      zoom: 6,
      minZoom: isMobileView ? 5 : 6,
      ...(isMobileView ? { maxZoom: 12 } : {}),
      maxBounds: BASEMAP_BOUNDS,
      attributionControl: { compact: true },
    });

    mapRef.current = map;

    const onLoad = () => setMapLoaded(true);
    map.on('load', onLoad);

    const bbox = getStateBounds(selectedRegion);
    if (bbox) {
      map.fitBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]],
        ],
        {
          padding: isMobileView ? 16 : 50,
          animate: false,
        },
      );
    }

    return () => {
      setMapLoaded(false);
      try {
        map.off('load', onLoad);
        map.remove();
      } catch {
        // ignore errors during cleanup
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerLatLong.lat, centerLatLong.long]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    (async () => {
      const layerName = await fetchSourceLayerName(INDIA_BOUNDARY_URL);
      if (!layerName) {
        console.warn(
          'India boundary: could not resolve source-layer name, skipping.',
        );
        return;
      }
      try {
        if (map.getLayer('india-outline')) map.removeLayer('india-outline');
        if (map.getSource('indiaBoundary')) map.removeSource('indiaBoundary');

        map.addSource('indiaBoundary', {
          type: 'vector',
          url: `pmtiles://${INDIA_BOUNDARY_URL}`,
        });
        map.addLayer({
          id: 'india-outline',
          type: 'line',
          source: 'indiaBoundary',
          'source-layer': layerName,
          paint: { 'line-color': '#d65522', 'line-width': 0.5 },
        });
      } catch (err) {
        console.warn('India boundary error', err);
      }
    })();
  }, [mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !vectorUrl) return;

    if (vectorUrlPendingRef.current) {
      vectorUrlPendingRef.current = false;
      dec();
    }

    inc();
    let finished = false;

    const startTime = performance.now();

    const done = () => {
      if (finished) return;
      finished = true;
      map.off('idle', onIdle);
      map.off('data', onData);
      map.off('sourcedata', onData);
      map.off('render', checkLoading);
      map.off('idle', checkLoading);

      const duration = performance.now() - startTime;
      console.log(
        `[Performance] Vector layer 'indiaDistricts' loaded in ${duration.toFixed(0)}ms`,
      );
      dec();
    };

    const checkLoading = () => {
      if (finished) return;
      if (map.loaded() && map.areTilesLoaded()) {
        done();
      }
    };

    // Hard safety cap: 90s total (generous for Slow 3G)
    const safetyTimer = setTimeout(done, 90000);

    setMeanMin(null);
    setMeanMax(null);
    hasSetRankingRef.current = 0;

    const generation = ++layerGenerationRef.current;

    const applyColor = () => {
      if (generation !== layerGenerationRef.current) return;
      if (!map.getLayer('district-fill')) return;

      const renderedFeatures = map.queryRenderedFeatures({
        layers: ['district-fill'],
      });
      if (!renderedFeatures.length) return;

      const attr = colorAttributeRef.current;
      let min = Infinity;
      let max = -Infinity;

      for (const f of renderedFeatures) {
        const v = f.properties?.[attr];
        if (typeof v === 'number') {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }

      if (!isFinite(min) || !isFinite(max) || isNaN(min) || isNaN(max)) return;

      setMeanMin((prev) => (prev === min ? prev : min));
      setMeanMax((prev) => (prev === max ? prev : max));

      const palette = activePaletteRef.current;
      if (!palette || palette.length < 2) return;

      const stops = buildColorStops(min, max, palette);
      try {
        map.setPaintProperty('district-fill', 'fill-color', [
          'interpolate',
          ['linear'],
          ['get', attr],
          ...stops,
        ]);
      } catch (err) {
        console.warn('Error applying color stops:', err);
      }
    };

    const onClick = (
      e: maplibregl.MapMouseEvent & {
        features?: maplibregl.MapGeoJSONFeature[];
      },
    ) => {
      const f = e.features?.[0];
      if (!f) return;

      const pointFeatures = map.queryRenderedFeatures(e.point, {
        layers: ['district-fill'],
      });
      if (!pointFeatures.length) return;
      const selectedFeature = pointFeatures[0];

      const list =
        selectedBoundaryRef.current === 'MANDAL'
          ? getMandalList(Number(regionSelectedIDRef.current))
          : getDistrictList(Number(regionSelectedIDRef.current));

      const fullFeature = list?.features?.find(
        (feat: { properties: { uid: unknown } }) =>
          feat.properties?.uid === f.properties?.uid,
      );

      const geometryToUse = fullFeature?.geometry || f.geometry;

      const geoJSONData = createGeoJSON({
        ...selectedFeature,
        geometry: geometryToUse,
      });

      const fc_ShapeOutline: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: geometryToUse,
            properties: {
              ...f.properties,
              centroid: parseCentroid(f?.properties?.centroid),
            },
          },
        ],
      };

      lastSyncedFeatureRef.current = null;

      if (geometryToUse) {
        zoomToFeature(map, geometryToUse, f?.properties?.centroid);
      }

      computeTotalRankingIndex();

      dispatch(setSelectedDistrictFromSearch(null));
      dispatch(setSelectedMandalFromSearch(null));
      dispatch(setFeatureDetailsForShapeOutline(fc_ShapeOutline));
      dispatch(setVectorDetailsOnClick(f.properties));
      dispatch(setVectorDetailsGeojson(geoJSONData));
      dispatch(setRankOfRegion(f?.properties?.rank));
      dispatch(setIsLeftPanelOpen(false));
      dispatch(setIsDrawerOpen(true));
    };

    const onMouseMove = (
      e: maplibregl.MapMouseEvent & {
        features?: maplibregl.MapGeoJSONFeature[];
      },
    ) => {
      const f = e.features?.[0];
      if (f) dispatch(setVectorDetailsOnMouseOver(f.properties));
    };

    const onMouseEnter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const onMouseLeave = () => {
      map.getCanvas().style.cursor = '';
    };

    // onData: also drives applyColor and ranking calculation
    const onData = (
      e: (maplibregl.MapSourceDataEvent | maplibregl.MapStyleDataEvent) & {
        sourceId?: string;
        isSourceLoaded?: boolean;
      },
    ) => {
      if (e.sourceId === 'indiaDistricts' && e.isSourceLoaded) {
        applyColor();
        computeTotalRankingIndex();
      }
    };

    const computeTotalRankingIndex = () => {
      if (generation !== layerGenerationRef.current) return;

      const sourceLayer = dynamicSourceLayerRef.current;
      let features: maplibregl.MapGeoJSONFeature[] = [];

      if (sourceLayer) {
        try {
          features = map.querySourceFeatures('indiaDistricts', {
            sourceLayer,
          }) as maplibregl.MapGeoJSONFeature[];
        } catch { }
      }

      if (!features || !features.length) {
        features = map.queryRenderedFeatures({
          layers: ['district-fill'],
        });
      }

      if (!features || !features.length) return;

      const nameProp =
        selectedBoundaryRef.current === 'MANDAL'
          ? 'subdistrict_name'
          : 'district_name';

      const uniqueMap = new Map<
        string,
        { name: string; rank: number; uid: string }
      >();
      for (const f of features) {
        const name = f.properties?.[nameProp] as string;
        if (name && !uniqueMap.has(name)) {
          uniqueMap.set(name, {
            name,
            rank: f.properties?.rank as number,
            uid: f.properties?.uid as string,
          });
        }
      }

      const uniqueData = Array.from(uniqueMap.values()).sort(
        (a, b) => a.rank - b.rank,
      );

      // Lock totalRankingIndex once complete set is fetched on initial load;
      // Do not shrink totalRankingIndex when zooming in or panning on location click
      if (
        uniqueData.length > 0 &&
        uniqueData.length >= hasSetRankingRef.current
      ) {
        hasSetRankingRef.current = uniqueData.length;
        dispatch(setTotalRankingIndex(uniqueData));
      }
    };

    const onIdle = () => {
      if (generation !== layerGenerationRef.current) return;

      computeTotalRankingIndex();
      applyColor();

      if (featuresRef.current) {
        syncSearchedFeature(map, featuresRef.current);
      }
    };

    (async () => {
      const layerName = await fetchSourceLayerName(vectorUrl);
      if (!layerName) {
        console.warn(
          'Vector layer setup: could not resolve source-layer name for',
          vectorUrl,
          '- skipping layer creation.',
        );
        clearTimeout(safetyTimer);
        done();
        return;
      }

      dynamicSourceLayerRef.current = layerName;

      if (generation !== layerGenerationRef.current) return;

      try {
        if (map.getLayer('district-fill')) map.removeLayer('district-fill');
        if (map.getLayer('district-outline'))
          map.removeLayer('district-outline');
        if (map.getSource('indiaDistricts')) map.removeSource('indiaDistricts');

        map.on('data', onData);
        map.on('sourcedata', onData);
        map.on('idle', onIdle);
        map.on('render', checkLoading);
        map.on('idle', checkLoading);

        map.addSource('indiaDistricts', {
          type: 'vector',
          url: `pmtiles://${vectorUrl}`,
        });

        map.addLayer({
          id: 'district-fill',
          type: 'fill',
          source: 'indiaDistricts',
          'source-layer': layerName,
          paint: { 'fill-color': 'rgba(0,0,0,0)', 'fill-opacity': 0.8 },
        });

        map.addLayer({
          id: 'district-outline',
          type: 'line',
          source: 'indiaDistricts',
          'source-layer': layerName,
          paint: { 'line-color': '#f2f2f2', 'line-width': 0.5 },
        });

        map.on('click', 'district-fill', onClick);
        map.on('mousemove', 'district-fill', onMouseMove);
        map.on('mouseenter', 'district-fill', onMouseEnter);
        map.on('mouseleave', 'district-fill', onMouseLeave);

        applyColor();

        const initialHighlight =
          featureDetailsForShapeOutlineRef.current ?? featuresRef.current;
        if (initialHighlight)
          renderFeatureLayer(map, initialHighlight as FeatureOrCollection);

        // Initial check in case cached synchronously
        if (map.loaded() && map.areTilesLoaded()) {
          done();
        }
      } catch (err) {
        console.warn('Error during vector map layer setup:', err);
        clearTimeout(safetyTimer);
        done();
      }
    })();

    return () => {
      clearTimeout(safetyTimer);
      if (!finished) dec();
      try {
        map.off('click', 'district-fill', onClick);
        map.off('mousemove', 'district-fill', onMouseMove);
        map.off('mouseenter', 'district-fill', onMouseEnter);
        map.off('mouseleave', 'district-fill', onMouseLeave);
        map.off('data', onData);
        map.off('sourcedata', onData);
        map.off('idle', onIdle);
        map.off('render', checkLoading);
        map.off('idle', checkLoading);
      } catch {
        // ignore, map may already be destroyed
      }
    };
  }, [mapLoaded, vectorUrl, dispatch]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || meanMin == null || meanMax == null) return;
    if (!map.getLayer('district-fill')) return;
    if (!activePalette || activePalette.length < 2) return;

    const stops = buildColorStops(meanMin, meanMax, activePalette);
    try {
      map.setPaintProperty('district-fill', 'fill-color', [
        'interpolate',
        ['linear'],
        ['get', colorAttribute],
        ...stops,
      ]);
    } catch {
      // layer may have been removed during rapid switching
    }
  }, [meanMin, meanMax, activePalette, colorAttribute, vectorUrl]);

  // Safety retry effect: if features are rendered but meanMin/meanMax are still null
  // (e.g. if the initial idle/data events were missed or fired early before tiles loaded),
  // this effect will query and apply the color scale after a short 100ms delay.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !vectorUrl) return;
    if (meanMin !== null && meanMax !== null) return;
    if (!map.getLayer('district-fill')) return;

    const timer = setTimeout(() => {
      if (!map.getLayer('district-fill')) return;
      const renderedFeatures = map.queryRenderedFeatures({
        layers: ['district-fill'],
      });
      if (!renderedFeatures.length) return;

      const attr = colorAttributeRef.current;
      let min = Infinity;
      let max = -Infinity;

      for (const f of renderedFeatures) {
        const v = f.properties?.[attr];
        if (typeof v === 'number') {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }

      if (isFinite(min) && isFinite(max) && !isNaN(min) && !isNaN(max)) {
        setMeanMin(min);
        setMeanMax(max);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [mapLoaded, vectorUrl, meanMin, meanMax]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const reapplyAfterStyleReload = () => {
      if (meanMin == null || meanMax == null) return;
      if (!map.getLayer('district-fill')) return;
      if (!activePalette || activePalette.length < 2) return;

      const stops = buildColorStops(meanMin, meanMax, activePalette);
      try {
        map.setPaintProperty('district-fill', 'fill-color', [
          'interpolate',
          ['linear'],
          ['get', colorAttribute],
          ...stops,
        ]);
      } catch {
        // layer may have been removed
      }
    };

    map.on('styledata', reapplyAfterStyleReload);
    return () => {
      map.off('styledata', reapplyAfterStyleReload);
    };
  }, [meanMin, meanMax, activePalette, colorAttribute, isDark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (!features) {
      const hadSelection = lastSyncedFeatureRef.current !== null;
      lastSyncedFeatureRef.current = null;

      if (hadSelection) {
        dispatch(setFeatureDetailsForShapeOutline(null));
        dispatch(setVectorDetailsOnClick(null));
        dispatch(setVectorDetailsGeojson(null));
        dispatch(setRankOfRegion(null));
        dispatch(setIsDrawerOpen(false));
      }
      return;
    }

    try {
      const bounds = getGeometryBounds((features as GeoJSON.Feature)?.geometry);
      map.fitBounds(bounds, {
        padding: 50,
        animate: true,
        duration: 3000,
        maxZoom: 8,
      });
    } catch (e) {
      console.warn('Failed to fit bounds to searched feature:', e);
    }

    syncSearchedFeature(map, features);
  }, [features, mapLoaded, selectedRegion, dispatch]);

  useEffect(() => {
    if (!isDrawerOpen && mapLoaded) {
      dispatch(setSelectedDistrictFromSearch(null));
      dispatch(setSelectedMandalFromSearch(null));
      dispatch(setSelectedOsmLocation(null));
      dispatch(setFeatureDetailsForShapeOutline(null));
      dispatch(setVectorDetailsOnClick(null));
      dispatch(setVectorDetailsGeojson(null));
      dispatch(setRankOfRegion(null));

      const map = mapRef.current;
      if (map && selectedRegion) {
        const bounds = getStateBounds(selectedRegion);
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
                duration: 1500,
              },
            );
          } catch (e) {
            console.warn('Failed to zoom out on drawer close:', e);
          }
        }
      }
    }
  }, [isDrawerOpen, mapLoaded, selectedRegion, dispatch]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = getStateBounds(selectedRegion);
    if (bounds) {
      try {
        map.fitBounds(
          [
            [bounds[0], bounds[1]],
            [bounds[2], bounds[3]],
          ],
          {
            padding: 30,
          },
        );
      } catch {
        // ignore
      }
    }
  }, [selectedRegion]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const featureToRender = (featureDetailsForShapeOutline ??
      features) as FeatureOrCollection;
    renderFeatureLayer(map, featureToRender);
  }, [features, featureDetailsForShapeOutline, isDark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    switchBasemapStyle(map, isDark);
  }, [isDark]);

  function syncSearchedFeature(
    map: maplibregl.Map,
    searchFeature: unknown,
  ): boolean {
    if (!map || !searchFeature) return false;
    if (lastSyncedFeatureRef.current === searchFeature) return true;

    const sf = searchFeature as { properties?: Record<string, unknown> };
    const nameProp =
      selectedBoundaryRef.current === 'MANDAL'
        ? 'subdistrict_name'
        : 'district_name';
    const targetName = sf.properties?.[nameProp];
    const targetUid = sf.properties?.uid;

    let matchedF: maplibregl.MapGeoJSONFeature | undefined;

    matchedF = map
      .queryRenderedFeatures({ layers: ['district-fill'] })
      .find(
        (f) =>
          (targetUid && f.properties?.uid === targetUid) ||
          (targetName && f.properties?.[nameProp] === targetName),
      );

    if (!matchedF) {
      try {
        const sourceLayer = dynamicSourceLayerRef.current;
        if (sourceLayer) {
          matchedF = map
            .querySourceFeatures('indiaDistricts', { sourceLayer })
            .find(
              (f) =>
                (targetUid && f.properties?.uid === targetUid) ||
                (targetName && f.properties?.[nameProp] === targetName),
            ) as maplibregl.MapGeoJSONFeature | undefined;
        }
      } catch (err) {
        console.warn('Error querying source features:', err);
      }
    }

    if (!matchedF) return false;

    const list =
      selectedBoundaryRef.current === 'MANDAL'
        ? getMandalList(Number(regionSelectedIDRef.current))
        : getDistrictList(Number(regionSelectedIDRef.current));

    const fullFeature = list?.features?.find(
      (feat: { properties: { uid: unknown } }) =>
        feat.properties?.uid === matchedF!.properties?.uid,
    );

    const geometryToUse = fullFeature?.geometry || matchedF.geometry;

    const geoJSONData = createGeoJSON({ ...matchedF, geometry: geometryToUse });

    const fc_ShapeOutline: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: geometryToUse,
          properties: {
            ...matchedF.properties,
            centroid: parseCentroid(matchedF?.properties?.centroid),
          },
        },
      ],
    };

    dispatch(setFeatureDetailsForShapeOutline(fc_ShapeOutline));
    dispatch(setVectorDetailsOnClick(matchedF.properties));
    dispatch(setVectorDetailsGeojson(geoJSONData));
    dispatch(setRankOfRegion(matchedF?.properties?.rank));
    dispatch(setIsLeftPanelOpen(false));
    dispatch(setIsDrawerOpen(true));

    lastSyncedFeatureRef.current = searchFeature;
    return true;
  }

  return (
    <div className="w-full h-full relative">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};

export default VectorMapView;
