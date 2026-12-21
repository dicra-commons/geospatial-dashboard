/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, {
  Fragment,
  useEffect,
  useMemo,
  useState,
  lazy,
  Suspense,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Info,
  Loader2,
  MapPin,
  X,
} from 'lucide-react';
import { useMediaQuery } from 'react-responsive';
import dayjs from 'dayjs';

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

import DicraSmall from '@/assets/image/dicra-small.svg';
import { formatLabel } from '@/utils/formatters';
import { formatDateDisplay } from '@/utils/dateUtils';
import { getTrendForRaster } from '@/api/ApiService';
import { decryptJose } from '@/utils/decrypt';
import { getLayerIdForDPPDTrend } from '@/utils/layerFormatters';
import { useSelector } from 'react-redux';
import { selectSelectedRegion } from '@/redux/slices/statesSlice';
import { CompareLegend } from './CompareLegend';
import type { ClickPayload } from './Analysis';

const TimeSeriesApexChart = lazy(
  () => import('@/components/CustomCharts/TimeSeriesApexChart'),
);

export interface LayerConfig {
  id: number;
  layer_id: string | number;
  layer_name: string;
  display_name: string;
  category_id: number;
  category_name?: string;
  isavailable: boolean;
  multiple_files: boolean;
  long_description?: string;
  unit?: string;
}

export interface CompareLayerPanelProps {
  side: 'left' | 'right';
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  allLayers: LayerConfig[];
  selectedLayer: LayerConfig | null;
  onSelectLayer: (layer: LayerConfig) => void;
  layersLoading?: boolean;
  availableDates: string[];
  selectedDate: Date | string | undefined;
  onSelectDate: (date: string) => void;
  clickData: ClickPayload | null;
  onClearLocation?: () => void;
  isMapLoading?: boolean;
  widthPercent?: number;
  onWidthChange?: (width: number) => void;
}

const getResizeBounds = () => {
  if (typeof window === 'undefined') {
    return { defaultPercent: 27, minPercent: 25, maxPercent: 35 };
  }
  const w = window.innerWidth;
  if (w >= 1536) {
    // 2xl: ballpark 25% (min 20%, max 32%)
    return { defaultPercent: 25, minPercent: 20, maxPercent: 32 };
  } else if (w >= 1024) {
    // lg: required min 25%, max 35% (default 27%)
    return { defaultPercent: 27, minPercent: 25, maxPercent: 35 };
  } else if (w >= 768) {
    // md: ballpark 53% (min 40%, max 65%)
    return { defaultPercent: 53, minPercent: 40, maxPercent: 65 };
  }
  return { defaultPercent: 100, minPercent: 100, maxPercent: 100 };
};

const CATEGORIES = [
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
  'text-[#3A7F7A] hc:text-[#387B77]', // deep teal
  'text-[#D77A3E] hc:text-[#AF5A24]', // darker orange
  'text-[#7B6EA0] hc:text-[#77699D]', // another dark purple shade
  'text-[#4F8A5B] hc:text-[#487D52]', // deep muted green
  'text-[#B85C3A] hc:text-[#B05838]', // earthy rust red
  'text-[#4A6FA5]', // slate indigo blue
];

