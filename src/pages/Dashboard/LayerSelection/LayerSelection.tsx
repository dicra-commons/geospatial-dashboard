/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
  ChevronLeft,
  ChevronRight,
  // Eye,
  // EyeOff,
  Download,
  GripVertical,
  Info,
  Loader2,
} from 'lucide-react';

import { motion, AnimatePresence } from 'framer-motion';

import {
  getAllLayersConfig,
  getAvailableDatesForLayers,
} from '@/api/ApiService';

import {
  selectLayerDetails,
  setLatestAvailableDate,
  setLayerDetails,
  setRasterDetailsOnClick,
} from '@/redux/slices/rasterSlice';
import {
  setFeatureDetailsForShapeOutline,
  setVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';

import {
  setIsLeftPanelOpen,
  selectIsLeftPanelOpen,
  selectIsMapLoading,
  setIsDrawerOpen,
  setTileFormat,
  selectTileFormat,
  setBoundaryFormat,
  setZStatForCustomShape,
  selectBoundaryFormat,
  setLeftPanelWidthPercent,
  selectLeftPanelWidthPercent,
  setIsLeftPanelResizing,
} from '@/redux/slices/drawerSlice';

import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import {
  setCustomShapeGeojson,
  setDateFromLayerPanel,
  setPointerMapData,
} from '@/redux/slices/unsavedSlices';
import { formatLabel } from '@/utils/formatters';
import { decryptJose } from '@/utils/decrypt';
import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tag,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import { useMediaQuery } from 'react-responsive';
import DicraSmall from '@/assets/image/dicra-small.svg';
import { useParams, useSearchParams } from 'react-router-dom';
import NotFound from '@/components/NotFound/NotFound';
import { encryptQuery, decryptQuery, validateQuery } from '@/utils/queryUtils';
import { formatDateDisplay } from '@/utils/dateUtils';
import { validStates } from '@/layout/validStates';

/* CATEGORY LIST                                 */

const categories = [
  { id: 1, name: 'Vegetation' },
  { id: 2, name: 'Crop' },
  { id: 3, name: 'Soil' },
  { id: 4, name: 'Water' },
  { id: 5, name: 'Weather' },
  { id: 7, name: 'Socio-Economic' },

  { id: 6, name: 'Environmental' },
  { id: 8, name: 'Infrastructure' },
  { id: 9, name: 'Analytical' },

  { id: 10, name: 'Misc.' },
];

const TAG_COLORS = [
  'text-[#8A52C1]', // darker purple
  'text-[#A3B85A] hc:text-[#697834]', // darker olive green
  'text-[#5C9EDC] hc:text-[#2874BC]', // darker blue
  'text-[#CC6B99] hc:text-[#BF457F]', // darker pink
  'text-[#3A7F7A] hc:text-[#387B77]', // deep teal (excellent contrast, not neutral)
  'text-[#D77A3E] hc:text-[#AF5A24]', // darker orange
  'text-[#7B6EA0] hc:text-[#77699D]', // another dark purple shade for variety

  // newly added (same intensity & richness)
  'text-[#4F8A5B] hc:text-[#487D52]', // deep muted green
  'text-[#B85C3A] hc:text-[#B05838]', // earthy rust red
  'text-[#4A6FA5]', // slate indigo blue
];

/* COMPONENT                                     */

const LayerSelection = () => {
  const dispatch = useDispatch();
  const { state } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const hasQueryParams = useMemo(() => {
    const q = searchParams.get('q');
    const qCategory = searchParams.get('category');
    const qLayer = searchParams.get('layers') || searchParams.get('layer');
    const qType = searchParams.get('type');
    const qBoundary = searchParams.get('boundary');
    return !!(q || qCategory || qLayer || qType || qBoundary);
  }, [searchParams]);

  const [isQueryApplied, setIsQueryApplied] = useState(false);
  const [isSyncActive, setIsSyncActive] = useState(false);
  const [datesLoading, setDatesLoading] = useState(false);
  const [isQueryInvalid, setIsQueryInvalid] = useState(false);
  const lastSyncedQRef = useRef<string | null>(null);
  const pendingUrlDateRef = useRef<string | null>(null);
  const selectedDateRef = useRef<string | null>(null);
  const prevLayerIdRef = useRef<any>(null);

  const normalizeString = (str: string) =>
    str.toLowerCase().replace(/[^a-z0-9]/g, '');

  const selectedRegion = useSelector(selectSelectedRegion);

  const panelOpen = useSelector(selectIsLeftPanelOpen);
  const isMapLoading = useSelector(selectIsMapLoading);

  const layerDetails = useSelector(selectLayerDetails);
  const selectedTile = useSelector(selectTileFormat);
  const selectedBoundary = useSelector(selectBoundaryFormat);

  const rasterEnabled = layerDetails?.raster_status === true;
  const vectorEnabled = layerDetails?.vector_status === true;

  const isMobile = useMediaQuery({ maxWidth: 768 });
  const isXL = useMediaQuery({ minWidth: 1536 });
  const is2XL = useMediaQuery({ query: '(min-width: 1536px)' });

  const [touchStartX, setTouchStartX] = useState(0);
  const [touchEndX, setTouchEndX] = useState(0);

  // Minimum swipe distance required to detect a valid swipe
  const SWIPE_THRESHOLD = 60;

  const regionSelectedID = useSelector(selectSelectedRegionId);

  // openInfoIndex stores keys like `${layerIdx}-${subIdx}` for sublayer item info panels
  const [openInfoIndex, setOpenInfoIndex] = useState<string | null>(null);

  // helper to produce color class
  const colorFor = (i: any) => TAG_COLORS[i % TAG_COLORS.length];

  /* CATEGORY & LAYER STATES                      */

  const [selectedCategory, setSelectedCategory] = useState(categories[0].name);

  const [allLayers, setAllLayers] = useState<any[]>([]);
  const [fetchedLayersList, setFetchedLayersList] = useState<any[]>([]);

  const [layersLoading, setLayersLoading] = useState(true);

  const [selectedLayerId, setSelectedLayerId] = useState<number | null>(null);
  // const [visibilityMap, setVisibilityMap] = useState<Record<number, boolean>>(
  //   {},
  // );

  const [layerAvailableDates, setLayerAvailableDates] = useState([]);

  const [openDatePopover, setOpenDatePopover] = useState(false);

  // compute layer_type safely for getblobdate API: 'point' for fireevents, else 'district' or 'subdistrict'
  const layer_type = (() => {
    const isFire =
      layerDetails?.layer_name === 'FIRE EVENTS' ||
      layerDetails?.layer_id === 'fireevents' ||
      String(layerDetails?.layer_id).toLowerCase() === 'fireevents';

    if (isFire) {
      return 'point';
    }

    const b = selectedBoundary ? selectedBoundary.toLowerCase() : 'district';
    if (b === 'mandal' || b === 'subdistrict') return 'subdistrict';
    return 'district';
  })();

  /* FETCH AVAILABLE DATES
--*/
  const fetchDatesRef = useRef(
    async (layerId: string | number, currentLayer?: any) => {
      const isFire =
        String(layerId).toLowerCase() === 'fireevents' ||
        String(layerId).toLowerCase() === 'fire events' ||
        currentLayer?.layer_name === 'FIRE EVENTS' ||
        currentLayer?.layer_id === 'fireevents' ||
        String(currentLayer?.layer_id).toLowerCase() === 'fireevents';

      const b = selectedBoundary ? selectedBoundary.toLowerCase() : 'district';
      const boundaryType =
        b === 'mandal' || b === 'subdistrict' ? 'subdistrict' : 'district';

      const lt = isFire ? 'point' : boundaryType;

      const res = await getAvailableDatesForLayers({
        state_name: selectedRegion,
        layer_id: layerId,
        layer_type: lt,
      });

      if (res?.status === 200 && res.data) {
        const decrypted = await decryptJose(res.data);

        return {
          timeData: decrypted?.time_data ?? [],
          latestDate: decrypted?.latest_date ?? null,
        };
      }
      return {
        timeData: [],
        latestDate: null,
      };
    },
  );

  /* EFFECT: Run whenever layer id OR tile/boundary change
   (we include layer_type explicitly for clarity)
--*/
  useEffect(() => {
    if (!layerDetails?.layer_id || isQueryInvalid) return;

    let isCurrent = true;

    const layerChanged = prevLayerIdRef.current !== layerDetails.layer_id;
    prevLayerIdRef.current = layerDetails.layer_id;

    (async () => {
      setDatesLoading(true);
      if (layerChanged) {
        selectedDateRef.current = null;
        setLayerAvailableDates([]);
        dispatch(setDateFromLayerPanel(null));
      }

      const { timeData, latestDate } = await fetchDatesRef.current(
        layerDetails.layer_id,
        layerDetails,
      );

      if (!isCurrent) return;

      // dates now correctly point to decrypted.time_data
      setLayerAvailableDates(timeData);

      if (latestDate) {
        dispatch(setLatestAvailableDate(latestDate));
      } else if (timeData.length > 0) {
        dispatch(setLatestAvailableDate(timeData[timeData.length - 1]));
      } else {
        dispatch(setLatestAvailableDate(null));
      }
      setDatesLoading(false);
    })();

    return () => {
      isCurrent = false;
    };
  }, [
    layerDetails?.layer_id,
    selectedTile,
    selectedBoundary,
    layer_type,
    regionSelectedID,
    isQueryInvalid,
  ]);

  const sortedDates = useMemo(() => {
    if (!layerAvailableDates?.length) return [];

    return (layerAvailableDates as any[])
      .map((d) => {
        if (typeof d !== 'string') return null;

        const [dd, mm, yyyy] = d.split('-').map(Number);

        return {
          original: d,
          time: new Date(yyyy, mm - 1, dd).getTime(),
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.time - b.time);
  }, [layerAvailableDates]);

  /* CURRENT DATE */

  const [currentDateIndex, setCurrentDateIndex] = useState<number>(0);

  useEffect(() => {
    if (!sortedDates.length) {
      setCurrentDateIndex(0);
      return;
    }

    // Default to the latest available date for this layer
    let targetIdx = sortedDates.length - 1;

    // If an initial date was provided via URL query params on page load, use it once
    if (pendingUrlDateRef.current) {
      const idx = sortedDates.findIndex(
        (d: any) => d.original === pendingUrlDateRef.current,
      );
      if (idx >= 0) {
        targetIdx = idx;
      }
      pendingUrlDateRef.current = null;
    } else if (selectedDateRef.current) {
      // Persist the previously selected date if available in the new dates list
      const idx = sortedDates.findIndex(
        (d: any) => d.original === selectedDateRef.current,
      );
      if (idx >= 0) {
        targetIdx = idx;
      }
    }

    setCurrentDateIndex(targetIdx);
  }, [sortedDates]);

  const currentDate = sortedDates[currentDateIndex]?.original;

  useEffect(() => {
    if (currentDate && !isQueryInvalid) {
      selectedDateRef.current = currentDate;
      dispatch(setDateFromLayerPanel(currentDate));
    }
  }, [currentDate, dispatch, isQueryInvalid]);

  /* FETCH LAYERS                                  */
  const fetchLayers = useRef(async (data: any) => {
    try {
      setLayersLoading(true);
      const response = await getAllLayersConfig(data);

      if (response?.status === 200) {
        setAllLayers(response.data);
      }
    } catch {
      // console.log('Error fetching layers:', e);
      setAllLayers([]);
    } finally {
      setLayersLoading(false);
    }
  });

  useEffect(() => {
    if (regionSelectedID && !isQueryInvalid) {
      fetchLayers.current({ region_id: regionSelectedID });
    }
  }, [regionSelectedID, isQueryInvalid]);

  /* ROUTE STATE RESET EFFECT                      */
  useEffect(() => {
    setIsQueryApplied(false);
    setIsSyncActive(false);
    setIsQueryInvalid(false);
  }, [state]);

  // Validate URL query parameters before anything else
  // IMPORTANT: Only re-validate when the q param actually changes from an EXTERNAL source.
  // We use a ref to track the last q we wrote ourselves, so we skip validation
  // when the change was caused by the sync effect writing a new q.
  const lastValidatedQRef = useRef<string | null>(null);
  useEffect(() => {
    if (!state) return;

    const q = searchParams.get('q');

    // Skip if this is the same q we just wrote, avoid re-validation on self-writes
    if (
      q !== null &&
      q === lastSyncedQRef.current &&
      lastValidatedQRef.current === q
    )
      return;
    lastValidatedQRef.current = q;

    if (hasQueryParams) {
      if (q) {
        const decrypted = decryptQuery(q);
        if (!decrypted || !validateQuery(decrypted)) {
          setIsQueryInvalid(true);
        } else {
          setIsQueryInvalid(false);
        }
      } else {
        // Check legacy params
        const legacyData = {
          category: searchParams.get('category'),
          layers: searchParams.get('layers') || searchParams.get('layer'),
          type: searchParams.get('type'),
          boundary: searchParams.get('boundary'),
          date: searchParams.get('date'),
          v: '1',
        };
        if (!validateQuery(legacyData)) {
          setIsQueryInvalid(true);
        } else {
          setIsQueryInvalid(false);
        }
      }
    } else {
      setIsQueryInvalid(false);
    }
  }, [searchParams, hasQueryParams, state]);

  /* PARSE LAYERS CONFIG FROM URL QUERY PARAMS    */
  useEffect(() => {
    if (!allLayers.length || !state || isQueryApplied || isQueryInvalid) return;

    const q = searchParams.get('q');
    const decrypted = q ? decryptQuery(q) : null;

    const qCategory = decrypted
      ? decrypted.category
      : searchParams.get('category');
    const qLayer = decrypted
      ? decrypted.layers || decrypted.layer
      : searchParams.get('layers') || searchParams.get('layer');
    const qType = decrypted ? decrypted.type : searchParams.get('type');
    const qBoundary = decrypted
      ? decrypted.boundary
      : searchParams.get('boundary');
    const qDate = decrypted ? decrypted.date : searchParams.get('date');

    if (qCategory || qLayer || qType || qBoundary || qDate) {
      if (qDate) {
        pendingUrlDateRef.current = qDate;
      }
      let targetCategory = selectedCategory;
      if (qCategory) {
        const matchingCategory = categories.find(
          (c) => normalizeString(c.name) === normalizeString(qCategory),
        );
        if (matchingCategory) {
          targetCategory = matchingCategory.name;
          setSelectedCategory(targetCategory);
        }
      }

      const catId = categories.find((c) => c.name === targetCategory)?.id;
      const filtered = allLayers.filter(
        (l) => l.category_id === catId && l.isavailable === true,
      );

      if (filtered.length > 0) {
        let targetLayer = null;
        if (qLayer) {
          targetLayer = filtered.find(
            (l) => String(l.layer_id).toLowerCase() === qLayer.toLowerCase(),
          );
        }
        if (!targetLayer) {
          targetLayer = filtered[0];
        }

        setSelectedLayerId(targetLayer.id);
        dispatch(setLayerDetails(targetLayer));

        if (qType) {
          const requestedType =
            qType.toLowerCase() === 'raster' ? 'Raster' : 'Vector';
          const canBeRaster = targetLayer.raster_status === true;
          const canBeVector = targetLayer.vector_status === true;

          if (requestedType === 'Raster' && canBeRaster) {
            dispatch(setTileFormat('Raster'));
          } else if (requestedType === 'Vector' && canBeVector) {
            dispatch(setTileFormat('Vector'));
          }
        }

        if (qBoundary) {
          const b = qBoundary.toLowerCase();
          if (b === 'district') dispatch(setBoundaryFormat('DISTRICT'));
          else if (b === 'subdistrict' || b === 'mandal')
            dispatch(setBoundaryFormat('MANDAL'));
          else if (b === 'custom') dispatch(setBoundaryFormat('Custom'));
        }
      }
    }

    setIsQueryApplied(true);
    lastSyncedQRef.current = q || '';
  }, [allLayers, state, isQueryApplied, searchParams, dispatch]);

  /* FILTER LAYERS BASED ON CATEGORY               */
  useEffect(() => {
    if (!allLayers.length || !isQueryApplied || isQueryInvalid) return;

    const catId = categories.find((c) => c.name === selectedCategory)?.id;

    const filtered = allLayers.filter(
      (l) => l.category_id === catId && l.isavailable === true,
    );
    setFetchedLayersList(filtered);

    if (filtered.length > 0) {
      const isSelectedInFiltered = filtered.find(
        (l) => l.id === selectedLayerId,
      );
      const targetLayer = isSelectedInFiltered || filtered[0];

      if (!isSelectedInFiltered) {
        setSelectedLayerId(targetLayer.id);
      }

      if (layerDetails?.id !== targetLayer.id) {
        dispatch(setLayerDetails(targetLayer));
      }
    } else {
      if (selectedLayerId !== null) {
        setSelectedLayerId(null);
      }
      if (layerDetails !== null) {
        dispatch(setLayerDetails(null));
      }
    }
  }, [
    selectedCategory,
    allLayers,
    isQueryApplied,
    selectedLayerId,
    layerDetails,
    dispatch,
  ]);

  // Auto-default to DISTRICT for Infrastructure category (category_id === 8)
  useEffect(() => {
    if (layerDetails?.category_id === 8) {
      dispatch(setBoundaryFormat('DISTRICT'));
    }
  }, [layerDetails?.id, dispatch]);

  /* SYNC CONTROLLER                              */
  const isStateMatchingURL = useMemo(() => {
    const q = searchParams.get('q');
    const decrypted = q ? decryptQuery(q) : null;
    if (!decrypted) return false;

    // Check category
    if (
      decrypted.category &&
      normalizeString(selectedCategory) !== normalizeString(decrypted.category)
    ) {
      return false;
    }

    // Check layer
    if (
      decrypted.layers &&
      String(layerDetails?.layer_id).toLowerCase() !==
      decrypted.layers.toLowerCase()
    ) {
      return false;
    }

    // Check type
    const isTypeDisabled = !rasterEnabled || !vectorEnabled;
    if (
      !isTypeDisabled &&
      decrypted.type &&
      selectedTile?.toLowerCase() !== decrypted.type.toLowerCase()
    ) {
      return false;
    }

    // Check boundary
    if (
      decrypted.boundary &&
      selectedBoundary?.toLowerCase() !== decrypted.boundary.toLowerCase()
    ) {
      return false;
    }

    // Check date (only if available dates are loaded)
    if (
      layerAvailableDates.length > 0 &&
      decrypted.date &&
      currentDate !== decrypted.date
    ) {
      return false;
    }

    return true;
  }, [
    selectedCategory,
    layerDetails,
    selectedTile,
    selectedBoundary,
    currentDate,
    layerAvailableDates,
    searchParams,
    rasterEnabled,
    vectorEnabled,
  ]);

  // console.log(layerDetails);

  // Activate sync once state matches the URL or when we have defaults loaded
  useEffect(() => {
    if (isQueryApplied && !isQueryInvalid) {
      if (!hasQueryParams) {
        if (!layersLoading && !datesLoading) {
          setIsSyncActive(true);
        }
      } else if (isStateMatchingURL) {
        setIsSyncActive(true);
      }
    }
  }, [
    isQueryApplied,
    hasQueryParams,
    layersLoading,
    datesLoading,
    isStateMatchingURL,
    isQueryInvalid,
  ]);

  // Detect external URL changes (e.g. back/forward browser buttons or manual URL changes)
  // CRITICAL: Only reset sync if the URL change was NOT caused by our own sync write.
  // We compare the current q against lastSyncedQRef which is set synchronously
  // before setSearchParams, so they will match if we wrote the URL ourselves.
  useEffect(() => {
    if (!isQueryApplied || isQueryInvalid) return;

    const q = searchParams.get('q') || '';
    // If q matches what we last wrote, it's a self-caused change, do nothing
    if (q === lastSyncedQRef.current) return;

    // External change detected, reset to re-parse the new URL state
    lastSyncedQRef.current = q;
    setIsSyncActive(false);
    setIsQueryApplied(false);
  }, [searchParams, isQueryApplied, isQueryInvalid]);

  /* SYNC LAYER SELECTION TO URL QUERY PARAMS     */
  useEffect(() => {
    if (!isQueryApplied || !isSyncActive || !state || isQueryInvalid) return;

    const targetObj: Record<string, string> = { v: '1' };

    if (selectedCategory) {
      targetObj.category = selectedCategory.toLowerCase();
    }

    if (layerDetails?.layer_id) {
      targetObj.layers = String(layerDetails.layer_id).toLowerCase();
    }

    const isTypeDisabled = !rasterEnabled || !vectorEnabled;
    if (!isTypeDisabled && selectedTile) {
      targetObj.type = selectedTile.toLowerCase();
    }

    if (selectedBoundary) {
      targetObj.boundary = selectedBoundary.toLowerCase();
    }

    if (currentDate) {
      targetObj.date = currentDate;
    }

    const targetQ = encryptQuery(targetObj);

    // Only write to the URL if the computed q is different from what we last wrote.
    // Using lastSyncedQRef (not searchParams.get('q')) avoids re-triggering on
    // our own URL write, which is the primary source of the infinite loop.
    if (targetQ && targetQ !== lastSyncedQRef.current) {
      lastSyncedQRef.current = targetQ;
      const params = new URLSearchParams();
      params.set('q', targetQ);
      setSearchParams(params, { replace: true });
    }
  }, [
    isQueryApplied,
    isSyncActive,
    state,
    selectedCategory,
    layerDetails,
    selectedTile,
    selectedBoundary,
    rasterEnabled,
    vectorEnabled,
    currentDate,
    // searchParams intentionally EXCLUDED, comparing against lastSyncedQRef
    // instead prevents re-triggering from our own URL writes.
    isQueryInvalid,
  ]);

  /* LAYER SELECT HANDLER                          */
  const handleLayerSelect = (layer: any) => {
    setSelectedLayerId(layer.id);
    // setVisibilityMap((prev) => ({ ...prev, [layer.id]: true }));

    setOpenInfoIndex(null);

    dispatch(setLayerDetails(layer));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setIsDrawerOpen(false));
    dispatch(setTileFormat('Raster'));
    dispatch(setPointerMapData(null));
    dispatch(setFeatureDetailsForShapeOutline(null));

    dispatch(setZStatForCustomShape(null));
    dispatch(setCustomShapeGeojson(null));
  };

  // const toggleVisibility = (e: React.MouseEvent, layerId: number) => {
  //   e.stopPropagation();
  //   setVisibilityMap((prev) => ({
  //     ...prev,
  //     [layerId]: !prev[layerId],
  //   }));
  // };

  useEffect(() => {
    if (selectedTile === 'Raster' && !rasterEnabled && vectorEnabled) {
      dispatch(setTileFormat('Vector'));
    }
    if (selectedTile === 'Vector' && !vectorEnabled && rasterEnabled) {
      dispatch(setTileFormat('Raster'));
    }
  }, [selectedTile, rasterEnabled, vectorEnabled]);

  const handleSelect = (value: 'Raster' | 'Vector') => {
    if (
      (value === 'Raster' && !rasterEnabled) ||
      (value === 'Vector' && !vectorEnabled)
    ) {
      return;
    }

    dispatch(setTileFormat(value));
    dispatch(setIsDrawerOpen(false));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setFeatureDetailsForShapeOutline(null));

    dispatch(setZStatForCustomShape(null));
    dispatch(setCustomShapeGeojson(null));
  };

  const handleBoundarySelect = (value: string) => {
    const mappedValue = value === 'Custom' ? 'Custom' : value.toUpperCase(); // DISTRICT, MANDAL, Custom

    dispatch(setBoundaryFormat(mappedValue));
    dispatch(setIsDrawerOpen(false));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setZStatForCustomShape(null));

    dispatch(setZStatForCustomShape(null));
    dispatch(setCustomShapeGeojson(null));

    if (value === 'Custom') {
      dispatch(setIsLeftPanelOpen(false));
    }
  };

  /* YEARS */

  // Extract unique years (latest first)
  const availableYears = useMemo(() => {
    const years = new Set<number>();

    sortedDates.forEach((d: any) => {
      const year = Number(d.original.split('-')[2]);
      if (!isNaN(year)) years.add(year);
    });

    return Array.from(years).sort((a, b) => b - a);
  }, [sortedDates]);

  /* SELECTED YEAR */

  // Default to ONLY current year
  const currentYear = new Date().getFullYear();

  const [selectedYear, setSelectedYear] = useState<number | null>(
    () =>
      availableYears.includes(currentYear)
        ? currentYear
        : availableYears[0] || null, // fallback to latest year
  );

  // Re-sync if data changes
  useEffect(() => {
    if (!availableYears.length) return;

    setSelectedYear(
      availableYears.includes(currentYear)
        ? currentYear
        : availableYears[0],
    );
  }, [availableYears, currentYear]);

  // Keep selectedYear in sync with currentDate if currentDate changes (e.g. from query params or arrows)
  useEffect(() => {
    if (!currentDate) return;
    const year = Number(currentDate.split('-')[2]);
    if (!isNaN(year)) {
      setSelectedYear(year);
    }
  }, [currentDate]);

  /* FILTERED DATES */

  const filteredDates = useMemo(() => {
    if (!selectedYear) return [];

    return sortedDates.filter((d: any) => {
      const year = Number(d.original.split('-')[2]);
      return year === selectedYear;
    });
  }, [sortedDates, selectedYear]);

  const isInteractiveElement = (el: HTMLElement | null) => {
    if (!el) return false;
    return !!el.closest('button, a, [role="button"], [data-no-swipe]');
  };

  /* PANEL RESIZE STATE                           */
  const MIN_PANEL_WIDTH_PX = 340;

  const reduxLeftPanelWidth = useSelector(selectLeftPanelWidthPercent);
  const [isResizing, setIsResizing] = useState(false);
  const [isHandleHovered, setIsHandleHovered] = useState(false);

  const getResizeBounds = () => {
    if (typeof window === 'undefined') {
      return { defaultPercent: 36, minPercent: 25, maxPercent: 45 };
    }
    const w = window.innerWidth;
    if (w < 768) {
      return { defaultPercent: 100, minPercent: 100, maxPercent: 100 };
    }

    // Minimum percentage needed so panel width is at least MIN_PANEL_WIDTH_PX
    const pxBasedMinPercent = Math.ceil((MIN_PANEL_WIDTH_PX / w) * 100);

    let tierDefault = 36;
    let tierMin = 25;
    let tierMax = 45;

    if (w >= 1536) {
      tierDefault = 20;
      tierMin = 20;
      tierMax = 35;
    } else if (w >= 1024) {
      tierDefault = 36;
      tierMin = 25;
      tierMax = 45;
    } else {
      tierDefault = 53;
      tierMin = 40;
      tierMax = 65;
    }

    const minPercent = Math.max(tierMin, pxBasedMinPercent);
    const defaultPercent = Math.max(tierDefault, minPercent);
    const maxPercent = Math.max(tierMax, minPercent + 5);

    return { defaultPercent, minPercent, maxPercent };
  };

  useEffect(() => {
    const handleWindowResize = () => {
      const bounds = getResizeBounds();
      if (reduxLeftPanelWidth !== null) {
        if (
          reduxLeftPanelWidth < bounds.minPercent ||
          reduxLeftPanelWidth > bounds.maxPercent
        ) {
          const clamped = Math.min(
            Math.max(reduxLeftPanelWidth, bounds.minPercent),
            bounds.maxPercent,
          );
          dispatch(setLeftPanelWidthPercent(clamped));
        }
      }
    };

    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, [reduxLeftPanelWidth, dispatch]);

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    dispatch(setIsLeftPanelResizing(true));

    const startX = e.clientX;
    const windowWidth = window.innerWidth;
    const bounds = getResizeBounds();
    const currentWidthPct = reduxLeftPanelWidth ?? bounds.defaultPercent;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      // Left panel dragged right (+deltaX) increases width
      const deltaPercent = (deltaX / windowWidth) * 100;
      const newPercent = currentWidthPct + deltaPercent;

      const clamped = Math.min(
        Math.max(newPercent, bounds.minPercent),
        bounds.maxPercent,
      );

      dispatch(setLeftPanelWidthPercent(clamped));
    };

    const onMouseUp = () => {
      setIsResizing(false);
      dispatch(setIsLeftPanelResizing(false));
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (isQueryInvalid) {
    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: '#ffffff',
          zIndex: 9999,
        }}
      >
        <NotFound />
      </div>
    );
  }

  return (
    <Fragment>
      <AnimatePresence>
        {panelOpen && (
          <motion.aside
            onTouchStart={(e) => {
              if (!isMobile) return;

              if (isInteractiveElement(e.target as HTMLElement)) return;

              setTouchStartX(e.touches[0].clientX);
            }}
            onTouchMove={(e) => {
              if (!isMobile) return;

              if (isInteractiveElement(e.target as HTMLElement)) return;

              setTouchEndX(e.touches[0].clientX);
            }}
            onTouchEnd={(e) => {
              if (!isMobile) return;

              if (isInteractiveElement(e.target as HTMLElement)) return;

              const distance = touchEndX - touchStartX;

              if (distance < -SWIPE_THRESHOLD) {
                dispatch(setIsLeftPanelOpen(false));
              }

              setTouchStartX(0);
              setTouchEndX(0);
            }}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            style={{
              ...(reduxLeftPanelWidth != null && !isMobile
                ? { width: `${reduxLeftPanelWidth}%` }
                : {}),
              ...(!isMobile ? { minWidth: '340px' } : {}),
            }}
            className={`
              absolute top-0 left-0
              h-full 
              bg-sidebar text-sidebar-foreground border border-sidebar-border shadow-lg
              flex flex-col gap-4
              p-4 rounded-none md:rounded-[10px]
              w-full md:min-w-[340px]
              ${reduxLeftPanelWidth != null && !isMobile
                ? 'md:top-5 md:left-5 md:h-[95%]'
                : 'md:top-5 md:left-5 md:h-[95%] md:w-[53%] lg:w-[36%] 2xl:w-[20%]'
              }
              ${isMapLoading ? 'z-60' : 'z-50'}
              ${isResizing ? 'select-none transition-none' : ''}
            `}
          >
            {/* RESIZE HANDLE (Right border of Left panel)
 */}
            {!isMobile && (
              <div
                onMouseDown={handleResizeMouseDown}
                onMouseEnter={() => setIsHandleHovered(true)}
                onMouseLeave={() => setIsHandleHovered(false)}
                className="hidden md:flex absolute top-0 bottom-0 -right-2.5 w-5 cursor-col-resize z-50 items-center justify-center group select-none"
                title="Drag to resize rightward"
              >
                <div
                  className={`
                    w-1.5 h-12 rounded-full flex items-center justify-center transition-all duration-200
                    ${isHandleHovered || isResizing
                      ? 'bg-[#C47B55] opacity-100 shadow-[0_0_10px_rgba(196,123,85,0.7)] scale-y-110'
                      : 'bg-white/40 opacity-0 group-hover:opacity-100'
                    }
                  `}
                >
                  <GripVertical className="w-3 h-3 text-white -mx-0.5" />
                </div>
              </div>
            )}

            <Fragment>
              <div className="flex flex-col w-full h-full overflow-auto overflow-x-hidden thin-scrollbar pr-1 space-y-4 relative z-10">
                {/* HEADER */}
                <div className="flex items-center justify-between mb-2 md:mb-4">
                  <h3 className="text-[18px] font-medium tracking-wider uppercase">
                    Layer Selection
                  </h3>
                  <button
                    onClick={() => dispatch(setIsLeftPanelOpen(false))}
                    className="p-1 -mt-1"
                    aria-label="Collapse layer panel"
                  >
                    <ChevronLeft />
                  </button>
                </div>

                {/* CATEGORY SECTION     */}
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                    {/* LEFT */}
                    <div className="text-sm font-semibold uppercase tracking-wider text-gray-400 hc:text-gray-500 select-none">
                      Category
                    </div>

                    {/* RIGHT */}
                    <div className="flex flex-wrap gap-2.5 min-w-0">
                      {categories.length === 0 ? (
                        <div className="text-gray-500">No categories</div>
                      ) : (
                        categories.map((c, idx) => (
                          <button
                            key={c.id || c.name || idx}
                            onClick={() => {
                              setSelectedCategory(c.name);
                              dispatch(setIsDrawerOpen(false));
                            }}
                            className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B25D34]"
                          >
                            <Tag
                              className={`${colorFor(idx)} whitespace-nowrap`}
                              selected={selectedCategory === c.name}
                            >
                              {String(c.name).toUpperCase()}
                            </Tag>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* LAYERS SECTION       */}
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                    {/* LEFT */}
                    <div className="text-sm font-semibold uppercase tracking-wider text-gray-400 hc:text-gray-500 select-none">
                      Layers
                    </div>

                    {/* RIGHT */}
                    <div className="flex flex-wrap gap-2.5 min-w-0">
                      {layersLoading ? (
                        <div className="flex gap-3 items-center text-sm text-gray-400">
                          <Loader2 className="animate-spin w-4 h-4" /> Loading
                          layers...
                        </div>
                      ) : fetchedLayersList.length === 0 ? (
                        <div className="text-gray-500">No layers</div>
                      ) : (
                        fetchedLayersList.map((layer, layerIdx) => {
                          const key = `${layerIdx}`;

                          return (
                            <div key={key} className="flex items-center gap-2">
                              <button
                                onClick={() => handleLayerSelect(layer)}
                                className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B25D34]"
                              >
                                <Tag
                                  className={`${colorFor(
                                    layerIdx,
                                  )} whitespace-nowrap`}
                                  selected={selectedLayerId === layer.id}
                                >
                                  {formatLabel(
                                    String(layer.layer_name).toUpperCase(),
                                  )}
                                </Tag>
                              </button>

                              {selectedLayerId === layer.id && (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenInfoIndex(
                                        openInfoIndex === key ? null : key,
                                      );
                                    }}
                                    className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 hover:cursor-pointer"
                                    aria-label="About this layer"
                                    aria-expanded={openInfoIndex === key}
                                  >
                                    <Info className="w-4 h-4 text-gray-400" />
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const layerName = String(
                                        layer.layer_id || layer.layer_name || '',
                                      )
                                        .toLowerCase()
                                        .replace(/\s+/g, '');
                                      const stateName = (
                                        state ||
                                        validStates.find(
                                          (s) => s.id === regionSelectedID,
                                        )?.region_req_name ||
                                        (selectedRegion
                                          ? String(selectedRegion)
                                            .toLowerCase()
                                            .replace(/[^a-z0-9]/g, '')
                                          : '') ||
                                        ''
                                      )
                                        .toLowerCase()
                                        .replace(/[^a-z0-9]/g, '');

                                      window.open(
                                        `https://dicra.nabard.org/stac/api-stac/collections/${layerName}/${stateName}`,
                                        '_blank',
                                        'noopener,noreferrer',
                                      );
                                    }}
                                    className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 hover:cursor-pointer"
                                    title="Open STAC collection (JSON, opens in a new tab)"
                                    aria-label="Open STAC collection (JSON, opens in a new tab)"
                                  >
                                    <Download className="w-4 h-4 text-gray-400" />
                                  </button>
                                </>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* EXPANDABLE DETAILS */}
                  {fetchedLayersList.map((layer, layerIdx) => {
                    const key = `${layerIdx}`;

                    return (
                      <div
                        key={`info-${key}`}
                        className={`mt-3 pl-[117px] pr-2 ${openInfoIndex === key ? 'block' : 'hidden'
                          }`}
                      >
                        <div className="flex flex-col gap-2">
                          <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 tracking-wide">
                            {layer.display_name || layer.layer_name}
                          </div>

                          <div className="text-sm text-gray-400 leading-relaxed">
                            {layer.long_description ||
                              `Description for ${layer.layer_name}`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* TYPE SECTION         */}
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                    {/* LEFT */}
                    <div className="text-sm font-semibold uppercase tracking-wider text-gray-400 hc:text-gray-500 select-none">
                      Type
                    </div>

                    {/* RIGHT */}
                    <div className="flex flex-wrap gap-2.5 min-w-0">
                      {['Raster', 'Vector'].map((t, idx) => {
                        const isDisabled = t === 'Raster' ? !rasterEnabled : !vectorEnabled;
                        const vectorBoundaryDisabled = false;

                        return (
                          <button
                            key={t}
                            className={`
                          rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B25D34]
                          ${isDisabled || vectorBoundaryDisabled
                                ? 'opacity-50 cursor-not-allowed'
                                : 'cursor-pointer'
                              }
                        `}
                            disabled={isDisabled || vectorBoundaryDisabled}
                            onClick={() => handleSelect(t as any)}
                          >
                            <Tag
                              className={`${colorFor(idx)} whitespace-nowrap`}
                              selected={selectedTile === t}
                              disabled={isDisabled || vectorBoundaryDisabled}
                            >
                              {t.toUpperCase()}
                            </Tag>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* BOUNDARY SECTION     */}
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                    {/* LEFT */}
                    <div className="text-sm font-semibold uppercase tracking-wider text-gray-400 hc:text-gray-500 select-none">
                      Boundary
                    </div>

                    {/* RIGHT */}
                    <div className="flex flex-wrap gap-2.5 min-w-0">
                      {['DISTRICT', 'MANDAL', 'Custom'].map((b, idx) => {
                        const isCustom = b === 'Custom';
                        const isDisabled =
                          isCustom &&
                          (layerDetails?.layer_name === 'WAREHOUSES' ||
                            layerDetails?.layer_name === 'COLD STORAGE' ||
                            layerDetails?.layer_id === 'warehouses' ||
                            layerDetails?.layer_id === 'coldstorage');

                        const displayText =
                          b === 'MANDAL' ? 'SUB DISTRICT' : b.toUpperCase();

                        return (
                          <button
                            key={b}
                            onClick={() =>
                              !isDisabled && handleBoundarySelect(b)
                            }
                            disabled={isDisabled}
                            className={`
                          rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B25D34]
                          ${isDisabled
                                ? 'opacity-50 cursor-not-allowed'
                                : 'cursor-pointer'
                              }
                        `}
                          >
                            <Tag
                              className={`${colorFor(idx)} whitespace-nowrap`}
                              selected={selectedBoundary === b}
                              disabled={isDisabled}
                            >
                              {displayText}
                            </Tag>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* DATE SECTION         */}
                {datesLoading ? (
                  <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                    <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                      <div className="text-sm font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 hc:text-gray-500 select-none">
                        Date
                      </div>
                      <div className="flex gap-3 items-center text-sm text-gray-400 hc:text-gray-500 min-w-0">
                        <Loader2 className="animate-spin w-4 h-4" /> Loading
                        dates...
                      </div>
                    </div>
                  </div>
                ) : (
                  layerAvailableDates.length > 0 &&
                  currentDate && (
                    <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                      <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                        {/* LEFT */}
                        <div className="text-sm font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 hc:text-gray-500 select-none">
                          Date
                        </div>

                        {/* RIGHT */}
                        <div className="flex items-center gap-2 w-full pr-3 min-w-0">
                          {/* PREV */}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentDateIndex <= 0}
                            className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                            onClick={() =>
                              setCurrentDateIndex((i) => Math.max(0, i - 1))
                            }
                          >
                            ‹
                          </Button>

                          {/* DATE AS POPOVER TRIGGER */}
                          <Popover
                            open={openDatePopover}
                            onOpenChange={setOpenDatePopover}
                            data-no-swipe
                          >
                            <PopoverTrigger asChild>
                              <Button
                                size={'sm'}
                                className="flex-1 bg-white border-0 shadow-none hover:border-2 hover:bg-white dark:bg-background dark:hover:bg-gray-700 dark:border-gray-600"
                              >
                                <Tag
                                  className={`${colorFor(
                                    0,
                                  )} whitespace-nowrap w-full cursor-pointer`}
                                  selected={false}
                                >
                                  <div className="text-md font-mono font-semibold text-center dark:text-gray-200">
                                    <span className="underline decoration-2 underline-offset-4">
                                      {formatDateDisplay(currentDate)}
                                    </span>
                                  </div>
                                </Tag>
                              </Button>
                            </PopoverTrigger>

                            <PopoverContent
                              side={isXL ? 'bottom' : 'top'}
                              align={isXL ? 'center' : 'start'}
                              className="w-72 mb-3 p-3 bg-white rounded-sm shadow-md border border-gray-200 dark:bg-card dark:border-gray-600"
                            >
                              <div className="flex flex-col gap-3">
                                {/* HEADING */}
                                <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 text-center dark:text-gray-400">
                                  Available Dates
                                </div>

                                {/* YEAR FILTER BADGES */}
                                <TooltipProvider>
                                  <div className="grid grid-cols-4 gap-2 justify-items-center">
                                    {availableYears.map((year) => {
                                      const isSelected = selectedYear === year;

                                      return (
                                        <Tooltip key={year} delayDuration={200}>
                                          <TooltipTrigger asChild>
                                            <Badge
                                              role="button"
                                              tabIndex={0}
                                              aria-pressed={isSelected}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                  e.preventDefault();
                                                  setSelectedYear(year);
                                                }
                                              }}
                                              onClick={() => {
                                                setSelectedYear(year);
                                              }}
                                              className={`
                                cursor-pointer px-2 py-1 text-xs rounded-full border transition
                                text-center w-full
                                ${isSelected
                                                  ? 'bg-[#C47B55] text-white border-transparent'
                                                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700'
                                                }
                              `}
                                            >
                                              {year}
                                            </Badge>
                                          </TooltipTrigger>

                                          <TooltipContent
                                            side="top"
                                            align="center"
                                            className="dark:bg-gray-700 dark:text-gray-200"
                                          >
                                            <span className="text-xs">
                                              {isSelected
                                                ? 'Selected year'
                                                : `Click to select year ${year}`}
                                            </span>
                                          </TooltipContent>
                                        </Tooltip>
                                      );
                                    })}
                                  </div>
                                </TooltipProvider>

                                {/* DATE LIST */}
                                <div className="max-h-64 overflow-y-auto thin-scrollbar flex flex-col gap-1 items-center">
                                  {[...filteredDates].reverse().map((d: any) => {
                                    const isActive = d.original === currentDate;

                                    return (
                                      <button
                                        key={d.original}
                                        onClick={() => {
                                          const idx = sortedDates.findIndex(
                                            (x: any) => x.original === d.original,
                                          );
                                          if (idx !== -1) {
                                            setCurrentDateIndex(idx);
                                            setOpenDatePopover(false);
                                          }
                                        }}
                                        className={`
                          w-full px-3 py-2 text-sm rounded-md text-center
                          ${isActive
                                            ? 'bg-[#C47B55] text-white'
                                            : 'hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300'
                                          }
                        `}
                                      >
                                        {formatDateDisplay(d.original)}
                                      </button>
                                    );
                                  })}

                                  {filteredDates.length === 0 && (
                                    <div className="text-xs text-gray-400 dark:text-gray-500 py-2">
                                      No dates for selected year
                                    </div>
                                  )}
                                </div>
                              </div>
                            </PopoverContent>
                          </Popover>

                          {/* NEXT */}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentDateIndex >= sortedDates.length - 1}
                            className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                            onClick={() =>
                              setCurrentDateIndex((i) =>
                                Math.min(sortedDates.length - 1, i + 1),
                              )
                            }
                          >
                            ›
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                )}

                {is2XL && (
                  <div
                    className="
                      pointer-events-none
                      absolute bottom-[5%] -left-[20%]
                      w-full h-[75%]
                      overflow-hidden
                      z-0
                    "
                  >
                    <img
                      src={DicraSmall}
                      alt="Panel background"
                      className="
                        absolute bottom-0
                        w-full
                        h-[60%]
                        opacity-10
                        dark:opacity-30
                        select-none
                      "
                    />
                  </div>
                )}
              </div>
            </Fragment>
          </motion.aside>
        )}
      </AnimatePresence>

      {!panelOpen && (
        <div className="absolute top-4 left-4 z-20">
          <Button
            onClick={() => {
              dispatch(setIsLeftPanelOpen(true));
              dispatch(setIsDrawerOpen(false));
            }}
            variant="outline"
            size="lg"
            className="
              rounded-sm
              p-3
              flex items-center gap-2
              hover:cursor-pointer
              transition-colors duration-200

              bg-sidebar text-sidebar-foreground
              border border-sidebar-border
              shadow-md
              hover:bg-sidebar-accent
            "
          >
            <span className="text-md font-medium">Layers</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </Fragment>
  );
};

export default LayerSelection;
