/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */

import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';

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
  Card,
  CardContent,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { MapPin, X, Loader2 } from 'lucide-react';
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

interface MapSelectProps {
  setShowDialog: (open: boolean) => void;
}

// const SUPPORTED_REGIONS = new Set([
//   'GUJARAT',
//   'JHARKHAND',
//   'MAHARASHTRA',
//   'TELANGANA',
//   'UTTARAKHAND',
// ]);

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

const MapSelect: React.FC<MapSelectProps> = ({ setShowDialog }) => {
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

  const dynamicStateRouteFromURL = useSelector(selectDynamicStateRoute);

  const pmtilesUrl =
    import.meta.env.VITE_REACT_INDIA_BOUNDARY_URL +
    '/parameters-v3/boundary/india_state_boundary.pmtiles';

  const indiaBounds: [[number, number], [number, number]] = [
    [68.0, 8.5],
    [90.5, 36.0],
  ];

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

  // Highlight a region on the map (used when selecting from dropdown)
  const highlightRegionOnMap = (region: Region) => {
    const map = mapRef.current;
    if (!map) return;

    const sourceName = 'indiaStates';
    const sourceLayer = 'zcta';

    // Remove previous highlight
    if (selectedFidRef.current !== null) {
      map.setFeatureState(
        { source: sourceName, sourceLayer, id: selectedFidRef.current },
        { selected: false },
      );
    }

    // Find feature for this region
    const features = map.querySourceFeatures(sourceName, {
      sourceLayer,
    });

    const normalizedRegionName = normalizeRegionName(region.name);
    const match = features.find(
      (f) =>
        normalizeRegionName(f.properties?.stname || '') ===
        normalizedRegionName,
    );

    if (!match) return;

    const fid = match.properties?.fid;
    selectedFidRef.current = fid;

    map.setFeatureState(
      { source: sourceName, sourceLayer, id: fid },
      { selected: true },
    );

    // Zoom to region
    const bboxKey = getMatchingBBoxKey(region.name);
    if (bboxKey) {
      const bbox = stateBBox[bboxKey];
      map.fitBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]],
        ],
        { padding: 30, duration: 1000 },
      );
    }
  };

  // Initialize map
  useEffect(() => {
    if (!containerRef.current) return;

    // Cleanup old map
    if (mapRef.current) {
      try {
        mapRef.current.remove();
      } catch (e) {
        console.error('Error removing map:', e);
      }
      mapRef.current = null;
    }

    // Register pmtiles protocol once
    if (!protocolRegistered.current) {
      const pm = new Protocol();
      maplibregl.setWorkerUrl(workerUrl);
      maplibregl.addProtocol('pmtiles', pm.tile);
      protocolRegistered.current = true;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: { version: 8, sources: {}, layers: [] },
      center: [78.9629, 30.5937],
      zoom: 3,
      minZoom: 3,
      maxZoom: 8,
      attributionControl: false,
    });

    mapRef.current = map;

    map.on('load', () => {
      map.addSource('indiaStates', {
        type: 'vector',
        url: `pmtiles://${pmtilesUrl}`,
      });

      const sourceName = 'indiaStates';
      const sourceLayer = 'zcta';

      let hoveredId: number | undefined;

      // Layers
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
            '#C47B55',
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

      // Hover handlers
      map.on('mousemove', 'state-fill', (e) => {
        if (!e.features?.length) return;

        const f = e.features[0];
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
      });

      // Select via CLICK
      map.on('click', 'state-fill', (e) => {
        if (!e.features?.length || allRegions.length === 0) return;

        const f = e.features[0];
        const stateName = f.properties?.stname;
        const fid = f.properties?.fid;

        if (!fid || !stateName) return;

        // Find matching region in allRegions
        const matchedRegion = findRegionByName(allRegions, stateName);
        if (!matchedRegion) {
          console.warn(`Region ${stateName} not found in allRegions`);
          return;
        }

        // Remove previous highlight
        if (selectedFidRef.current !== null) {
          map.setFeatureState(
            { source: sourceName, sourceLayer, id: selectedFidRef.current },
            { selected: false },
          );
        }

        // Apply new highlight
        selectedFidRef.current = fid;

        map.setFeatureState(
          { source: sourceName, sourceLayer, id: fid },
          { selected: true },
        );

        // Update UI with region from allRegions
        setSelectedRegionFromDropdown(matchedRegion);

        // Auto zoom only on CLICK
        const bboxKey = getMatchingBBoxKey(matchedRegion.name);
        if (bboxKey) {
          const bbox = stateBBox[bboxKey];
          map.fitBounds(
            [
              [bbox[0], bbox[1]],
              [bbox[2], bbox[3]],
            ],
            { padding: 30, duration: 1000 },
          );
        }
      });

      // Start with full India
      map.fitBounds(indiaBounds, { padding: 20, duration: 0 });
    });

    return () => {
      try {
        mapRef.current?.remove();
      } catch (e) {
        console.error('Error removing map:', e);
      }
      mapRef.current = null;
    };
  }, [allRegions]);

  // console.log('selectedRegionFromDropdown', selectedRegionFromDropdown);

  // const handleContinue = () => {
  //   if (!selectedRegionFromDropdown) {
  //     return toast.error('A region must be selected before you can continue.');
  //   }

  //   // Dispatch the selected region and ID
  //   dispatch(setSelectedRegion(selectedRegionFromDropdown?.region_req_name));
  //   dispatch(setSelectedRegionId(selectedRegionFromDropdown.id.toString()));
  //   dispatch(setRegionDisplayName(selectedRegionFromDropdown?.name));
  //   setShowDialog(false);
  // };

  const handleContinue = async () => {
    if (!selectedRegionFromDropdown) {
      return toast.error('A region must be selected before you can continue.');
    }

    const selectedState = selectedRegionFromDropdown.region_req_name;
    const matchedState = validStates.find(
      (item) =>
        item.region_req_name.toLowerCase() === selectedState.toLowerCase(),
    );

    // If somehow the selected state is invalid (extra safety check)
    if (!matchedState) {
      if (dynamicStateRouteFromURL) {
        navigate(`/${dynamicStateRouteFromURL}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
      return;
    }

    // Set session storage only on continue click
    sessionStorage.setItem('mapview_dialog_shown', 'true');

    // Ensure config for region is loaded
    try {
      const { loadConfigForRegion } = await import('../Config');
      await loadConfigForRegion(selectedRegionFromDropdown.id);
    } catch (e) {
      console.error('Error loading config on continue:', e);
    }

    // Keep your existing dispatches exactly the same
    dispatch(setSelectedRegion(selectedRegionFromDropdown?.region_req_name));
    dispatch(setSelectedRegionId(selectedRegionFromDropdown.id.toString()));
    dispatch(setRegionDisplayName(selectedRegionFromDropdown?.name));
    dispatch(setDynamicStateRoute(selectedRegionFromDropdown.region_req_name));

    const isCompare = location.pathname.includes('analysis');

    if (!isCompare) {
      // Navigate to selected state route
      navigate(`/${matchedState.region_req_name}`, { replace: true });
    }

    setShowDialog(false);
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
      map.fitBounds(indiaBounds, { padding: 20, duration: 500 });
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

  // UI
  return (
    <div className="p-0 relative w-full h-full overflow-y-auto  bg-linear-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-[#C47B55]/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-amber-300/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-150 h-150 bg-orange-200/15 rounded-full blur-3xl"></div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full h-full flex flex-col p-2 gap-6">
        {/* Search Bar - Full Width */}
        <div className="w-full z-20">
          <div className="backdrop-blur-xl bg-white/90 dark:bg-slate-800/90 rounded-xl shadow-2xl border border-white/40 dark:border-slate-700/50 p-3">
            <div className="flex items-center gap-3">
              <div className="flex-1">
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
                      aria-label="Search for a region" className="border-0 bg-transparent focus:ring-0 h-12 text-base w-full min-w-0 overflow-hidden">
                    <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
                      <MapPin className="w-5 h-5 text-[#C47B55] shrink-0" />
                      <span
                        className="truncate block flex-1 min-w-0 text-left uppercase text-slate-700 dark:text-slate-300"
                        title={selectedRegionFromDropdown?.name || undefined}
                      >
                        <SelectValue
                          placeholder="Search for a region..."
                          className="uppercase"
                        />
                      </span>
                    </div>
                  </SelectTrigger>

                  <SelectContent className="p-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-slate-200 dark:border-slate-700 w-full">
                    <div className="p-3 border-b border-slate-200 dark:border-slate-700">
                      <input
                        className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#C47B55]"
                        placeholder="Type to search..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter') e.preventDefault();
                        }}
                      />
                    </div>

                    <div className="max-h-64 overflow-y-auto">
                      {filteredRegions.length === 0 ? (
                        <div className="py-8 px-4 text-center text-sm text-slate-500">
                          No regions found.
                        </div>
                      ) : (
                        filteredRegions.map((region) => (
                          <SelectItem
                            key={region.id}
                            value={region.name}
                            className="uppercase py-3 cursor-pointer hover:bg-[#C47B55]/10 min-w-0"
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
                  className="h-12 w-12 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
                  onClick={handleClearSelection}
                >
                  <X className="w-5 h-5 text-red-500" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex gap-6 min-h-0">
          {/* Map Container with Glassmorphism */}
          <div className="flex-1 rounded-2xl overflow-hidden shadow-2xl border border-white/30 dark:border-slate-700/30 backdrop-blur-2xl bg-white/40 dark:bg-slate-800/40">
            <div
              ref={containerRef}
              className="w-full h-full flex items-center justify-center"
            ></div>
          </div>

          {/* Info Panel - Slides in when region selected */}
          {selectedRegionFromDropdown && (
            <div className="w-96 animate-in slide-in-from-right duration-300">
              <Card className="h-full rounded-2xl shadow-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="shrink-0 mb-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C47B55]/10 mb-3">
                      <div className="w-2 h-2 rounded-full bg-[#C47B55] animate-pulse" />
                      <span className="text-xs font-medium text-[#C47B55]">
                        {String(selectedRegionFromDropdown.type).toUpperCase()}
                      </span>
                    </div>

                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                      {selectedRegionFromDropdown.name}
                    </h2>
                  </div>

                  {isConfigLoading ? (
                    <div className="flex flex-col items-center justify-center flex-1 py-12">
                      <Loader2 className="animate-spin w-8 h-8 text-[#C47B55] mb-2" />
                      <span className="text-sm text-slate-500 animate-pulse">
                        Loading region boundary data...
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-h-0 overflow-y-auto thin-scrollbar space-y-4 pr-2">
                        {/* Description */}
                        {/* <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                          {stateDetailsData[selectedRegionFromDropdown.name] ||
                            stateDetailsData[
                              getMatchingBBoxKey(selectedRegionFromDropdown.name) ||
                                ''
                            ] ||
                            'Details not available for this region.'}
                        </p> */}

                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 gap-3">
                          <div className="flex justify-between items-center p-4 rounded-xl bg-linear-to-br from-[#C47B55] to-[#A85F3F] text-white shadow-lg">
                            <div className="text-md font-medium opacity-90 mb-1">
                              Districts
                            </div>
                            <div className="text-3xl font-bold">
                              {districts?.features?.length ?? 0}
                            </div>
                          </div>

                          <div className="flex justify-between items-center p-4 rounded-xl bg-linear-to-br from-amber-500 to-orange-600 text-white shadow-lg">
                            <div className="text-md font-medium opacity-90 mb-1">
                              Subdistrict
                            </div>
                            <div className="text-3xl font-bold">
                              {mandals?.features?.length ?? 0}
                            </div>
                          </div>
                        </div>

                        {/* Geographic Center */}
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                          <div className="flex items-center gap-2 mb-3">
                            <MapPin className="w-4 h-4 text-[#C47B55]" />
                            <span className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                              Geographic Center
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <div className="text-xs text-slate-500 mb-1">
                                Latitude
                              </div>
                              <div className="font-mono font-semibold">
                                {locDetails?.latnew ?? 'N/A'}°
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">
                                Longitude
                              </div>
                              <div className="font-mono font-semibold">
                                {locDetails?.longnew ?? 'N/A'}°
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Region Details */}
                        {/* <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                          <div className="text-xs font-semibold uppercase mb-2">
                            Region Details
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Region ID</span>
                            <span className="font-mono font-medium">
                              #{selectedRegionFromDropdown.id}
                            </span>
                          </div>
                        </div> */}
                      </div>

                      {/* FIXED BUTTON */}
                      <Button
                        className="cursor-pointer mt-6 w-full h-14 rounded-xl bg-[#C47B55] hover:bg-[#A85F3F] text-white font-semibold shadow-lg transition-all hover:scale-[1.02] shrink-0"
                        onClick={handleContinue}
                      >
                        Continue Exploring
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MapSelect;
