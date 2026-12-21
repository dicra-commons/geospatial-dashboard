/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */

import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { motion, AnimatePresence } from 'framer-motion';

import {
  setIsDrawerOpen,
  setTileFormat,
  setZStatForCustomShape,
} from '@/redux/slices/drawerSlice';
import {
  setFeatureDetailsForShapeOutline,
  setVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';
import {
  setLayerDetails,
  setRasterDetailsOnClick,
} from '@/redux/slices/rasterSlice';
import {
  setCustomShapeGeojson,
  setPointerMapData,
  setSelectedOsmLocation,
} from '@/redux/slices/unsavedSlices';
import {
  selectDynamicStateRoute,
  setDynamicStateRoute,
  setRegionDisplayName,
  setSelectedRegion,
  setSelectedRegionId,
} from '@/redux/slices/statesSlice';
import { stateBBox } from '../bbox';

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { MapPin, X, Loader2, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getConfig,
  getDistrictList,
  getMandalList,
  getLocDetails,
} from '../Config';
import { allRegionsStatic } from './allRegionsStatic';
import { validStates } from '@/layout/validStates';
import { useLocation, useNavigate } from 'react-router-dom';

interface Region {
  name: string;
  id: number;
  region_req_name: string;
  type: string;
}

interface MapSelectPageProps {
  setShowDialog?: (open: boolean) => void;
}

// Helper function to normalize region names for matching
const normalizeRegionName = (name: string): string => {
  return name.toUpperCase().replace(/\s+/g, '').replace(/&/g, '');
};

// Helper function to find region in allRegions by name
const findRegionByName = (
  regions: Region[],
  stateName: string,
): Region | undefined => {
  const normalizedSearch = normalizeRegionName(stateName);
  return regions.find(
    (region) => normalizeRegionName(region.name) === normalizedSearch,
  );
};

const MapSelectPage: React.FC<MapSelectPageProps> = ({ setShowDialog }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const protocolRegistered = useRef(false);

  const selectedFidRef = useRef<number | null>(null);

  const allRegions = allRegionsStatic;
  const [search, setSearch] = useState('');
  const [selectedRegionFromDropdown, setSelectedRegionFromDropdown] =
    useState<Region | null>(null);

  const selectedRegionRef = useRef<Region | null>(null);

  useEffect(() => {
    selectedRegionRef.current = selectedRegionFromDropdown;
  }, [selectedRegionFromDropdown]);

  const [isLargeScreen, setIsLargeScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    const handleResize = () => {
      setIsLargeScreen(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const dynamicStateRouteFromURL = useSelector(selectDynamicStateRoute);

  const pmtilesUrl =
    import.meta.env.VITE_REACT_INDIA_BOUNDARY_URL +
    '/parameters-v3/boundary/india_state_boundary.pmtiles';

  const getIsMobileViewport = () =>
    typeof window !== 'undefined' && window.innerWidth < 768;

  const desktopIndiaBounds: [[number, number], [number, number]] = [
    [68.0, 8.5],
    [90.5, 36.0],
  ];

  const mobileIndiaBounds: [[number, number], [number, number]] = [
    [68.0, 6.7],
    [97.4, 37.1],
  ];

  const getIndiaBounds = () =>
    getIsMobileViewport() ? mobileIndiaBounds : desktopIndiaBounds;

  const getIndiaFitOptions = (duration: number) =>
    getIsMobileViewport()
      ? {
          padding: { top: 84, bottom: 20, left: 16, right: 16 },
          duration,
        }
      : { padding: 40, duration };

  // Filter regions based on search
  const filteredRegions = allRegions.filter((region) =>
    region.name.toLowerCase().includes(search.toLowerCase()),
  );

  // Get stateBBox keys that match allRegions
  const getMatchingBBoxKey = (regionName: string): string | null => {
    const normalizedRegion = normalizeRegionName(regionName);
    const bboxKey = Object.keys(stateBBox).find(
      (key) => normalizeRegionName(key) === normalizedRegion,
    );
    return bboxKey || null;
  };

  // Highlight a region on the map
  const highlightRegionOnMap = (region: Region) => {
    const map = mapRef.current;
    if (!map) return;

    const sourceName = 'indiaStates';
    const sourceLayer = 'zcta';

    if (selectedFidRef.current !== null) {
      map.setFeatureState(
        { source: sourceName, sourceLayer, id: selectedFidRef.current },
        { selected: false },
      );
    }

    const features = map.querySourceFeatures(sourceName, {
      sourceLayer,
    });

    const normalizedRegionName = normalizeRegionName(region.name);
    const match = features.find(
      (f) =>
        normalizeRegionName(f.properties?.stname || '') ===
        normalizedRegionName,
    );

    console.log('match', match);

    if (!match) return;

    const fid = match.properties?.fid;
    console.log(fid);
    selectedFidRef.current = fid;

    map.setFeatureState(
      { source: sourceName, sourceLayer, id: fid },
      { selected: true },
    );

    const bboxKey = getMatchingBBoxKey(region.name);
    if (bboxKey) {
      const bbox = stateBBox[bboxKey];
      map.fitBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]],
        ],
        {
          padding: {
            top: 50,
            bottom: 50,
            left: 50,
            right: window.innerWidth >= 1024 ? 450 : 50,
          },
          duration: 1200,
        },
      );
    }
  };

  // Initialize map
  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      try {
        mapRef.current.remove();
      } catch (e) {
        console.error('Error removing map:', e);
      }
      mapRef.current = null;
    }

    if (!protocolRegistered.current) {
      const pm = new Protocol();
      maplibregl.setWorkerUrl(workerUrl);
      maplibregl.addProtocol('pmtiles', pm.tile);
      protocolRegistered.current = true;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: { version: 8, sources: {}, layers: [] },
      center: [78.9629, 22.5937],
      zoom: 4,
      minZoom: getIsMobileViewport() ? 2 : 3,
      maxZoom: 8,
      attributionControl: false,
    });

    mapRef.current = map;

    let resizeObserver: ResizeObserver | null = null;
    if (containerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        map.resize();
        if (!selectedRegionRef.current) {
          map.fitBounds(getIndiaBounds(), getIndiaFitOptions(0));
        }
      });
      resizeObserver.observe(containerRef.current);
    }

    map.on('load', () => {
      map.addSource('indiaStates', {
        type: 'vector',
        url: `pmtiles://${pmtilesUrl}`,
        promoteId: 'fid',
      });

      const sourceName = 'indiaStates';
      const sourceLayer = 'zcta';

      let hoveredId: number | undefined;

      map.addLayer({
        id: 'state-fill',
        type: 'fill',
        source: sourceName,
        'source-layer': sourceLayer,
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#C47B55',
            ['boolean', ['feature-state', 'hover'], false],
            'rgba(196, 123, 85, 0.6)',
            '#E9E3D6',
          ],
          'fill-opacity': 1,
        },
      });

      map.addLayer({
        id: 'state-outline',
        type: 'line',
        source: sourceName,
        'source-layer': sourceLayer,
        paint: {
          'line-color': '#ffffff',
          'line-width': 1,
        },
      });

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        anchor: 'bottom',
        offset: [0, -10],
      });

      map.on('mousemove', 'state-fill', (e) => {
        if (!e.features?.length) return;

        const f = e.features[0];

        const stateName = f.properties?.stname;
        const fid = f.properties?.fid;
        if (!fid) return;

        if (hoveredId !== undefined) {
          map.setFeatureState(
            { source: sourceName, sourceLayer, id: hoveredId },
            { hover: false },
          );
        }

        hoveredId = fid;

        map.setFeatureState(
          { source: sourceName, sourceLayer, id: hoveredId },
          { hover: true },
        );

        map.getCanvas().style.cursor = 'pointer';

        if (stateName) {
          const matchedRegion = allRegions.find(
            (r) =>
              normalizeRegionName(r.name) === normalizeRegionName(stateName),
          );

          const typeStr = matchedRegion ? matchedRegion.type : 'State';

          const html = `
            <div class="px-3 py-2 bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-800/60 rounded-xl shadow-xl flex flex-col gap-0.5 min-w-[130px] pointer-events-none font-sans">
              <span class="text-[9px] font-bold tracking-wider text-[#C47B55] uppercase opacity-95">${typeStr}</span>
              <span class="text-xs font-bold uppercase tracking-tight text-slate-700 dark:text-slate-200">${stateName}</span>
            </div>
          `;

          popup.setLngLat(e.lngLat).setHTML(html).addTo(map);
        }
      });

      map.on('mouseleave', 'state-fill', () => {
        if (hoveredId !== undefined) {
          map.setFeatureState(
            { source: sourceName, sourceLayer, id: hoveredId },
            { hover: false },
          );
        }
        hoveredId = undefined;
        map.getCanvas().style.cursor = '';
        popup.remove();
      });

      map.on('click', 'state-fill', (e) => {
        if (!e.features?.length || allRegions.length === 0) return;

        const f = e.features[0];
        const stateName = f.properties?.stname;
        const fid = f.properties?.fid;

        if (!fid || !stateName) return;

        const matchedRegion = findRegionByName(allRegions, stateName);
        if (!matchedRegion) {
          console.warn(`Region ${stateName} not found in allRegions`);
          return;
        }

        if (selectedFidRef.current !== null) {
          map.setFeatureState(
            { source: sourceName, sourceLayer, id: selectedFidRef.current },
            { selected: false },
          );
        }

        selectedFidRef.current = fid;

        map.setFeatureState(
          { source: sourceName, sourceLayer, id: fid },
          { selected: true },
        );

        setSelectedRegionFromDropdown(matchedRegion);

        const bboxKey = getMatchingBBoxKey(matchedRegion.name);
        if (bboxKey) {
          const bbox = stateBBox[bboxKey];
          map.fitBounds(
            [
              [bbox[0], bbox[1]],
              [bbox[2], bbox[3]],
            ],
            {
              padding: {
                top: 50,
                bottom: 50,
                left: 50,
                right: window.innerWidth >= 1024 ? 450 : 50,
              },
              duration: 1200,
            },
          );
        }
      });

      map.fitBounds(getIndiaBounds(), getIndiaFitOptions(0));
    });

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      try {
        mapRef.current?.remove();
      } catch (e) {
        console.error('Error removing map:', e);
      }
      mapRef.current = null;
    };
  }, [allRegions]);

  const handleContinue = async () => {
    if (!selectedRegionFromDropdown) {
      return toast.error('A region must be selected before you can continue.');
    }

    const selectedState = selectedRegionFromDropdown.region_req_name;
    const matchedState = validStates.find(
      (item) =>
        item.region_req_name.toLowerCase() === selectedState.toLowerCase(),
    );

    if (!matchedState) {
      if (dynamicStateRouteFromURL) {
        navigate(`/${dynamicStateRouteFromURL}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
      return;
    }

    sessionStorage.setItem('mapview_dialog_shown', 'true');

    // Ensure config for region is loaded
    try {
      const { loadConfigForRegion } = await import('../Config');
      await loadConfigForRegion(selectedRegionFromDropdown.id);
    } catch (e) {
      console.error('Error loading config on continue:', e);
    }

    dispatch(setSelectedRegion(selectedRegionFromDropdown?.region_req_name));
    dispatch(setSelectedRegionId(selectedRegionFromDropdown.id.toString()));
    dispatch(setRegionDisplayName(selectedRegionFromDropdown?.name));
    dispatch(setDynamicStateRoute(selectedRegionFromDropdown.region_req_name));

    // Reset stale layer/vector/raster details to ensure fresh load for new region
    dispatch(setIsDrawerOpen(false));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setLayerDetails(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setTileFormat('Raster'));
    dispatch(setPointerMapData(null));
    dispatch(setSelectedOsmLocation(null));
    dispatch(setFeatureDetailsForShapeOutline(null));
    dispatch(setZStatForCustomShape(null));
    dispatch(setCustomShapeGeojson(null));

    const isCompare = location.pathname.includes('analysis');

    if (!isCompare) {
      navigate(`/${matchedState.region_req_name}`, { replace: true });
    }

    setShowDialog?.(false);
  };

  const handleClearSelection = () => {
    setSelectedRegion(null);
    const map = mapRef.current;
    const fid = selectedFidRef.current;

    if (map && fid !== null) {
      map.setFeatureState(
        { source: 'indiaStates', sourceLayer: 'zcta', id: fid },
        { selected: false },
      );
    }

    selectedFidRef.current = null;

    if (map) {
      map.fitBounds(getIndiaBounds(), getIndiaFitOptions(800));
    }

    setSearch('');
    setSelectedRegionFromDropdown(null);
  };

  const [configData, setConfigData] = useState<{
    config: any | null;
    districts: any | null;
    mandals: any | null;
    locDetails: {
      latnew: number;
      longnew: number;
    } | null;
  }>({
    config: null,
    districts: null,
    mandals: null,
    locDetails: null,
  });

  const [isConfigLoading, setIsConfigLoading] = useState(false);

  useEffect(() => {
    if (!selectedRegionFromDropdown) {
      setConfigData({
        config: null,
        districts: null,
        mandals: null,
        locDetails: null,
      });
      return;
    }

    let active = true;

    const loadConfig = async () => {
      setIsConfigLoading(true);
      try {
        const { loadConfigForRegion } = await import('../Config');
        await loadConfigForRegion(selectedRegionFromDropdown.id);

        if (!active) return;

        const config = getConfig(selectedRegionFromDropdown.id as any);
        const districts = getDistrictList(selectedRegionFromDropdown.id as any);
        const mandals = getMandalList(selectedRegionFromDropdown.id as any);
        const locDetails = getLocDetails(selectedRegionFromDropdown.id as any);

        setConfigData({
          config,
          districts,
          mandals,
          locDetails,
        });
      } catch (e) {
        console.error('Error loading config:', e);
      } finally {
        if (active) {
          setIsConfigLoading(false);
        }
      }
    };

    loadConfig();

    return () => {
      active = false;
    };
  }, [selectedRegionFromDropdown]);

  const { districts, mandals, locDetails } = configData;

  // Stagger variants for stats cards
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring' as const, stiffness: 100 },
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col w-full h-full bg-slate-50 dark:bg-slate-950 text-foreground overflow-hidden"
    >
      {/* Decorative Background Gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-20 left-10 w-96 h-96 bg-[#C47B55]/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* Page Header - Premium Clean Section */}
      <header className="backdrop-blur-md bg-white/60 dark:bg-slate-950/60 border-b border-slate-200/50 dark:border-slate-800/50 px-4 md:px-6 py-3 md:py-4 flex flex-col md:flex-row md:items-center md:justify-between shrink-0 z-10 relative">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Select Region
          </h1>
          <p className="hidden md:block text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Choose a region to begin exploring location intelligence.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-3 mt-3 md:mt-0 shrink-0">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#C47B55]/15 text-[#C47B55] hc:text-[#9A5835]">
            Interactive Map Selection
          </span>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0 relative z-10">
        <div className="flex-1 w-full h-full  overflow-hidden shadow-xl border border-slate-200/50 dark:border-slate-800/40 relative bg-slate-100 dark:bg-slate-900">
          {/* Immersive Map Container */}
          <div ref={containerRef} className="w-full h-full" />

          {/* Floating Apple/Airbnb-Style Search Selector */}
          <div className="absolute  top-4 left-4 z-20 w-80 max-w-[calc(100%-2rem)]">
            <div className="backdrop-blur-md bg-white/95 dark:bg-slate-900/95 rounded-2xl shadow-xl border border-slate-200/60 dark:border-slate-800/60 hover:border-[#C47B55] dark:hover:border-[#C47B55] p-2.5 transition-all">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Select
                    value={selectedRegionFromDropdown?.name ?? ''}
                    onValueChange={(value) => {
                      const region = allRegions.find((r) => r.name === value);
                      if (region) {
                        setSelectedRegionFromDropdown(region);
                        highlightRegionOnMap(region);
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label="Search for a region" className="border-0 bg-transparent shadow-none focus:ring-0 focus:ring-offset-0 h-10 text-sm w-full py-0 cursor-pointer min-w-0 overflow-hidden">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                        <MapPin className="w-4 h-4 text-[#C47B55] shrink-0" />
                        <span
                          className={`truncate block flex-1 min-w-0 text-left uppercase font-medium text-slate-700 dark:text-slate-300 ${!selectedRegionFromDropdown ? 'animate-pulse' : ''
                            }`}
                          title={selectedRegionFromDropdown?.name || undefined}
                        >
                          <SelectValue placeholder="Search for a region..." />
                        </span>
                      </div>
                    </SelectTrigger>

                    <SelectContent className="mt-5 -ml-3.5 p-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-slate-200 dark:border-slate-800 w-80">
                      <div className="p-2.5 border-b border-slate-200 dark:border-slate-800">
                        <input
                          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#C47B55] focus:border-[#C47B55]"
                          placeholder="Type to search..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') e.preventDefault();
                          }}
                        />
                      </div>

                      <div className="max-h-60 overflow-y-auto">
                        {filteredRegions.length === 0 ? (
                          <div className="py-6 px-4 text-center text-xs text-slate-500">
                            No regions found.
                          </div>
                        ) : (
                          filteredRegions.map((region) => (
                            <SelectItem
                              key={region.id}
                              value={region.name}
                              className="uppercase py-2.5 cursor-pointer hover:bg-[#C47B55]/10 text-xs min-w-0"
                            >
                              <span className="truncate block min-w-0" title={region.name}>
                                {region.name}
                              </span>
                            </SelectItem>
                          ))
                        )}
                      </div>
                    </SelectContent>
                  </Select>
                </div>

                {selectedRegionFromDropdown && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors shrink-0 cursor-pointer"
                    onClick={handleClearSelection}
                  >
                    <X className="w-4 h-4 text-red-500" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Right Side: Details Panel (Animated Slide-in) */}
          <AnimatePresence>
            {selectedRegionFromDropdown && (
              <motion.div
                initial={
                  isLargeScreen
                    ? { x: '110%', opacity: 0 }
                    : { y: '110%', opacity: 0 }
                }
                animate={{ x: 0, y: 0, opacity: 1 }}
                exit={
                  isLargeScreen
                    ? { x: '110%', opacity: 0 }
                    : { y: '110%', opacity: 0 }
                }
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                className={
                  isLargeScreen
                    ? 'absolute right-4 top-4 bottom-4 w-[400px] max-w-[calc(100%-2rem)] border border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-2xl flex flex-col rounded-2xl overflow-hidden z-20'
                    : 'absolute bottom-4 left-4 right-4 h-auto max-h-[52%] border border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-2xl flex flex-col rounded-2xl overflow-hidden z-20'
                }
              >
                {/* Scrollable Content Container */}
                <div className="flex-1 overflow-y-auto p-4 lg:p-6 pb-2 min-h-0">
                  {/* Header Information */}
                  <div className="mb-3 lg:mb-5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C47B55]/10 border border-[#C47B55]/20 mb-2 lg:mb-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#C47B55] animate-pulse" />
                      <span className="text-[10px] font-bold tracking-wider text-[#C47B55] uppercase">
                        {String(selectedRegionFromDropdown.type).toUpperCase()}
                      </span>
                    </div>

                    <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100 uppercase leading-tight">
                      {selectedRegionFromDropdown.name}
                    </h2>
                  </div>

                  {isConfigLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 lg:py-16">
                      <Loader2 className="animate-spin w-8 h-8 text-[#C47B55] mb-2" />
                      <span className="text-xs text-slate-500 animate-pulse font-medium">
                        Loading region boundary data...
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3 lg:space-y-5">
                      {/* Stats Grid - Staggered entrance */}
                      <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="show"
                        className="grid grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-3"
                      >
                        <motion.div
                          variants={itemVariants}
                          className="flex justify-between items-center p-3 lg:p-4 rounded-xl bg-linear-to-br from-[#C47B55] to-[#A85F3F] text-white shadow-md"
                        >
                          <div className="text-xs lg:text-sm font-semibold opacity-90">
                            Districts
                          </div>
                          <div className="text-xl lg:text-3xl font-extrabold tracking-tight">
                            {districts?.features?.length ?? 0}
                          </div>
                        </motion.div>

                        <motion.div
                          variants={itemVariants}
                          className="flex justify-between items-center p-3 lg:p-4 rounded-xl bg-linear-to-br from-amber-500 to-orange-600 text-white shadow-md"
                        >
                          <div className="text-xs lg:text-sm font-semibold opacity-90">
                            Subdistricts
                          </div>
                          <div className="text-xl lg:text-3xl font-extrabold tracking-tight">
                            {mandals?.features?.length ?? 0}
                          </div>
                        </motion.div>
                      </motion.div>

                      {/* Geographic Center Card */}
                      <div className="p-3 lg:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-2 mb-2 lg:mb-3">
                          <MapPin className="w-3.5 h-3.5 text-[#C47B55]" />
                          <span className="text-[10px] lg:text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            Geographic Center
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 lg:gap-4 text-xs lg:text-sm">
                          <div className="flex lg:block items-center gap-1.5 lg:gap-0">
                            <div className="text-[10px] lg:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                              Latitude:
                            </div>
                            <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                              {locDetails?.latnew ?? 'N/A'}°
                            </div>
                          </div>
                          <div className="flex lg:block items-center gap-1.5 lg:gap-0">
                            <div className="text-[10px] lg:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                              Longitude:
                            </div>
                            <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                              {locDetails?.longnew ?? 'N/A'}°
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Data layers hint - hidden on mobile */}
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.32, delay: 0.32 }}
                        className="hidden lg:flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#C47B55]/5 border border-[#C47B55]/20"
                      >
                        <Layers className="w-3.5 h-3.5 text-[#C47B55] shrink-0" />
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          Multi-layer geospatial data available for this
                          region
                        </span>
                      </motion.div>
                    </div>
                  )}
                </div>

                {/* Fixed Bottom Button Container */}
                {!isConfigLoading && (
                  <div className="shrink-0 p-4 lg:p-6 pt-2 border-t border-slate-200/50 dark:border-slate-800/50 bg-white/95 dark:bg-slate-900/95">
                    <Button
                      className="cursor-pointer w-full h-11 lg:h-12 rounded-xl bg-[#C47B55] hover:bg-[#A85F3F] text-white font-semibold shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99] shrink-0 text-sm lg:text-base"
                      onClick={handleContinue}
                    >
                      Continue Exploring
                    </Button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <style>{`
        .maplibregl-popup {
          z-index: 30;
        }
        .maplibregl-popup-content {
          background: transparent !important;
          box-shadow: none !important;
          padding: 0 !important;
          border: none !important;
        }
        .maplibregl-popup-tip {
          border-top-color: rgba(255, 255, 255, 0.95) !important;
        }
        .dark .maplibregl-popup-tip {
          border-top-color: rgba(15, 23, 42, 0.95) !important;
        }
      `}</style>
    </motion.div>
  );
};

export default MapSelectPage;
