import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { Marker } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol, PMTiles } from 'pmtiles';
import { cogProtocol, locationValues } from '@geomatico/maplibre-cog-protocol';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getStateBounds, BASEMAP_BOUNDS } from '../bbox';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import {
  setRasterDetailsOnMouseOver,
  selectLayerDetails,
  setRasterDetailsOnClick,
  setRasterDetailsLoading,
} from '@/redux/slices/rasterSlice';
import {
  getAvailableLayersForCompare,
  getRasterURL,
  getVectorURL,
} from '@/api/ApiService';
import {
  selectBoundaryFormat,
  selectIsDrawerOpen,
  setIsDrawerOpen,
  setIsLeftPanelOpen,
  incrementMapLoading,
  decrementMapLoading,
} from '@/redux/slices/drawerSlice';
import {
  cleanRegionName,
  reverseGeocodeDetails,
} from '@/utils/geocode';
import { getCogMinMax } from './getCogMinMax';

import {
  LULC_COLORS,
  CROP_INTENSITY,
  CROP_LAND,
  CROP_STRESS,
  CROP_TYPE,
  FLOODED_PADDY,
} from '../layerDomains';
import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import {
  selectColorRamp,
  selectDateFromLayerPanel,
  selectOnlyDppdColorRamp,
  selectSelectedDistrictFromSearch,
  selectSelectedMandalFromSearch,
  selectSelectedOsmLocation,
  setSelectedOsmLocation,
  setSelectedDistrictFromSearch,
  setSelectedMandalFromSearch,
} from '@/redux/slices/unsavedSlices';
import { getLocDetails } from '../Config';
import { decryptJose } from '@/utils/decrypt';
import { cleanDate } from '@/utils/formatters';
import { useTheme } from '@/hooks/use-theme';

import { MapPinIcon } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { setVectorDetailsOnClick } from '@/redux/slices/vectorSlice';
import { zoomToFeature } from './mapUtils';

import LIGHT_BASEMAP_STYLE from '../Basemap/basemap-grey';
import DARK_BASEMAP_STYLE from '../Basemap/basemap-dark';
import { switchBasemapStyle } from '../Basemap/switchBasemapStyle';

const INDIA_BOUNDARY_URL =
  import.meta.env.VITE_REACT_INDIA_BOUNDARY_URL +
  '/parameters-v3/boundary/india_state_boundary.pmtiles';

const CROP_AREA_LAYER_IDS = new Set([
  'cpareabarley',
  'cpareachickpea',
  'cpareacotton',
  'cpareagroundnut',
  'cpareajute',
  'cparealentil',
  'cpareamaize',
  'cpareamillet',
  'cpareamustard',
  'cpareapigeonpea',
  'cpareapotato',
  'cparearice',
  'cpareasorghum',
  'cpareasoybean',
  'cpareawheat',
]);

let pmtilesRegistered = false;
function ensureProtocols() {
  if (pmtilesRegistered) return;
  try {
    const pm = new Protocol();
    maplibregl.setWorkerUrl(workerUrl);
    maplibregl.addProtocol('pmtiles', pm.tile);
    maplibregl.addProtocol('cog', cogProtocol);
    pmtilesRegistered = true;
  } catch (err) {
    console.warn('Protocol registration failed:', err);
  }
}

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
        /* ignore */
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
      sourceLayerCache[url] = stem;
      return stem;
    }
  } catch (err) {
    console.error('fetchSourceLayerName: failed for', url, err);
  }

  return null;
}

