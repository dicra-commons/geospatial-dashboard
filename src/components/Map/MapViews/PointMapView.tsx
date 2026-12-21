/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 1. getblobdate = layer_type = point for fireevents
 * 2. cropfire = add date payload
 */

import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol, PMTiles } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getStateBounds, BASEMAP_BOUNDS } from '../bbox';

import { useDispatch, useSelector } from 'react-redux';
import {
  selectBoundaryFormat,
  setIsDrawerOpen,
  setIsLeftPanelOpen,
  incrementMapLoading,
  decrementMapLoading,
  selectIsDrawerOpen,
} from '@/redux/slices/drawerSlice';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';

import {
  getVectorURL,
  getCropFire,
  getWareHouse,
  getColdStorage,
} from '@/api/ApiService';

import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import {
  setFireEventsGeojson,
  setPointerCountInsidePolygon,
  setPointerMapData,
  selectSelectedOsmLocation,
  setSelectedOsmLocation,
  setSelectedDistrictFromSearch,
  setSelectedMandalFromSearch,
  selectDateFromLayerPanel,
} from '@/redux/slices/unsavedSlices';
import { getLocDetails } from '../Config';
import { useTheme } from '@/hooks/use-theme';
import { MapPin as MapPinIcon } from 'lucide-react';
import { createRoot } from 'react-dom/client';

import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';

import LIGHT_BASEMAP_STYLE from '../Basemap/basemap-grey';
import DARK_BASEMAP_STYLE from '../Basemap/basemap-dark';
import { switchBasemapStyle } from '../Basemap/switchBasemapStyle';

const isPointGeometry = (
  geometry: GeoJSON.Geometry | null,
): geometry is GeoJSON.Point => !!geometry && geometry.type === 'Point';

// Fire-events PMTiles files don't use a fixed vector layer name, e.g.
// madhyapradesh_fireevents_20200101.pmtiles stores its points in "zcta", not
// "fireevents", so read it from the archive metadata instead of hardcoding it.
// With the wrong name MapLibre loads the tiles but draws nothing.
const FIRE_DEFAULT_SOURCE_LAYER = 'fireevents';
const pointSourceLayerCache: Record<string, string> = {};

async function resolvePointSourceLayer(
  url: string,
  fallback: string,
): Promise<string> {
  if (pointSourceLayerCache[url]) return pointSourceLayerCache[url];
  try {
    const metadata = (await new PMTiles(url).getMetadata()) as any;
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
    const name = vectorLayers?.[0]?.id;
    if (name) {
      pointSourceLayerCache[url] = name;
      return name;
    }
  } catch (err) {
    console.warn('PointMapView: could not read PMTiles metadata for', url, err);
  }
  return fallback;
}