export const CompareLayerPanel: React.FC<CompareLayerPanelProps> = ({
  side,
  isOpen,
  onOpenChange,
  allLayers,
  selectedLayer,
  onSelectLayer,
  layersLoading = false,
  availableDates,
  selectedDate,
  onSelectDate,
  clickData,
  onClearLocation,
  isMapLoading = false,
  widthPercent,
  onWidthChange,
}) => {
  const isRight = side === 'right';
  const isMobile = useMediaQuery({ maxWidth: 768 });
  const isXL = useMediaQuery({ minWidth: 1536 });
  const is2XL = useMediaQuery({ query: '(min-width: 1536px)' });

  /* PANEL RESIZE STATE                           */
  const [localWidthPercent, setLocalWidthPercent] = useState<number | null>(
    null,
  );
  const activeWidthPercent = widthPercent ?? localWidthPercent;

  const [isResizing, setIsResizing] = useState(false);
  const [isHandleHovered, setIsHandleHovered] = useState(false);

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);

    const startX = e.clientX;
    const windowWidth = window.innerWidth;
    const bounds = getResizeBounds();
    const currentWidthPct = activeWidthPercent ?? bounds.defaultPercent;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      // Left panel: dragging right (+deltaX) increases width
      // Right panel: dragging left (-deltaX) increases width
      const deltaPercent = (deltaX / windowWidth) * 100;
      const newPercent = isRight
        ? currentWidthPct - deltaPercent
        : currentWidthPct + deltaPercent;

      const clamped = Math.min(
        Math.max(newPercent, bounds.minPercent),
        bounds.maxPercent,
      );

      if (onWidthChange) {
        onWidthChange(clamped);
      } else {
        setLocalWidthPercent(clamped);
      }
    };

    const onMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const selectedRegion = useSelector(selectSelectedRegion);

  const [touchStartX, setTouchStartX] = useState(0);
  const [touchEndX, setTouchEndX] = useState(0);
  const SWIPE_THRESHOLD = 60;

  const colorFor = (i: number) => TAG_COLORS[i % TAG_COLORS.length];

  /* CATEGORY STATE                               */
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    if (selectedLayer?.category_id) {
      const match = CATEGORIES.find((c) => c.id === selectedLayer.category_id);
      if (match) return match.name;
    }
    return CATEGORIES[0].name;
  });

  // Sync category when selectedLayer changes externally
  useEffect(() => {
    if (selectedLayer?.category_id) {
      const match = CATEGORIES.find((c) => c.id === selectedLayer.category_id);
      if (match) {
        setSelectedCategory(match.name);
      }
    }
  }, [selectedLayer?.id, selectedLayer?.layer_id, selectedLayer?.category_id]);

  // Fallback category if allLayers updates and currently selected category has no layers
  useEffect(() => {
    if (allLayers.length > 0) {
      if (selectedLayer?.category_id) {
        const match = CATEGORIES.find((c) => c.id === selectedLayer.category_id);
        if (match) {
          setSelectedCategory(match.name);
          return;
        }
      }

      const currentCat = CATEGORIES.find(
        (c) => c.name.toLowerCase() === selectedCategory.toLowerCase(),
      );
      const currentCatHasLayers = allLayers.some(
        (l) =>
          l.category_id === currentCat?.id &&
          l.isavailable &&
          l.multiple_files,
      );
      if (!currentCatHasLayers) {
        const firstAvailable = allLayers.find(
          (l) => l.isavailable && l.multiple_files,
        );
        if (firstAvailable) {
          const match = CATEGORIES.find(
            (c) => c.id === firstAvailable.category_id,
          );
          if (match) {
            setSelectedCategory(match.name);
          }
        }
      }
    }
  }, [allLayers]);

  /* FILTERED LAYERS LIST                          */
  const fetchedLayersList = useMemo(() => {
    const cat = CATEGORIES.find(
      (c) => c.name.toLowerCase() === selectedCategory.toLowerCase(),
    );
    if (!cat) return [];
    return allLayers.filter(
      (l) => l.category_id === cat.id && l.isavailable && l.multiple_files,
    );
  }, [allLayers, selectedCategory]);

  /* DATE PARSING & PAGINATION                    */
  const [openDatePopover, setOpenDatePopover] = useState(false);

  const sortedDates = useMemo(() => {
    if (!availableDates?.length) return [];
    return (availableDates as string[])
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
  }, [availableDates]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    sortedDates.forEach((d: any) => {
      const year = Number(d.original.split('-')[2]);
      if (!isNaN(year)) years.add(year);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [sortedDates]);

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number | null>(() =>
    availableYears.includes(currentYear)
      ? currentYear
      : availableYears[0] || null,
  );

  useEffect(() => {
    if (!availableYears.length) {
      setSelectedYear(null);
      return;
    }
    if (selectedDate) {
      const y = Number(String(selectedDate).split('-')[2]);
      if (!isNaN(y) && availableYears.includes(y)) {
        setSelectedYear(y);
        return;
      }
    }
    setSelectedYear(
      availableYears.includes(currentYear) ? currentYear : availableYears[0],
    );
  }, [availableYears, currentYear, selectedDate]);

  // Reset popover and expanded layer info when selectedLayer or region changes
  useEffect(() => {
    setOpenDatePopover(false);
    setOpenInfoIndex(null);
  }, [selectedLayer?.id, selectedRegion]);

  const filteredDates = useMemo(() => {
    if (!selectedYear) return [];
    return sortedDates.filter((d: any) => {
      const year = Number(d.original.split('-')[2]);
      return year === selectedYear;
    });
  }, [sortedDates, selectedYear]);

  const currentDateIndex = useMemo(() => {
    if (!selectedDate || !sortedDates.length) return 0;
    const idx = sortedDates.findIndex((d: any) => d.original === selectedDate);
    return idx >= 0 ? idx : 0;
  }, [selectedDate, sortedDates]);

  /* EXPANDABLE INFO INDEX                        */
  const [openInfoIndex, setOpenInfoIndex] = useState<string | null>(null);

  /* TREND ANALYSIS STATE                         */
  const [selectedRange, setSelectedRange] = useState<number>(1);
  const [trendData, setTrendData] = useState<[number, number][]>([]);
  const [isLoadingTrend, setIsLoadingTrend] = useState(false);

  const handleTrendFetch = async (years: number) => {
    if (!clickData || !selectedLayer?.layer_id) return;
    setSelectedRange(years);
    setIsLoadingTrend(true);

    const endDate = dayjs();
    const startDate = endDate.subtract(years, 'year');

    const payload = {
      startdate: startDate.format('YYYY-MM-DD'),
      enddate: endDate.format('YYYY-MM-DD'),
      layer_id: getLayerIdForDPPDTrend(selectedLayer),
      latitude: clickData.lat,
      longitude: clickData.lng,
      state_name: selectedRegion,
    };

    try {
      const res = await getTrendForRaster(payload);
      if (res?.status === 200 && res.data !== '') {
        const decrypted = await decryptJose(res.data);
        setTrendData(decrypted?.trend || []);
      } else {
        setTrendData([]);
      }
    } catch (e) {
      console.error('Trend fetch error:', e);
      setTrendData([]);
    } finally {
      setIsLoadingTrend(false);
    }
  };

  useEffect(() => {
    if (clickData && selectedLayer?.layer_id && selectedRegion) {
      handleTrendFetch(1);
    } else {
      setTrendData([]);
    }
  }, [clickData?.lat, clickData?.lng, selectedLayer?.layer_id, selectedRegion]);

  const rangeOptions = [
    { value: 1, label: '1Y' },
    { value: 3, label: '3Y' },
    { value: 5, label: '5Y' },
    { value: 10, label: '10Y' },
  ];

  /* TOUCH / SWIPE HELPERS                        */
  const isInteractiveElement = (el: HTMLElement | null) => {
    if (!el) return false;
    return !!el.closest('button, a, [role="button"], [data-no-swipe]');
  };

  const initialMotion = isRight ? { x: '100%' } : { x: '-100%' };
  const animateMotion = { x: 0 };
  const exitMotion = isRight ? { x: '100%' } : { x: '-100%' };

  const [isPanelHovered, setIsPanelHovered] = useState(false);

  return (
    <Fragment>
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            onMouseEnter={() => setIsPanelHovered(true)}
            onMouseLeave={() => setIsPanelHovered(false)}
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
              if (!isRight && distance < -SWIPE_THRESHOLD) {
                onOpenChange(false);
              }
              if (isRight && distance > SWIPE_THRESHOLD) {
                onOpenChange(false);
              }
              setTouchStartX(0);
              setTouchEndX(0);
            }}
            initial={initialMotion}
            animate={animateMotion}
            exit={exitMotion}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            style={
              activeWidthPercent != null && !isMobile
                ? { width: `${activeWidthPercent}%` }
                : undefined
            }
            className={`
              absolute top-0
              ${isRight ? 'right-0 md:right-5' : 'left-0 md:left-5'}
              h-full
              bg-sidebar text-sidebar-foreground border border-sidebar-border shadow-lg
              flex flex-col gap-4
              p-4 rounded-none md:rounded-[10px]
              w-full
              ${activeWidthPercent != null && !isMobile
                ? 'md:top-5 md:h-[95%]'
                : 'md:top-5 md:h-[95%] md:w-[53%] lg:w-[27%] 2xl:w-[25%]'
              }
              ${isMapLoading ? 'z-60' : 'z-50'}
              ${isResizing ? 'select-none transition-none' : ''}
            `}
          >
            {/* RESIZE HANDLE (Right border of Left panel, Left border of Right panel)
 */}
            {!isMobile && (
              <div
                onMouseDown={handleResizeMouseDown}
                onMouseEnter={() => setIsHandleHovered(true)}
                onMouseLeave={() => setIsHandleHovered(false)}
                className={`
                  hidden md:flex absolute top-0 bottom-0 ${isRight ? '-left-2.5' : '-right-2.5'
                  } w-5
                  cursor-col-resize z-50 items-center justify-center
                  group select-none
                `}
                title={`Drag to resize ${isRight ? 'leftward' : 'rightward'}`}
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

            {/* HEADER (Sticky at top)
 */}
            <div className="flex items-center justify-between shrink-0 mb-1 md:mb-2 relative z-20">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-full ${isRight
                      ? 'bg-red-500/20 border border-red-400/40'
                      : 'bg-sky-500/20 border border-sky-400/40'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isRight ? 'bg-red-400' : 'bg-sky-400'
                      }`}
                  />
                </span>
                <h3 className="text-[18px] font-medium tracking-wider uppercase">
                  {isRight ? 'Layer B' : 'Layer A'}
                </h3>
              </div>

              <div className="flex items-center gap-1">
                {clickData && onClearLocation && (
                  <button
                    onClick={onClearLocation}
                    className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                    title="Clear location marker"
                  >
                    <X size={16} />
                  </button>
                )}
                <button
                  onClick={() => onOpenChange(false)}
                  className="p-1 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 hover:cursor-pointer transition-colors"
                  title="Close panel"
                >
                  {isRight ? <ChevronRight /> : <ChevronLeft />}
                </button>
              </div>
            </div>

            {/* SCROLLABLE CONTENT (Below Header)
 */}
            <div
              className={`flex flex-col w-full flex-1 overflow-auto overflow-x-hidden ${isPanelHovered ? 'thin-scrollbar' : 'no-scrollbar'
                } sidebar-scroll pr-2 relative z-10`}
            >
              {/* CATEGORY SECTION
 */}
              <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                <div className="grid grid-cols-[35%_65%] md:grid-cols-[30%_70%] items-center gap-2">
                  <div className="text-sm pt-0.5 font-semibold uppercase tracking-widest text-gray-400">
                    Category
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {CATEGORIES.map((c, idx) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCategory(c.name);
                          setOpenInfoIndex(null);
                        }}
                        className="focus:outline-none"
                      >
                        <Tag
                          className={`${colorFor(idx)} whitespace-nowrap`}
                          selected={
                            selectedCategory.toLowerCase() ===
                            c.name.toLowerCase()
                          }
                        >
                          {String(c.name).toUpperCase()}
                        </Tag>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* LAYERS SECTION
 */}
              <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                <div className="grid grid-cols-[35%_65%] md:grid-cols-[30%_70%] items-center gap-2">
                  <div className="pt-0.5 text-sm font-semibold uppercase tracking-widest text-gray-400">
                    Layers
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {layersLoading ? (
                      <div className="flex gap-3 items-center text-sm text-gray-400">
                        <Loader2 className="animate-spin w-4 h-4" /> Loading
                        layers...
                      </div>
                    ) : fetchedLayersList.length === 0 ? (
                      <div className="text-gray-500 text-sm">
                        No layers available
                      </div>
                    ) : (
                      fetchedLayersList.map((layer, layerIdx) => {
                        const key = `${layerIdx}`;
                        const isSelected = selectedLayer?.id === layer.id;
                        return (
                          <div key={key} className="flex items-center gap-2">
                            <button
                              onClick={() => onSelectLayer(layer)}
                              className="focus:outline-none text-left"
                            >
                              <Tag
                                className={`${colorFor(
                                  layerIdx,
                                )} whitespace-nowrap`}
                                selected={isSelected}
                              >
                                {formatLabel(
                                  String(layer.layer_name).toUpperCase(),
                                )}
                              </Tag>
                            </button>

                            {isSelected && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenInfoIndex(
                                    openInfoIndex === key ? null : key,
                                  );
                                }}
                                className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 hover:cursor-pointer transition-colors"
                              >
                                <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" />
                              </button>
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
                      className={`mt-3 pl-[36.5%] md:pl-[32%] pr-2 ${openInfoIndex === key ? 'block' : 'hidden'
                        }`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="text-sm font-semibold text-gray-800 dark:text-gray-100 tracking-wide">
                          {layer.display_name || layer.layer_name}
                          {layer.category_id === 9 ? ' DPPD' : ''}
                        </div>

                        <div className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                          {layer.long_description ||
                            `Description for ${layer.layer_name}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DATE SECTION
 */}
              {availableDates.length > 0 && (
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[35%_65%] md:grid-cols-[30%_70%] items-center gap-2">
                    <div className="pt-0.5 text-sm font-semibold uppercase tracking-widest text-gray-400">
                      Date
                    </div>

                    <div className="flex items-center gap-2 w-full pr-1">
                      {/* PREV BUTTON */}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentDateIndex <= 0}
                        className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                        onClick={() => {
                          const prevIdx = Math.max(0, currentDateIndex - 1);
                          if (sortedDates[prevIdx]) {
                            onSelectDate(sortedDates[prevIdx].original);
                          }
                        }}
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
                            size="sm"
                            className="flex-1 bg-white border-0 shadow-none hover:border hover:bg-white dark:bg-background dark:hover:bg-gray-700 dark:border-gray-600"
                          >
                            <Tag
                              className={`${colorFor(
                                0,
                              )} whitespace-nowrap w-full cursor-pointer`}
                              selected={false}
                            >
                              <div className="text-md font-mono font-semibold text-center dark:text-gray-200">
                                <span className="underline decoration-2 underline-offset-4">
                                  {formatDateDisplay(selectedDate as string)}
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
                            <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 text-center dark:text-gray-400">
                              Available Dates
                            </div>

                            {/* YEAR FILTER BADGES */}
                            <TooltipProvider>
                              <div className="grid grid-cols-4 gap-2 justify-items-center">
                                {availableYears.map((year) => {
                                  const isYearSelected = selectedYear === year;
                                  return (
                                    <Tooltip key={year} delayDuration={200}>
                                      <TooltipTrigger asChild>
                                        <Badge
                                          onClick={() => setSelectedYear(year)}
                                          className={`
                                            cursor-pointer px-2 py-1 text-xs rounded-full border transition
                                            text-center w-full
                                            ${isYearSelected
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
                                          {isYearSelected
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
                                const isActive = d.original === selectedDate;
                                return (
                                  <button
                                    key={d.original}
                                    onClick={() => {
                                      onSelectDate(d.original);
                                      setOpenDatePopover(false);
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

                      {/* NEXT BUTTON */}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentDateIndex >= sortedDates.length - 1}
                        className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                        onClick={() => {
                          const nextIdx = Math.min(
                            sortedDates.length - 1,
                            currentDateIndex + 1,
                          );
                          if (sortedDates[nextIdx]) {
                            onSelectDate(sortedDates[nextIdx].original);
                          }
                        }}
                      >
                        ›
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* LEGEND SECTION
 */}
              {selectedLayer && (
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[35%_65%] md:grid-cols-[30%_70%] items-center gap-2">
                    <div className="pt-0.5 text-sm font-semibold uppercase tracking-widest text-gray-400">
                      Legend
                    </div>
                    <div className="w-full">
                      <CompareLegend
                        layer={selectedLayer}
                        clickData={clickData}
                        align={side}
                        className="w-full space-y-2.5 text-black dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* LOCATION & VALUE SECTION
 */}
              {selectedLayer && clickData && (
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[35%_65%] md:grid-cols-[30%_70%] items-center gap-2 pr-1">
                    <div className="pt-0.5 text-sm font-semibold uppercase tracking-widest text-gray-400">
                      Location
                    </div>
                    <div className="flex items-center justify-between gap-2 w-full min-w-0 pr-1">
                      <div className="flex items-center gap-1 min-w-0 flex-wrap">
                        <span
                          className="text-gray-500 dark:text-gray-300 font-medium text-[18px] leading-[130%] truncate"
                          title={
                            clickData.region_name ||
                            `${clickData.lat.toFixed(2)}, ${clickData.lng.toFixed(2)}`
                          }
                        >
                          {clickData.region_name ||
                            `${clickData.lat.toFixed(2)}, ${clickData.lng.toFixed(2)}`}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[11px] text-gray-500 dark:text-gray-400 shrink-0 whitespace-nowrap">
                          <MapPin className="w-3 h-3 text-[#C47B55] shrink-0" />
                          {clickData.lat.toFixed(2)}, {clickData.lng.toFixed(2)}
                        </span>
                      </div>
                      <span className="font-mono bg-[#C47B55]/15 text-[#C47B55] dark:bg-[#C47B55]/25 dark:text-[#E89569] border border-[#C47B55]/30 px-2 py-0.5 text-xs font-semibold rounded-sm shadow-xs whitespace-nowrap shrink-0 ml-auto">
                        {typeof clickData.pixel === 'number'
                          ? clickData.pixel.toFixed(2)
                          : clickData.pixel}{' '}
                        {selectedLayer.unit || ''}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TREND ANALYSIS SECTION
 */}
              {selectedLayer && (
                <div className="py-4 border-t border-[#C47B55]/30 dark:border-[#C47B55]/30">
                  <div className="grid grid-cols-[35%_65%] md:grid-cols-[30%_70%] items-center gap-2">
                    <div className="pt-0.5 text-sm font-semibold uppercase tracking-widest text-gray-400">
                      Trend
                    </div>
                    <div className="w-full flex flex-col gap-2.5">
                      {clickData ? (
                        <div className="flex flex-col gap-2">
                          <div className="grid grid-cols-4 gap-1.5 w-full">
                            {rangeOptions.map(({ value, label }) => {
                              const isActive = selectedRange === value;
                              return (
                                <button
                                  key={value}
                                  onClick={() => handleTrendFetch(value)}
                                  className={`
                                    h-6 px-2 rounded text-xs font-mono font-semibold transition-all w-full text-center flex items-center justify-center cursor-pointer
                                    ${isActive
                                      ? 'bg-[#C47B55] text-white shadow-xs'
                                      : 'bg-white/40 dark:bg-white/10 hover:bg-white/60 dark:hover:bg-white/20 text-gray-700 dark:text-gray-200'
                                    }
                                  `}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="w-full min-h-[120px] flex items-center justify-center px-0 py-1">
                            {isLoadingTrend ? (
                              <div className="flex flex-col items-center gap-2 py-4">
                                <Loader2 className="animate-spin w-5 h-5 text-[#C47B55]" />
                                <span className="text-[11px] font-mono text-gray-400">
                                  Fetching trend data…
                                </span>
                              </div>
                            ) : Array.isArray(trendData) &&
                              trendData.length > 0 ? (
                              <Suspense
                                fallback={
                                  <div className="flex flex-col items-center gap-2 py-4">
                                    <Loader2 className="animate-spin w-5 h-5 text-[#C47B55]" />
                                    <span className="text-[11px] font-mono text-gray-400">
                                      Loading Chart…
                                    </span>
                                  </div>
                                }
                              >
                                <div className="w-full px-0">
                                  <TimeSeriesApexChart
                                    yAxisName={formatLabel(
                                      selectedLayer.layer_name,
                                    )}
                                    data={trendData}
                                    height={130}
                                  />
                                </div>
                              </Suspense>
                            ) : (
                              <div className="flex flex-col items-center gap-1 py-3 text-center">
                                <span className="text-[11px] text-gray-400">
                                  No trend data available for this point
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400 italic py-1">
                          Click on the map to view historical trend analysis.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* WATERMARK ON 2XL
 */}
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
          </motion.aside>
        )}
      </AnimatePresence>

      {/* COLLAPSED FLOATING TOGGLE BUTTON
 */}
      {!isOpen && (
        <div
          className={`
            absolute top-4 z-30
            ${isRight ? 'right-4' : 'left-4'}
          `}
        >
          <Button
            onClick={() => onOpenChange(true)}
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
            {isRight ? (
              <Fragment>
                <ChevronLeft className="h-4 w-4" />
                <span className="text-md font-medium">Layer B</span>
              </Fragment>
            ) : (
              <Fragment>
                <span className="text-md font-medium">Layer A</span>
                <ChevronRight className="h-4 w-4" />
              </Fragment>
            )}
          </Button>
        </div>
      )}
    </Fragment>
  );
};

export default CompareLayerPanel;