const RasterMapView = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const rasterUrlRef = useRef<string | null>(null);
  const dynamicSourceLayerRef = useRef<string | null>(null);
  // Tracks a getCogMinMax inc() that hasn't been matched by a dec() yet.
  // The raster rendering hook drains it to ensure continuous coverage.
  const cogMinMaxPendingRef = useRef(false);
  const lastHoverRef = useRef<{
    lat: number;
    lng: number;
    pixel: number | null;
    timestamp: number;
  } | null>(null);

  const dispatch = useDispatch();
  const selectedRegion = useSelector(selectSelectedRegion);
  const selectedLayer = useSelector(selectLayerDetails, shallowEqual);
  const selectedBoundary = useSelector(selectBoundaryFormat);
  const isDrawerOpen = useSelector(selectIsDrawerOpen);
  const selectedState = useSelector(selectSelectedRegion);
  const dateSelected = useSelector(selectDateFromLayerPanel);
  const regionSelectedID = useSelector(selectSelectedRegionId);
  const defaultRamp = useSelector(selectColorRamp, shallowEqual);
  const onlyDppdRamp = useSelector(selectOnlyDppdColorRamp, shallowEqual);
  const features = useSelector(
    selectedBoundary === 'DISTRICT'
      ? selectSelectedDistrictFromSearch
      : selectSelectedMandalFromSearch,
  );
  const selectedOsmLocation = useSelector(selectSelectedOsmLocation);

  const [rasterUrl, setRasterUrl] = useState<string | null>(null);
  const [cogminVal, setMinVal] = useState<number | null>(null);
  const [cogmaxVal, setMaxVal] = useState<number | null>(null);
  const [rasterBounds, setRasterBounds] = useState<
    [number, number, number, number] | null
  >(null);
  const [vectorUrl, setVectorUrl] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const vectorUrlPendingRef = useRef(false);
  const rasterUrlPendingRef = useRef(false);
  const [centerLatLong, setCenterLatLong] = useState({ lat: '', long: '' });

  const inc = () => dispatch(incrementMapLoading());
  const dec = () => {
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
  };

  useEffect(() => {
    rasterUrlRef.current = rasterUrl;
  }, [rasterUrl]);

  useEffect(() => {
    if (!regionSelectedID) return;
    const locDetails = getLocDetails(regionSelectedID);
    if (locDetails) {
      setCenterLatLong({ lat: locDetails.latnew, long: locDetails.longnew });
    }
  }, [regionSelectedID]);

  useEffect(() => {
    if (!dateSelected || !selectedLayer?.layer_id) return;
    let cancelled = false;
    inc();
    rasterUrlPendingRef.current = true;
    (async () => {
      let success = false;
      try {
        const res = await getAvailableLayersForCompare({
          date: cleanDate(dateSelected),
          layer_id: selectedLayer.layer_id,
          layer_type: 'raster',
          state_name: selectedRegion,
        });
        if (!cancelled && res?.status === 200 && res.data) {
          const decrypted = await decryptJose(res.data);
          if (!cancelled) {
            setRasterUrl(decrypted?.compair_url || '');
            success = true;
          }
        }
      } catch (err) {
        console.warn('Failed to fetch layer by date', err);
      } finally {
        if (cancelled || !success) {
          if (rasterUrlPendingRef.current) {
            rasterUrlPendingRef.current = false;
            dec();
          }
        }
      }
    })();
    return () => {
      cancelled = true;
      if (rasterUrlPendingRef.current) {
        rasterUrlPendingRef.current = false;
        dec();
      }
    };
  }, [dateSelected, selectedLayer?.layer_id, selectedRegion]);

  useEffect(() => {
    if (!selectedLayer?.layer_id || !selectedRegion) return;
    let cancelled = false;
    inc();
    vectorUrlPendingRef.current = true;
    (async () => {
      let success = false;
      const payload = {
        layer_id: selectedLayer.layer_id,
        admbound: selectedBoundary === 'MANDAL' ? 'subdistrict' : 'district',
        state_name: selectedRegion,
      };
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
  }, [selectedLayer?.layer_id, selectedRegion, selectedBoundary]);

  useEffect(() => {
    if (!rasterUrl) return;
    let cancelled = false;

    if (rasterUrlPendingRef.current) {
      rasterUrlPendingRef.current = false;
      dec();
    }

    inc();
    cogMinMaxPendingRef.current = true; // mark that a dec() is owed
    (async () => {
      try {
        const { min, max, bbox } = await getCogMinMax(rasterUrl);
        if (!cancelled) {
          setMinVal(min);
          setMaxVal(max);
          setRasterBounds(bbox as [number, number, number, number] | null);
        }
      } catch (err) {
        console.warn('Failed to load COG min/max stats', err);
        if (cogMinMaxPendingRef.current) {
          cogMinMaxPendingRef.current = false;
          dec();
        }
      }
    })();
    return () => {
      cancelled = true;
      if (cogMinMaxPendingRef.current) {
        cogMinMaxPendingRef.current = false;
        dec();
      }
    };
  }, [rasterUrl]);

  useEffect(() => {
    if (!selectedLayer?.id) return;
    let cancelled = false;
    inc();
    rasterUrlPendingRef.current = true;
    (async () => {
      let success = false;
      try {
        const res = await getRasterURL({
          layer_id: selectedLayer?.layer_id,
          state_name: selectedRegion,
        });
        if (!cancelled && res?.status === 200 && res?.data?.code === 200) {
          setRasterUrl(res.data.rasterlayerUrl);
          success = true;
        }
      } catch (err) {
        console.warn('Failed to fetch raster URL', err);
      } finally {
        if (cancelled || !success) {
          if (rasterUrlPendingRef.current) {
            rasterUrlPendingRef.current = false;
            dec();
          }
        }
      }
    })();
    return () => {
      cancelled = true;
      if (rasterUrlPendingRef.current) {
        rasterUrlPendingRef.current = false;
        dec();
      }
    };
  }, [selectedLayer?.layer_id, selectedRegion]);

  useEffect(() => {
    if (!selectedState) return;
    const map = mapRef.current;
    if (!map) return;
    const bounds = getStateBounds(selectedState);
    if (bounds) {
      try {
        map.fitBounds(
          [
            [bounds[0], bounds[1]],
            [bounds[2], bounds[3]],
          ],
          { padding: 30, animate: false },
        );
      } catch { }
    }
  }, [selectedState]);

  const layerName = selectedLayer?.layer_name;

  const isCategoricalLayer = useMemo(() => {
    if (!layerName) return false;
    const upperName = layerName.toUpperCase();
    const layerId = selectedLayer?.layer_id?.toLowerCase();
    return (
      upperName === 'LULC' ||
      upperName === 'CROP INTENSITY' ||
      upperName === 'CROPLAND' ||
      layerId === 'cropland' ||
      upperName === 'CROP STRESS' ||
      upperName === 'CROP TYPE' ||
      upperName === 'FLOODED PADDY' ||
      layerId === 'fldpaddy'
    );
  }, [layerName, selectedLayer?.layer_id]);

  const isCropAreaLayer = useMemo(() => {
    const layerId = selectedLayer?.layer_id?.toLowerCase().trim();
    const lName = selectedLayer?.layer_name?.toLowerCase().trim();
    return Boolean(
      (layerId && CROP_AREA_LAYER_IDS.has(layerId)) ||
      (lName && CROP_AREA_LAYER_IDS.has(lName)),
    );
  }, [selectedLayer?.layer_id, selectedLayer?.layer_name]);

  const colorRamp: string[] = useMemo(() => {
    return layerName === 'LULC'
      ? LULC_COLORS
      : layerName === 'CROP INTENSITY'
        ? CROP_INTENSITY
        : layerName === 'CROPLAND' || selectedLayer?.layer_id === 'cropland'
          ? CROP_LAND
          : layerName === 'CROP STRESS'
            ? CROP_STRESS
            : layerName === 'CROP TYPE'
              ? CROP_TYPE
              : layerName === 'FLOODED PADDY' ||
                selectedLayer?.layer_id === 'fldpaddy'
                ? FLOODED_PADDY
                : layerName?.toUpperCase().includes('DPPD') ||
                  layerName === 'SOIL_M_DEV'
                  ? onlyDppdRamp
                  : defaultRamp;
  }, [layerName, selectedLayer?.layer_id, defaultRamp, onlyDppdRamp]);

  const rasterExpression = useMemo(() => {
    if (!rasterUrl || cogminVal == null || cogmaxVal == null) return null;
    const isFloodedPaddy =
      selectedLayer?.layer_name === 'FLOODED PADDY' ||
      selectedLayer?.layer_id === 'fldpaddy';
    const min = isFloodedPaddy ? 1 : cogminVal;
    const max = isFloodedPaddy ? 3 : cogmaxVal;
    return `cog://${rasterUrl}#color:${JSON.stringify(colorRamp)},${min},${max},c`;
  }, [rasterUrl, colorRamp, cogminVal, cogmaxVal, selectedLayer]);

  useEffect(() => {
    if (!containerRef.current || !centerLatLong?.lat || !centerLatLong?.long)
      return;
    if (mapRef.current) return;

    ensureProtocols();

    const isMobileView =
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 767px)').matches;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: (isDark ? DARK_BASEMAP_STYLE : LIGHT_BASEMAP_STYLE) as any,
      center: [Number(centerLatLong.long), Number(centerLatLong.lat)],
      zoom: 6.5,
      minZoom: isMobileView ? 5 : 6,
      ...(isMobileView ? { maxZoom: 12 } : {}),
      maxBounds: BASEMAP_BOUNDS,
      attributionControl: { compact: true },
    });

    mapRef.current = map;

    const onLoad = () => setMapLoaded(true);
    map.on('load', onLoad);

    if (selectedState) {
      const bbox = getStateBounds(selectedState);
      if (bbox) {
        map.fitBounds(
          [
            [bbox[0], bbox[1]],
            [bbox[2], bbox[3]],
          ],
          { padding: isMobileView ? 16 : 50, animate: false },
        );
      }
    }

    return () => {
      setMapLoaded(false);
      try {
        map.off('load', onLoad);
        map.remove();
      } catch { }
      mapRef.current = null;
    };
  }, [centerLatLong?.lat, centerLatLong?.long]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    let lastCallTime = 0;
    let lastDispatched = { pixel: null as number | null, lat: '', long: '' };

    const onMouseMove = async (e: maplibregl.MapMouseEvent) => {
      if (!rasterUrlRef.current) return;

      const now = Date.now();
      if (now - lastCallTime < 100) return;
      lastCallTime = now;

      try {
        const v = await locationValues(
          rasterUrlRef.current,
          { latitude: e.lngLat.lat, longitude: e.lngLat.lng },
          map.getZoom(),
        );

        const pixel = Array.isArray(v) ? Number(v[0]) : null;
        const latStr = Number(e.lngLat?.lat).toFixed(2);
        const longStr = Number(e.lngLat?.lng).toFixed(2);

        // Store full precision hover data
        lastHoverRef.current = {
          lat: e.lngLat.lat,
          lng: e.lngLat.lng,
          pixel,
          timestamp: Date.now(),
        };

        // console.log('[Hover]', {
        //   lat: e.lngLat.lat,
        //   lng: e.lngLat.lng,
        //   pixel,
        //   zoom: map.getZoom(),
        // });

        if (pixel !== null) {
          if (
            lastDispatched.pixel !== pixel ||
            lastDispatched.lat !== latStr ||
            lastDispatched.long !== longStr
          ) {
            lastDispatched = { pixel, lat: latStr, long: longStr };
            dispatch(
              setRasterDetailsOnMouseOver({
                pixel,
                lat: latStr,
                long: longStr,
              }),
            );
          }
        }

        if (pixel !== null && !isNaN(pixel)) {
          map.getCanvas().style.cursor = 'pointer';
        } else {
          map.getCanvas().style.cursor = '';
        }
      } catch {
        map.getCanvas().style.cursor = '';
      }
    };

    const onMouseLeave = () => {
      map.getCanvas().style.cursor = '';
      lastDispatched = { pixel: null, lat: '', long: '' };
    };

    const createMarkerElement = () => {
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const root = createRoot(el);
      root.render(
        <MapPinIcon
          size={25}
          strokeWidth={2.2}
          className="text-red-700 drop-shadow-md"
        />,
      );
      return el;
    };

    const onClick = async (e: maplibregl.MapMouseEvent) => {
      if (!rasterUrlRef.current) return;

      // Only open the right panel when clicking within a known district boundary.
      // Clicking on an area outside the loaded raster/district layer should be a no-op.
      const hasDistrictFill = Boolean(map.getLayer('district-fill'));
      const boundaryFeatures = hasDistrictFill
        ? map.queryRenderedFeatures(e.point, {
          layers: ['district-fill'],
        })
        : [];

      if (hasDistrictFill && !boundaryFeatures.length) return;

      if (!hasDistrictFill && rasterBounds) {
        const [minLng, minLat, maxLng, maxLat] = rasterBounds;
        if (
          e.lngLat.lng < minLng ||
          e.lngLat.lng > maxLng ||
          e.lngLat.lat < minLat ||
          e.lngLat.lat > maxLat
        ) {
          return;
        }
      }

      const lat = e.lngLat.lat;
      const lng = e.lngLat.lng;

      if (markerRef.current) {
        markerRef.current.setLngLat([lng, lat]);
      } else {
        markerRef.current = new Marker({
          element: createMarkerElement(),
          anchor: 'bottom',
        })
          .setLngLat([lng, lat])
          .addTo(map);
      }

      dispatch(setRasterDetailsOnClick(null));
      dispatch(setRasterDetailsLoading(true));
      dispatch(setIsLeftPanelOpen(false));
      dispatch(setIsDrawerOpen(true));

      // 10s fallback timer
      const loadingTimeout = setTimeout(() => {
        dispatch(setRasterDetailsLoading(false));
      }, 10000);

      // Ease/pan map center to clicked location
      try {
        map.easeTo({ center: [lng, lat], duration: 1000 });
      } catch (err) {
        console.warn('Failed to ease to clicked point on raster map:', err);
      }

      // Use the last hover coordinate if click follows hover within 2000ms
      const hover = lastHoverRef.current;
      const isRecentHover = hover && Date.now() - hover.timestamp < 2000;
      const samplePoint = isRecentHover
        ? { lat: hover.lat, lng: hover.lng }
        : { lat, lng };

      try {
        const [geoDetails, rasterValue] = await Promise.all([
          reverseGeocodeDetails(samplePoint.lat, samplePoint.lng),
          locationValues(
            rasterUrlRef.current,
            { latitude: samplePoint.lat, longitude: samplePoint.lng },
            map.getZoom(),
          ),
        ]);

        const boundaryProps = boundaryFeatures[0]?.properties || {};
        const clickedDistrict =
          geoDetails?.district ||
          boundaryProps.district_name ||
          boundaryProps.subdistrict_name ||
          selectedRegion;

        const clickedSubdistrict =
          geoDetails?.subdistrict ||
          boundaryProps.subdistrict_name;

        let region_name: string;
        if (geoDetails?.displayName) {
          region_name = cleanRegionName(geoDetails.displayName);
        } else if (geoDetails?.name) {
          region_name = geoDetails.name;
          if (
            clickedDistrict &&
            !region_name.toLowerCase().includes(clickedDistrict.toLowerCase())
          ) {
            region_name = `${region_name}, ${clickedDistrict}`;
          }
        } else if (
          boundaryProps.subdistrict_name &&
          boundaryProps.district_name
        ) {
          region_name = `${boundaryProps.subdistrict_name}, ${boundaryProps.district_name}`;
        } else if (clickedDistrict) {
          region_name = clickedDistrict;
        } else {
          region_name = 'Unknown location';
        }

        // If the top place name (first segment) matches the district, but we have a subdistrict from boundary or geo,
        // use the subdistrict as the place name so sidepanel displays the specific place and district properly
        const firstSegment = region_name.split(',')[0].trim().toLowerCase();
        if (
          clickedDistrict &&
          firstSegment === clickedDistrict.toLowerCase() &&
          clickedSubdistrict &&
          clickedSubdistrict.toLowerCase() !== clickedDistrict.toLowerCase()
        ) {
          region_name = `${clickedSubdistrict}, ${region_name}`;
        }

        let pixel = Array.isArray(rasterValue)
          ? Number(rasterValue[0])
          : Number(rasterValue || 0);

        if (pixel === null || pixel === undefined || isNaN(pixel)) {
          pixel = 0;
        }

        console.log('[Click vs Hover Compare]', {
          hoverLat: hover?.lat,
          hoverLng: hover?.lng,
          clickLat: lat,
          clickLng: lng,
          sampleLat: samplePoint.lat,
          sampleLng: samplePoint.lng,
          hoverPixel: hover?.pixel,
          clickPixel: pixel,
          zoom: map.getZoom(),
        });

        dispatch(
          setRasterDetailsOnClick({
            lat: samplePoint.lat,
            lng: samplePoint.lng,
            region_name,
            pixel,
            district: clickedDistrict,
            subdistrict: clickedSubdistrict,
          }),
        );
      } catch (err) {
        console.error('Error during map click processing:', err);
      } finally {
        clearTimeout(loadingTimeout);
        dispatch(setRasterDetailsLoading(false));
      }
    };

    map.on('mousemove', onMouseMove);
    map.on('mouseout', onMouseLeave);
    map.on('click', onClick);

    return () => {
      try {
        map.off('mousemove', onMouseMove);
        map.off('mouseout', onMouseLeave);
        map.off('click', onClick);
      } catch { }
    };
  }, [mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !rasterExpression) return;

    // Hand-off: drain the pending getCogMinMax dec() right before adding
    // the rendering inc() so the spinner stays on with zero gap.
    if (cogMinMaxPendingRef.current) {
      cogMinMaxPendingRef.current = false;
      dec();
    }

    inc();
    let finished = false;

    const startTime = performance.now();

    const done = () => {
      if (finished) return;
      finished = true;
      map.off('render', checkLoading);
      map.off('idle', checkLoading);

      const duration = performance.now() - startTime;
      console.log(
        `[Performance] Raster layer 'cogRaster' loaded in ${duration.toFixed(0)}ms`,
      );
      dec();
    };

    const checkLoading = () => {
      if (finished) return;
      if (map.loaded() && map.areTilesLoaded()) {
        done();
      }
    };

    map.on('render', checkLoading);
    map.on('idle', checkLoading);

    // Hard safety cap: 120s is generous for the worst throttled connection.
    const safetyTimer = setTimeout(done, 120_000);

    try {
      if (map.getLayer('cog-raster')) map.removeLayer('cog-raster');
      if (map.getSource('cogRaster')) map.removeSource('cogRaster');

      map.addSource('cogRaster', {
        type: 'raster',
        url: rasterExpression,
        tileSize: 256,
      });

      const beforeId = map.getLayer('district-outline')
        ? 'district-outline'
        : map.getLayer('india-outline')
          ? 'india-outline'
          : undefined;

      map.addLayer(
        {
          id: 'cog-raster',
          type: 'raster',
          source: 'cogRaster',
          paint: { 'raster-opacity': 1 },
        },
        beforeId,
      );

      // Initial check in case cached synchronously
      if (map.loaded() && map.areTilesLoaded()) {
        done();
      }
    } catch (err) {
      console.warn('Raster layer error', err);
      clearTimeout(safetyTimer);
      done();
    }

    return () => {
      clearTimeout(safetyTimer);
      map.off('render', checkLoading);
      map.off('idle', checkLoading);
      if (!finished) dec();
    };
  }, [mapLoaded, rasterExpression]);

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
      map.off('render', checkLoading);
      map.off('idle', onIdle);
      map.off('idle', checkLoading);

      const duration = performance.now() - startTime;
      console.log(
        `[Performance] Boundary layer 'districtBoundary' loaded in ${duration.toFixed(0)}ms`,
      );
      dec();
    };

    const checkLoading = () => {
      if (finished) return;
      if (map.loaded() && map.areTilesLoaded()) {
        done();
      }
    };

    // Hard safety cap: 90s
    const safetyTimer = setTimeout(done, 90000);

    const getBoundaryFeaturesOnClick = (
      e: maplibregl.MapMouseEvent & {
        features?: maplibregl.MapGeoJSONFeature[];
      },
    ) => {
      const f = e.features?.[0];
      const pointFeatures = map.getLayer('district-fill')
        ? map.queryRenderedFeatures(e.point, {
          layers: ['district-fill'],
        })
        : [];
      if (!f || !pointFeatures.length) return;

      if (f.geometry) {
        zoomToFeature(map, f.geometry, f?.properties?.centroid);
      }

      dispatch(setVectorDetailsOnClick(f.properties));
      dispatch(setIsLeftPanelOpen(false));
      dispatch(setIsDrawerOpen(true));
    };

    const onIdle = () => {
      if (finished) return;
    };

    map.on('render', checkLoading);
    map.on('idle', onIdle);
    map.on('idle', checkLoading);

    (async () => {
      const layerName = await fetchSourceLayerName(vectorUrl);
      if (!layerName) {
        console.warn(
          'Vector layer setup: could not resolve source-layer for',
          vectorUrl,
        );
        clearTimeout(safetyTimer);
        done();
        return;
      }

      dynamicSourceLayerRef.current = layerName;

      try {
        if (map.getLayer('district-fill')) map.removeLayer('district-fill');
        if (map.getLayer('district-outline'))
          map.removeLayer('district-outline');
        if (map.getSource('districtBoundary'))
          map.removeSource('districtBoundary');
        if (map.getSource('districtBoundaryFill'))
          map.removeSource('districtBoundaryFill');

        map.addSource('districtBoundary', {
          type: 'vector',
          url: `pmtiles://${vectorUrl}`,
        });

        map.addLayer({
          id: 'district-outline',
          type: 'line',
          source: 'districtBoundary',
          'source-layer': layerName,
          paint: { 'line-color': '#f2f2f2', 'line-width': 0.5 },
        });

        // Add a separate source for the fill, restricted to the raster bounds if available
        const fillSourceId = rasterBounds
          ? 'districtBoundaryFill'
          : 'districtBoundary';
        if (rasterBounds) {
          map.addSource('districtBoundaryFill', {
            type: 'vector',
            url: `pmtiles://${vectorUrl}`,
            bounds: rasterBounds,
          });
        }

        const beforeFillId = map.getLayer('cog-raster')
          ? 'cog-raster'
          : map.getLayer('district-outline')
            ? 'district-outline'
            : undefined;

        const fillOpacity = isCategoricalLayer || isCropAreaLayer ? 0 : 0.8;

        map.addLayer(
          {
            id: 'district-fill',
            type: 'fill',
            source: fillSourceId,
            'source-layer': layerName,
            paint: { 'fill-color': '#cccccc', 'fill-opacity': fillOpacity },
          },
          beforeFillId,
        );

        map.on('click', 'district-fill', getBoundaryFeaturesOnClick);

        // Initial check in case cached synchronously
        if (map.loaded() && map.areTilesLoaded()) {
          done();
        }
      } catch (err) {
        console.warn('District outline error', err);
        clearTimeout(safetyTimer);
        done();
      }
    })();

    return () => {
      clearTimeout(safetyTimer);
      if (!finished) dec();
      map.off('render', checkLoading);
      map.off('idle', onIdle);
      map.off('idle', checkLoading);
      try {
        map.off('click', 'district-fill', getBoundaryFeaturesOnClick);
      } catch { }
      try {
        const m = mapRef.current;
        if (m) {
          if (m.getLayer('district-fill')) m.removeLayer('district-fill');
          if (m.getLayer('district-outline')) m.removeLayer('district-outline');
          if (m.getSource('districtBoundaryFill')) {
            m.removeSource('districtBoundaryFill');
          }
          if (m.getSource('districtBoundary')) {
            m.removeSource('districtBoundary');
          }
        }
      } catch { }
    };
  }, [mapLoaded, vectorUrl, isCategoricalLayer, isCropAreaLayer, rasterBounds]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    (async () => {
      const layerName = await fetchSourceLayerName(INDIA_BOUNDARY_URL);
      if (!layerName) {
        console.warn(
          'India boundary: could not resolve source-layer, skipping.',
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

  function renderFeatureLayer(map: maplibregl.Map, feature: any | null) {
    const sourceId = 'selectedFeatureSource';
    const fillLayerId = 'selected-feature-fill';
    const outlineLayerId = 'selected-feature-outline';

    if (!feature) {
      if (map.getLayer(fillLayerId)) map.removeLayer(fillLayerId);
      if (map.getLayer(outlineLayerId)) map.removeLayer(outlineLayerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      return;
    }

    const featureCollection = {
      type: 'FeatureCollection',
      features: [feature],
    };

    if (map.getSource(sourceId)) {
      (map.getSource(sourceId) as maplibregl.GeoJSONSource).setData(
        featureCollection as any,
      );
    } else {
      map.addSource(sourceId, {
        type: 'geojson',
        data: featureCollection as any,
      });
    }

    if (!map.getLayer(fillLayerId)) {
      map.addLayer({
        id: fillLayerId,
        type: 'fill',
        source: sourceId,
        paint: { 'fill-color': '#ff0000', 'fill-opacity': 0.25 },
      });
    }

    if (!map.getLayer(outlineLayerId)) {
      map.addLayer({
        id: outlineLayerId,
        type: 'line',
        source: sourceId,
        paint: { 'line-color': '#ff0000', 'line-width': 2.5 },
      });
    }

    map.moveLayer(fillLayerId);
    map.moveLayer(outlineLayerId);
  }

  useEffect(() => {
    if (!mapRef.current) return;
    renderFeatureLayer(mapRef.current, features);
  }, [features]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedOsmLocation || !mapLoaded) return;

    const lat = selectedOsmLocation.lat;
    const lng = selectedOsmLocation.lon;

    try {
      map.flyTo({ center: [lng, lat], zoom: 12, essential: true });
    } catch (err) {
      console.warn('Failed to fly to selected OSM location:', err);
    }

    const createMarkerElement = () => {
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const root = createRoot(el);
      root.render(
        <MapPinIcon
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
      markerRef.current = new Marker({
        element: createMarkerElement(),
        anchor: 'bottom',
      })
        .setLngLat([lng, lat])
        .addTo(map);
    }

    const rasterUrl = rasterUrlRef.current;
    if (!rasterUrl) return;
    let cancelled = false;

    (async () => {
      try {
        const rasterValue = await locationValues(rasterUrl, {
          latitude: lat,
          longitude: lng,
        });

        if (cancelled) return;

        let pixel = Array.isArray(rasterValue)
          ? Number(rasterValue[0])
          : Number(rasterValue || 0);

        if (pixel === null || pixel === undefined || isNaN(pixel)) {
          pixel = 0;
        }

        const region_name = selectedOsmLocation.name
          ? cleanRegionName(selectedOsmLocation.name)
          : 'Selected location';

        dispatch(
          setRasterDetailsOnClick({
            lat,
            lng,
            region_name,
            pixel,
            district: selectedOsmLocation.district,
            subdistrict: selectedOsmLocation.subdistrict,
          }),
        );

        dispatch(setIsLeftPanelOpen(false));
        dispatch(setIsDrawerOpen(true));
      } catch (err) {
        console.error('Error fetching raster value for OSM location:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedOsmLocation, mapLoaded, dispatch]);

  useEffect(() => {
    if (!isDrawerOpen && mapLoaded) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }

      dispatch(setSelectedOsmLocation(null));
      dispatch(setSelectedDistrictFromSearch(null));
      dispatch(setSelectedMandalFromSearch(null));
      dispatch(setRasterDetailsOnClick(null));

      const map = mapRef.current;
      if (map && selectedState) {
        const bounds = getStateBounds(selectedState);
        if (bounds) {
          try {
            map.fitBounds(
              [
                [bounds[0], bounds[1]],
                [bounds[2], bounds[3]],
              ],
              { padding: 50, animate: true, duration: 1500 },
            );
          } catch (e) {
            console.warn('Failed to zoom out on drawer close:', e);
          }
        }
      }
    }
  }, [isDrawerOpen, mapLoaded, selectedState, dispatch]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    switchBasemapStyle(map, isDark);
  }, [isDark]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};

export default RasterMapView;