const PointMapView = () => {
  const { theme } = useTheme();

  const isDark = theme === 'dark';

  const selectedRegion = useSelector(selectSelectedRegion);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const tooltipRef = useRef<maplibregl.Popup | null>(null);

  const activeDistrictRef = useRef<maplibregl.MapGeoJSONFeature | null>(null);
  const activePointSourceRef = useRef<'fire' | null>(null);

  const dispatch = useDispatch();
  const protocolRegistered = useRef(false);

  const selectedLayer = useSelector(selectLayerDetails);
  const selectedBoundary = useSelector(selectBoundaryFormat);
  const selectedState = useSelector(selectSelectedRegion);

  const [vectorUrl, setVectorUrl] = useState<string | null>(null);
  const [fireeventUrl, setFireeventUrl] = useState<string | null>(null);
  const [warehouseUrl, setWarehouseUrl] = useState<string | null>(null);
  const [coldStorageUrl, setColdStorageUrl] = useState<string | null>(null);

  const [clickedPointId, setClickedPointId] = useState<number | null>(null);

  const regionSelectedID = useSelector(selectSelectedRegionId);
  const selectedOsmLocation = useSelector(selectSelectedOsmLocation);
  const isDrawerOpen = useSelector(selectIsDrawerOpen);
  const dateSelected = useSelector(selectDateFromLayerPanel);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  // const [vectorUrlLoading, setVectorUrlLoading] = useState(false);
  // const [pointsUrlLoading, setPointsUrlLoading] = useState(false);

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

  const [centerLatLong, setCenterLatLong] = useState({
    lat: '',
    long: '',
  });

  const [mapLoaded, setMapLoaded] = useState(false);
  const vectorUrlPendingRef = useRef(false);
  const pointUrlPendingRef = useRef(false);

  const selectedLayerRef = useRef(selectedLayer);
  useEffect(() => {
    selectedLayerRef.current = selectedLayer;
  }, [selectedLayer]);

  const fireSourceLayerRef = useRef<string>(FIRE_DEFAULT_SOURCE_LAYER);

  const fireeventUrlRef = useRef(fireeventUrl);
  useEffect(() => {
    fireeventUrlRef.current = fireeventUrl;
  }, [fireeventUrl]);

  const countPointsInsideClickedDistrict = (
    map: maplibregl.Map,
    districtFeature: maplibregl.MapGeoJSONFeature,
    pointSourceId: string,
    pointSourceLayer: string,
  ) => {
    const pointFeatures = map.querySourceFeatures(pointSourceId, {
      sourceLayer: pointSourceLayer,
    });

    let count = 0;

    pointFeatures.forEach((pt) => {
      if (!pt.geometry || pt.geometry.type !== 'Point') return;

      const turfPoint = point(pt.geometry.coordinates as [number, number]);

      if (booleanPointInPolygon(turfPoint, districtFeature as any)) {
        count++;
      }
    });

    return count;
  };

  useEffect(() => {
    if (!regionSelectedID) return;

    const locDetails = getLocDetails(regionSelectedID);

    if (locDetails) {
      setCenterLatLong((prev) => ({
        ...prev,
        lat: locDetails.latnew,
        long: locDetails.longnew,
      }));
    }
  }, [regionSelectedID]);

  // Fetch FIREEV / Warehouse URLs
  useEffect(() => {
    if (!selectedLayer?.layer_name) return;
    if (selectedLayer.layer_name === 'FIRE EVENTS' && !dateSelected) return;
    let cancelled = false;

    // Reset the clicked point when layer changes
    setClickedPointId(null);

    inc();
    pointUrlPendingRef.current = true;

    const finish = (url?: string) => {
      let success = false;
      if (!cancelled && url) {
        if (selectedLayer.layer_name === 'FIRE EVENTS') setFireeventUrl(url);
        else if (selectedLayer.layer_name === 'WAREHOUSES')
          setWarehouseUrl(url);
        else if (selectedLayer.layer_name === 'COLD STORAGE')
          setColdStorageUrl(url);
        success = true;
      }
      if (cancelled || !success) {
        if (pointUrlPendingRef.current) {
          pointUrlPendingRef.current = false;
          dec();
        }
      }
    };

    if (selectedLayer.layer_name === 'FIRE EVENTS') {
      const payload: any = {
        layer_id: selectedLayer.layer_id,
        state_name: selectedRegion,
        date: dateSelected,
      };
      getCropFire(payload)
        .then(async (res) => {
          const url: string | undefined =
            res?.status === 200 ? res.data.data : undefined;
          if (url && !cancelled) {
            fireSourceLayerRef.current = await resolvePointSourceLayer(
              url,
              FIRE_DEFAULT_SOURCE_LAYER,
            );
          }
          finish(url);
        })
        .catch(() => {
          finish();
        });
    } else if (selectedLayer.layer_name === 'WAREHOUSES') {
      const payload: any = {
        layer_id: selectedLayer.layer_id,
        state_name: selectedRegion,
      };
      getWareHouse(payload)
        .then((res) => (res?.status === 200 ? finish(res.data.data) : finish()))
        .catch(() => {
          finish();
        });
    } else if (selectedLayer.layer_name === 'COLD STORAGE') {
      const payload: any = {
        layer_id: selectedLayer.layer_id,
        state_name: selectedRegion,
      };
      getColdStorage(payload)
        .then((res) => (res?.status === 200 ? finish(res.data.data) : finish()))
        .catch(() => {
          finish();
        });
    } else {
      if (pointUrlPendingRef.current) {
        pointUrlPendingRef.current = false;
        dec();
      }
    }

    return () => {
      cancelled = true;
      if (pointUrlPendingRef.current) {
        pointUrlPendingRef.current = false;
        dec();
      }
    };
  }, [
    selectedLayer?.layer_name,
    selectedLayer?.layer_id,
    selectedRegion,
    dateSelected,
  ]);

  // Fetch Vector URL
  useEffect(() => {
    if (!selectedLayer?.id) return;
    let cancelled = false;
    inc();
    vectorUrlPendingRef.current = true;
    (async () => {
      let success = false;
      try {
        const payload: any = {
          layer_id: selectedLayer.layer_id,
          admbound: selectedBoundary === 'MANDAL' ? 'subdistrict' : 'district',
          state_name: selectedRegion,
        };
        const res = await getVectorURL(payload);
        if (!cancelled && res?.status === 200 && res.data.code === 200) {
          setVectorUrl(res.data.vectorUrl);
          success = true;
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
  }, [selectedLayer?.id, selectedBoundary, selectedRegion]);

  // Build Tooltip HTML (ShadCN style)
  const buildFireTooltipHTML = (props: any) => {
    if (!props) return '<div>No data</div>';

    const date = props.acq_date || props.ACQ_DATE || props.date || 'N/A';
    const frp = props.FRP || props.frp || 'N/A';

    return `
    <div class="rounded-md bg-white shadow-lg border px-4 py-3">
      <div class="text-sm font-semibold text-gray-800 mb-1">Fire Event</div>
      <div class="text-xs text-gray-700">
        <span class="font-medium">Date :</span> <span class="font-mono">${date}</span> 
      </div>
      <div class="text-xs text-gray-700 mt-1">
        <span class="font-medium">FRP :</span> <span class="font-mono">${frp}</span> 
      </div>
    </div>
  `;
  };

  const buildWarehouseTooltip = (props: any) => {
    const name = props['Infrastructure Name'] || 'N/A';
    const capacity = props['Total Storage Capacity (MT)'] || 'N/A';
    const district = props['Infrastructure District Name'] || 'N/A';

    return `
    <div class="rounded-md bg-white shadow-lg border px-4 py-3">
      <div class="text-sm font-semibold text-gray-800 mb-1">${name}</div>
      <div class="text-xs text-gray-700">
        <span class="font-medium">Capacity :</span> <span class="font-mono">${capacity}</span>  MT
      </div>
      <div class="text-xs text-gray-700 mt-1">
        <span class="font-medium">District :</span> ${district}
      </div>
    </div>
  `;
  };

  const buildColdStorageTooltip = (props: any) => {
    const name = props['NameofProject'] || 'N/A';
    const capacity = props['StateName'] || 'N/A';
    const district = props['DistrictName'] || 'N/A';

    return `
    <div class="rounded-md bg-white shadow-lg border px-4 py-3">
      <div class="text-sm font-semibold text-gray-800 mb-1">${name}</div>
      <div class="text-xs text-gray-700">
        <span class="font-medium">Capacity :</span> <span class="font-mono">${capacity}</span>  MT
      </div>
      <div class="text-xs text-gray-700 mt-1">
        <span class="font-medium">District :</span> ${district}
      </div>
    </div>
  `;
  };

  // Create / Init Map
  useEffect(() => {
    if (!containerRef.current || !centerLatLong?.lat || !centerLatLong?.long)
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

    tooltipRef.current = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
    });

    const onLoad = () => {
      setMapLoaded(true);
    };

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
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      try {
        tooltipRef.current?.remove();
        map.off('load', onLoad);
        map.remove();
      } catch { }
      mapRef.current = null;
    };
  }, [centerLatLong?.lat, centerLatLong?.long]);

  // Listen to OSM search location selection in Point mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (!selectedOsmLocation) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }

      // Reset map view to state bounds
      if (selectedState) {
        const bounds = getStateBounds(selectedState);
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
            console.warn('Failed to zoom out on location clear:', e);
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
      markerRef.current = new maplibregl.Marker({
        element: createMarkerElement(),
        anchor: 'bottom',
      })
        .setLngLat([lng, lat])
        .addTo(map);
    }
  }, [selectedOsmLocation, mapLoaded]);

  // RESET MAP VIEW AND CLEAR SEARCH ON DRAWER CLOSE
  useEffect(() => {
    if (!isDrawerOpen && mapLoaded) {
      // Clear marker
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }

      // Reset OSM search selection in Redux
      dispatch(setSelectedOsmLocation(null));
      dispatch(setSelectedDistrictFromSearch(null));
      dispatch(setSelectedMandalFromSearch(null));

      // Reset map view to state bounds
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
  }, [isDrawerOpen, mapLoaded, selectedState, dispatch]);

  // Update Vector Layer (Districts)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !vectorUrl) return;

    if (vectorUrlPendingRef.current) {
      vectorUrlPendingRef.current = false;
      dec();
    }

    inc();
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      map.off('render', checkLoading);
      map.off('idle', checkLoading);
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

    const timer = setTimeout(done, 90000);

    const onClickDistrict = (
      e: maplibregl.MapMouseEvent & { features?: any[] },
    ) => {
      if (
        selectedLayerRef.current?.layer_name !== 'FIRE EVENTS' ||
        !fireeventUrlRef.current
      ) {
        return;
      }

      const districtFeature = e.features?.[0];
      if (!districtFeature) return;

      const regionProperty = districtFeature.properties;
      activeDistrictRef.current = districtFeature;

      dispatch(setPointerMapData(null));
      activePointSourceRef.current = 'fire';

      const count = countPointsInsideClickedDistrict(
        map,
        districtFeature,
        'firePoints',
        fireSourceLayerRef.current,
      );

      dispatch(
        setPointerCountInsidePolygon({
          regionProperty,
          count,
        }),
      );

      dispatch(setIsDrawerOpen(true));
      dispatch(setIsLeftPanelOpen(false));
    };

    const onMouseEnterDistrict = () => {
      map.getCanvas().style.cursor = 'pointer';
    };

    const onMouseLeaveDistrict = () => {
      map.getCanvas().style.cursor = '';
    };

    try {
      if (map.getLayer('district-fill')) map.removeLayer('district-fill');
      if (map.getLayer('district-outline')) map.removeLayer('district-outline');
      if (map.getSource('districts')) map.removeSource('districts');

      map.addSource('districts', {
        type: 'vector',
        url: `pmtiles://${vectorUrl}`,
      });

      map.addLayer({
        id: 'district-outline',
        type: 'line',
        source: 'districts',
        'source-layer': 'zcta',
        paint: { 'line-color': '#d65522', 'line-width': 1 },
      });

      map.addLayer({
        id: 'district-fill',
        type: 'fill',
        source: 'districts',
        'source-layer': 'zcta',
        paint: {
          'fill-color': '#000000',
          'fill-opacity': 0,
        },
      });

      map.on('click', 'district-fill', onClickDistrict);
      map.on('mouseenter', 'district-fill', onMouseEnterDistrict);
      map.on('mouseleave', 'district-fill', onMouseLeaveDistrict);

      // Initial check in case cached synchronously
      if (map.loaded() && map.areTilesLoaded()) {
        done();
      }

      return () => {
        clearTimeout(timer);
        if (!finished) dec();
        map.off('render', checkLoading);
        map.off('idle', checkLoading);
        try {
          map.off('click', 'district-fill', onClickDistrict);
          map.off('mouseenter', 'district-fill', onMouseEnterDistrict);
          map.off('mouseleave', 'district-fill', onMouseLeaveDistrict);
        } catch { }
      };
    } catch (err) {
      console.warn('District layer setup error:', err);
      clearTimeout(timer);
      done();
    }
  }, [mapLoaded, vectorUrl]);

  // Load India Boundary Layer once map is loaded
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const boundaryUrl =
      import.meta.env.VITE_REACT_INDIA_BOUNDARY_URL +
      '/parameters-v3/boundary/india_state_boundary.pmtiles';

    try {
      if (map.getLayer('india-outline')) {
        map.removeLayer('india-outline');
      }
      if (map.getSource('indiaBoundary')) {
        map.removeSource('indiaBoundary');
      }

      map.addSource('indiaBoundary', {
        type: 'vector',
        url: `pmtiles://${boundaryUrl}`,
      });

      map.addLayer({
        id: 'india-outline',
        type: 'line',
        source: 'indiaBoundary',
        'source-layer': 'zcta',
        paint: { 'line-color': '#d65522', 'line-width': 0.5 },
      });
    } catch (err) {
      console.warn('India boundary error', err);
    }
  }, [mapLoaded]);

  // Update Point Layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !selectedLayer?.layer_name) return;

    let hasPointLayer = false;
    if (selectedLayer.layer_name === 'FIRE EVENTS' && fireeventUrl)
      hasPointLayer = true;
    if (selectedLayer.layer_name === 'WAREHOUSES' && warehouseUrl)
      hasPointLayer = true;
    if (selectedLayer.layer_name === 'COLD STORAGE' && coldStorageUrl)
      hasPointLayer = true;

    if (hasPointLayer && pointUrlPendingRef.current) {
      pointUrlPendingRef.current = false;
      dec();
    }

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      map.off('render', checkLoading);
      map.off('idle', checkLoading);
      dec();
    };

    const checkLoading = () => {
      if (finished) return;
      if (map.loaded() && map.areTilesLoaded()) {
        done();
      }
    };

    if (hasPointLayer) {
      inc();
      map.on('render', checkLoading);
      map.on('idle', checkLoading);
    }

    const timer = setTimeout(done, 90000);

    let cleanupFire: (() => void) | null = null;
    let cleanupWH: (() => void) | null = null;
    let cleanupCS: (() => void) | null = null;

    const cleanupPoints = () => {
      try {
        if (map.getLayer('firePoints-layer'))
          map.removeLayer('firePoints-layer');
        if (map.getSource('firePoints')) map.removeSource('firePoints');

        if (map.getLayer('whPoints-layer')) map.removeLayer('whPoints-layer');
        if (map.getSource('whPoints')) map.removeSource('whPoints');

        if (map.getLayer('cldStorage-layer'))
          map.removeLayer('cldStorage-layer');
        if (map.getSource('cldStorage')) map.removeSource('cldStorage');
      } catch {
        // Map style may already be destroyed/removed
      }
    };

    cleanupPoints();

    // 1. FIRE EVENTS
    if (selectedLayer.layer_name === 'FIRE EVENTS' && fireeventUrl) {
      const onMouseMoveFire = (
        e: maplibregl.MapMouseEvent & { features?: any[] },
      ) => {
        const feature = e.features?.[0];
        if (!feature) return;

        tooltipRef.current
          ?.setLngLat(e.lngLat)
          .setHTML(buildFireTooltipHTML(feature.properties))
          .addTo(map);
      };

      const onMouseLeaveFire = () => {
        tooltipRef.current?.remove();
        map.getCanvas().style.cursor = '';
      };

      const onMouseEnterFire = () => {
        map.getCanvas().style.cursor = 'pointer';
      };

      const onClickFire = (
        e: maplibregl.MapMouseEvent & { features?: any[] },
      ) => {
        const feature = e.features?.[0];
        if (!feature) return;

        const fpGeometry = feature?.geometry;
        dispatch(setFireEventsGeojson(fpGeometry));

        const props = feature.properties || {};
        const id =
          props.ID ||
          props.id ||
          props.latitude ||
          props.LATITUDE ||
          feature.id;

        setClickedPointId(id);
        dispatch(setPointerMapData(props));

        if (activeDistrictRef.current) {
          if (isPointGeometry(feature.geometry)) {
            const isInside = booleanPointInPolygon(
              point(feature.geometry.coordinates),
              activeDistrictRef.current as any,
            );

            if (!isInside) {
              const updatedCount = countPointsInsideClickedDistrict(
                map,
                activeDistrictRef.current,
                'firePoints',
                fireSourceLayerRef.current,
              );

              dispatch(setPointerCountInsidePolygon(updatedCount));
            }
          }
        }

        dispatch(setIsDrawerOpen(true));
        dispatch(setIsLeftPanelOpen(false));
      };

      try {
        map.addSource('firePoints', {
          type: 'vector',
          url: `pmtiles://${fireeventUrl}`,
        });

        map.addLayer({
          id: 'firePoints-layer',
          type: 'circle',
          source: 'firePoints',
          'source-layer': fireSourceLayerRef.current,
          paint: {
            'circle-radius': [
              'case',
              ['==', ['get', 'latitude'], clickedPointId || -1],
              8,
              5,
            ],
            'circle-color': '#ff4500',
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff',
          },
        });

        map.on('mousemove', 'firePoints-layer', onMouseMoveFire);
        map.on('mouseleave', 'firePoints-layer', onMouseLeaveFire);
        map.on('mouseenter', 'firePoints-layer', onMouseEnterFire);
        map.on('click', 'firePoints-layer', onClickFire);

        if (timer) {
          map.once('idle', () => {
            if (timer) clearTimeout(timer);
            done();
          });
        }

        cleanupFire = () => {
          try {
            map.off('mousemove', 'firePoints-layer', onMouseMoveFire);
            map.off('mouseleave', 'firePoints-layer', onMouseLeaveFire);
            map.off('mouseenter', 'firePoints-layer', onMouseEnterFire);
            map.off('click', 'firePoints-layer', onClickFire);
            tooltipRef.current?.remove();
          } catch { }
        };
      } catch (err) {
        console.warn('Fire points setup error:', err);
        if (timer) clearTimeout(timer);
        done();
      }
    }

    // 2. WAREHOUSES
    if (selectedLayer.layer_name === 'WAREHOUSES' && warehouseUrl) {
      const onMouseMoveWH = (
        e: maplibregl.MapMouseEvent & { features?: any[] },
      ) => {
        const feature = e.features?.[0];
        if (!feature) return;

        tooltipRef.current
          ?.setLngLat(e.lngLat)
          .setHTML(buildWarehouseTooltip(feature.properties))
          .addTo(map);
      };

      const onMouseLeaveWH = () => {
        tooltipRef.current?.remove();
        map.getCanvas().style.cursor = '';
      };

      const onMouseEnterWH = () => {
        map.getCanvas().style.cursor = 'pointer';
      };

      const onClickWH = (
        e: maplibregl.MapMouseEvent & { features?: any[] },
      ) => {
        const feature = e.features?.[0];
        if (!feature) return;

        const props = feature.properties || {};
        const id =
          props.ID ||
          props.id ||
          props.latitude ||
          props.LATITUDE ||
          feature.id;

        setClickedPointId(id);
        dispatch(setPointerMapData(props));
        dispatch(setIsDrawerOpen(true));
        dispatch(setIsLeftPanelOpen(false));
      };

      try {
        map.addSource('whPoints', {
          type: 'vector',
          url: `pmtiles://${warehouseUrl}`,
        });

        map.addLayer({
          id: 'whPoints-layer',
          type: 'circle',
          source: 'whPoints',
          'source-layer': 'zcta',
          paint: {
            'circle-radius': [
              'case',
              ['==', ['get', 'ID'], clickedPointId || -1],
              8,
              5,
            ],
            'circle-color': '#ff4500',
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff',
          },
        });

        map.on('mousemove', 'whPoints-layer', onMouseMoveWH);
        map.on('mouseleave', 'whPoints-layer', onMouseLeaveWH);
        map.on('mouseenter', 'whPoints-layer', onMouseEnterWH);
        map.on('click', 'whPoints-layer', onClickWH);

        if (timer) {
          map.once('idle', () => {
            if (timer) clearTimeout(timer);
            done();
          });
        }

        cleanupWH = () => {
          try {
            map.off('mousemove', 'whPoints-layer', onMouseMoveWH);
            map.off('mouseleave', 'whPoints-layer', onMouseLeaveWH);
            map.off('mouseenter', 'whPoints-layer', onMouseEnterWH);
            map.off('click', 'whPoints-layer', onClickWH);
            tooltipRef.current?.remove();
          } catch { }
        };
      } catch (err) {
        console.warn('Warehouse points setup error:', err);
        if (timer) clearTimeout(timer);
        done();
      }
    }

    // 3. COLD STORAGE
    if (selectedLayer.layer_name === 'COLD STORAGE' && coldStorageUrl) {
      const onMouseMoveCS = (
        e: maplibregl.MapMouseEvent & { features?: any[] },
      ) => {
        const feature = e.features?.[0];
        if (!feature) return;

        tooltipRef.current
          ?.setLngLat(e.lngLat)
          .setHTML(buildColdStorageTooltip(feature.properties))
          .addTo(map);
      };

      const onMouseLeaveCS = () => {
        tooltipRef.current?.remove();
        map.getCanvas().style.cursor = '';
      };

      const onMouseEnterCS = () => {
        map.getCanvas().style.cursor = 'pointer';
      };

      const onClickCS = (
        e: maplibregl.MapMouseEvent & { features?: any[] },
      ) => {
        const feature = e.features?.[0];
        if (!feature) return;

        const props = feature.properties || {};
        const id =
          props.ID ||
          props.id ||
          props.latitude ||
          props.LATITUDE ||
          feature.id;

        setClickedPointId(id);
        dispatch(setPointerMapData(props));
        dispatch(setIsDrawerOpen(true));
        dispatch(setIsLeftPanelOpen(false));
      };

      try {
        map.addSource('cldStorage', {
          type: 'vector',
          url: `pmtiles://${coldStorageUrl}`,
        });

        map.addLayer({
          id: 'cldStorage-layer',
          type: 'circle',
          source: 'cldStorage',
          'source-layer': 'zcta',
          paint: {
            'circle-radius': [
              'case',
              ['==', ['get', 'ID'], clickedPointId || -1],
              8,
              5,
            ],
            'circle-color': '#ff4500',
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff',
          },
        });

        map.on('mousemove', 'cldStorage-layer', onMouseMoveCS);
        map.on('mouseleave', 'cldStorage-layer', onMouseLeaveCS);
        map.on('mouseenter', 'cldStorage-layer', onMouseEnterCS);
        map.on('click', 'cldStorage-layer', onClickCS);

        if (timer) {
          map.once('idle', () => {
            if (timer) clearTimeout(timer);
            done();
          });
        }

        cleanupCS = () => {
          try {
            map.off('mousemove', 'cldStorage-layer', onMouseMoveCS);
            map.off('mouseleave', 'cldStorage-layer', onMouseLeaveCS);
            map.off('mouseenter', 'cldStorage-layer', onMouseEnterCS);
            map.off('click', 'cldStorage-layer', onClickCS);
            tooltipRef.current?.remove();
          } catch { }
        };
      } catch (err) {
        console.warn('Cold storage points setup error:', err);
        if (timer) clearTimeout(timer);
        done();
      }
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (hasPointLayer && !finished) dec();
      map.off('render', checkLoading);
      map.off('idle', checkLoading);
      cleanupPoints();
      if (cleanupFire) cleanupFire();
      if (cleanupWH) cleanupWH();
      if (cleanupCS) cleanupCS();
    };
  }, [
    mapLoaded,
    selectedLayer?.layer_name,
    fireeventUrl,
    warehouseUrl,
    coldStorageUrl,
  ]);

  // Update Highlight Radius on Point Selection
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !selectedLayer?.layer_name) return;

    let layerId = '';
    let matchField = '';

    if (selectedLayer.layer_name === 'FIRE EVENTS') {
      layerId = 'firePoints-layer';
      matchField = 'latitude';
    } else if (selectedLayer.layer_name === 'WAREHOUSES') {
      layerId = 'whPoints-layer';
      matchField = 'ID';
    } else if (selectedLayer.layer_name === 'COLD STORAGE') {
      layerId = 'cldStorage-layer';
      matchField = 'ID';
    }

    if (layerId && map.getLayer(layerId)) {
      try {
        map.setPaintProperty(layerId, 'circle-radius', [
          'case',
          ['==', ['get', matchField], clickedPointId || -1],
          8,
          5,
        ]);
      } catch (err) {
        console.warn('Failed to update circle radius paint property:', err);
      }
    }
  }, [mapLoaded, clickedPointId, selectedLayer?.layer_name]);

  // Update basemap based on theme
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    switchBasemapStyle(map, isDark);
  }, [isDark]);

  // Fit bounds when state changes
  useEffect(() => {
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
          { padding: 30 },
        );
      } catch (e) {
        // console.log('e', e);
      }
    }
  }, [selectedState]);

  return (
    <div className="w-full h-full relative">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};

export default PointMapView;
