import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMediaQuery } from 'react-responsive';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

import RankCard from './CardSections/Rank/RankCard';

import { useDispatch, useSelector } from 'react-redux';
import {
  selectLayerDetails,
  selectRasterDetailsOnClick,
  setRasterDetailsOnClick,
  selectRasterDetailsLoading,
  setRasterDetailsLoading,
} from '@/redux/slices/rasterSlice';
import {
  selectFeatureDetailsForShapeOutline,
  selectVectorDetailsOnClick,
  setFeatureDetailsForShapeOutline,
  setVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';
import {
  selectBoundaryFormat,
  selectIsDrawerOpen,
  selectTileFormat,
  setIsDrawerOpen,
  setZStatForCustomShape,
} from '@/redux/slices/drawerSlice';

import VectorTrend from './Trend/VectorTrend';
import RasterTrend from './Trend/RasterTrend';
import { Calendar, GripVertical, Info, MapPin, Loader2 } from 'lucide-react';
import CustomShapeTrend from './Trend/CustomShapeTrend';
import LayerPercentageTrend from './Trend/LayerPercentageTrend';
import { percentageLayersOnlyForTrend } from '@/utils/layerPercentageTransform';
import {
  selectAreaOfShapeInCustomBoundary,
  selectPointerCountInsidePolygon,
  selectPointerMapData,
  setCustomShapeGeojson,
  setPointerMapData,
  setSelectedDistrictFromSearch,
  setSelectedMandalFromSearch,
  setSelectedOsmLocation,
} from '@/redux/slices/unsavedSlices';
import {
  Card,
  CardContent,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import MiniMap from '@/components/Map/Minimap/MiniMap';
import { Fragment } from 'react/jsx-runtime';

import { InfoCard_v2 } from './CardSections/Rank/InfoCard_v2';

// Category Lookup
const categories = [
  { id: 1, name: 'Vegetation' },
  { id: 2, name: 'Crop' },
  { id: 3, name: 'Soil' },
  { id: 4, name: 'Water' },
  { id: 5, name: 'Weather' },
  { id: 6, name: 'Socio-Economic' },

  { id: 7, name: 'Environmental' },
  { id: 8, name: 'Infrastructure' },
  { id: 9, name: 'Analytical' },

  { id: 10, name: 'Misc.' },
];

const HIDDEN_TREND_LAYER_IDS = [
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
];

export default function SidePanel() {
  const dispatch = useDispatch();

  const isDrawerOpen = useSelector(selectIsDrawerOpen);

  const selectedFormat = useSelector(selectTileFormat); // 'Raster' | 'Vector'

  const selectedBoundary = useSelector(selectBoundaryFormat);

  const layerDetails = useSelector(selectLayerDetails);

  const vectorDetails = useSelector(selectVectorDetailsOnClick);

  const rasterDetails = useSelector(selectRasterDetailsOnClick);

  const rasterDetailsLoading = useSelector(selectRasterDetailsLoading);

  const areaOfShapeInCustomBoundary = useSelector(
    selectAreaOfShapeInCustomBoundary,
  );

  const pointerMapDataDetails = useSelector(selectPointerMapData);

  const featureDetailsForShapeOutline = useSelector(
    selectFeatureDetailsForShapeOutline,
  );

  const pointerCountInsidePolygon = useSelector(
    selectPointerCountInsidePolygon,
  );

  const layerTitle = layerDetails?.display_name || 'Layer';
  const layerCategory =
    categories.find((c) => c.id === layerDetails?.category_id)?.name ||
    'Unknown Category';

  const handleClose = () => {
    dispatch(setIsDrawerOpen(false));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setRasterDetailsLoading(false));
    dispatch(setZStatForCustomShape(null));
    dispatch(setCustomShapeGeojson(null));
    dispatch(setPointerMapData(null));
    dispatch(setFeatureDetailsForShapeOutline(null));
    dispatch(setSelectedDistrictFromSearch(null));
    dispatch(setSelectedMandalFromSearch(null));
    dispatch(setSelectedOsmLocation(null));
  };

  const hasDate = Boolean(pointerMapDataDetails?.acq_date);
  const hasSatellite = Boolean(pointerMapDataDetails?.satellite);
  const hasLatLng =
    (pointerMapDataDetails?.latitude != null &&
      pointerMapDataDetails?.longitude != null) ||
    Boolean(pointerCountInsidePolygon?.regionProperty?.centroid);
  const hasArea = Boolean(pointerCountInsidePolygon?.regionProperty?.area);

  const itemCount = [hasDate, hasSatellite, hasLatLng, hasArea].filter(
    Boolean,
  ).length;

  const isMobile = useMediaQuery({ maxWidth: 767 });

  const regionName =
    selectedBoundary === 'MANDAL'
      ? pointerCountInsidePolygon?.regionProperty?.subdistrict_name
      : pointerCountInsidePolygon?.regionProperty?.district_name;

  const gridColsClass = itemCount <= 2 ? 'grid-cols-1' : 'grid-cols-2';

  /* PANEL RESIZE STATE                           */
  const [panelWidthPercent, setPanelWidthPercent] = useState<number | null>(
    null,
  );
  const [isResizing, setIsResizing] = useState(false);
  const [isHandleHovered, setIsHandleHovered] = useState(false);

  const getResizeBounds = () => {
    if (typeof window === 'undefined') {
      return { defaultPercent: 33, minPercent: 25, maxPercent: 45 };
    }
    const w = window.innerWidth;
    if (w >= 1536) {
      // 2xl: default 25% (min 20%, max 35%)
      return { defaultPercent: 25, minPercent: 20, maxPercent: 35 };
    } else if (w >= 1024) {
      // lg: default 33% (min 25%, max 45%)
      return { defaultPercent: 33, minPercent: 25, maxPercent: 45 };
    } else if (w >= 768) {
      // md: default 53% (min 40%, max 65%)
      return { defaultPercent: 53, minPercent: 40, maxPercent: 65 };
    }
    return { defaultPercent: 100, minPercent: 100, maxPercent: 100 };
  };

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);

    const startX = e.clientX;
    const windowWidth = window.innerWidth;
    const bounds = getResizeBounds();
    const currentWidthPct = panelWidthPercent ?? bounds.defaultPercent;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      // Right panel dragged left (-deltaX) increases width
      const deltaPercent = (deltaX / windowWidth) * 100;
      const newPercent = currentWidthPct - deltaPercent;

      const clamped = Math.min(
        Math.max(newPercent, bounds.minPercent),
        bounds.maxPercent,
      );

      setPanelWidthPercent(clamped);
    };

    const onMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          style={
            panelWidthPercent != null && !isMobile
              ? { width: `${panelWidthPercent}%` }
              : undefined
          }
          className={`
            absolute top-0 right-0
            h-full
            bg-sidebar text-sidebar-foreground border border-sidebar-border shadow-lg
            flex flex-col gap-4
            p-0 rounded-none md:rounded-2xl
            w-full
            ${panelWidthPercent != null && !isMobile
              ? 'md:top-5 md:right-5 md:h-[95%]'
              : 'md:top-5 md:right-5 md:h-[95%] md:w-[53%] lg:w-[33%] 2xl:w-[25%]'
            }
            z-50
            ${isResizing ? 'select-none transition-none' : ''}
          `}
        >
          {/* RESIZE HANDLE (Left border of Right panel)
 */}
          {!isMobile && (
            <div
              onMouseDown={handleResizeMouseDown}
              onMouseEnter={() => setIsHandleHovered(true)}
              onMouseLeave={() => setIsHandleHovered(false)}
              className="hidden md:flex absolute top-0 bottom-0 -left-2.5 w-5 cursor-col-resize z-50 items-center justify-center group select-none"
              title="Drag to resize leftward"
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
          {rasterDetailsLoading && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-[100] flex flex-col items-center justify-center p-6 rounded-none md:rounded-2xl">
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 text-[25px] md:text-xl font-bold text-foreground 
                   hover:bg-muted h-[37px] w-[37px] md:h-8 md:w-8 flex items-center justify-center rounded-full z-[110]"
                aria-label="Close"
              >
                ×
              </button>
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="animate-spin w-10 h-10 text-[#C47B55]" />
                {/* <p className="text-sm text-muted-foreground font-semibold">Retrieving location data...</p> */}
              </div>
            </div>
          )}

          {/* STICKY TOP INFO CARD */}
          <div className="sticky top-0 z-50 bg-transparent rounded-xl pt-4 px-4 pb-2 sm:pt-6 sm:px-6 sm:pb-3">
            <div
              className="relative flex items-stretch justify-between rounded-md p-5
                 bg-[#C47B55]/10 dark:bg-[#C47B55]/20"
            >
              {/* Close button inside card */}
              <button
                onClick={handleClose}
                className="absolute -top-[23px] -right-[25px] md:-top-6 md:-right-6 text-[25px] md:text-xl font-bold text-foreground 
                   hover:bg-muted h-[37px] w-[37px] md:h-8 md:w-8 flex items-center justify-center rounded-full"
              >
                ×
              </button>

              {/* Top Card Content Based on Type */}
              {selectedFormat === 'Vector' &&
                vectorDetails &&
                layerDetails?.layer_name !== 'WAREHOUSES' &&
                layerDetails?.layer_name !== 'FIRE EVENTS' && (
                  <div className="flex justify-between items-center w-full min-h-[80px] h-auto gap-3">
                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
                      <p className="text-[20px] sm:text-[24px] font-medium leading-snug text-black dark:text-foreground break-words">
                        {selectedBoundary === 'MANDAL'
                          ? vectorDetails.subdistrict_name
                          : vectorDetails.district_name}
                      </p>
                      <p className="text-[14px] text-muted-foreground leading-none mt-1 break-words">
                        Area :{' '}
                        <span className="font-mono">
                          {vectorDetails?.area} sq. km.
                        </span>
                      </p>
                    </div>

                    <div className="flex-shrink-0 px-0 -mr-4 self-center">
                      <MiniMap feature={featureDetailsForShapeOutline} />
                    </div>
                  </div>
                )}

              {selectedBoundary === 'Custom' &&
                areaOfShapeInCustomBoundary &&
                layerDetails?.layer_name !== 'WAREHOUSES' &&
                layerDetails?.layer_name !== 'FIRE EVENTS' && (
                  <div className="flex flex-col justify-center w-full min-h-[80px] h-auto gap-3">
                    <p className="text-[20px] sm:text-[24px] font-medium leading-snug text-black dark:text-foreground break-words">
                      Custom Shape
                    </p>
                    <p className="text-[14px] text-muted-foreground leading-none mt-1">
                      Area :{' '}
                      <span className="font-mono">
                        {areaOfShapeInCustomBoundary.toFixed(2)} sq. km.
                      </span>
                    </p>
                  </div>
                )}

              {selectedFormat === 'Raster' &&
                rasterDetails &&
                layerDetails?.layer_name !== 'WAREHOUSES' &&
                layerDetails?.layer_name !== 'FIRE EVENTS' && (
                  <div className="flex justify-between items-center w-full min-h-[80px] h-auto gap-3">
                    {/* LEFT SIDE (existing UI unchanged) */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
                      <p className="text-[20px] sm:text-[24px] font-medium text-black dark:text-foreground leading-snug break-words">
                        {rasterDetails?.region_name
                          ? rasterDetails.region_name.split(',')[0].trim()
                          : 'Unknown Location'}
                      </p>
                      <p className="text-[14px] text-muted-foreground leading-none mt-1 break-words">
                        {selectedBoundary === 'MANDAL'
                          ? 'Subdistrict'
                          : 'District'}{' '}
                        :{' '}
                        <span className="font-medium">
                          {(selectedBoundary === 'MANDAL'
                            ? rasterDetails?.subdistrict ||
                            vectorDetails?.subdistrict_name ||
                            rasterDetails?.district
                            : rasterDetails?.district ||
                            vectorDetails?.district_name) || '-'}
                        </span>
                      </p>

                      <div className="flex items-center gap-2 text-muted-foreground text-[14px] mt-1">
                        <MapPin size={16} className="text-muted-foreground flex-shrink-0" />
                        <span className="font-mono break-words">
                          {rasterDetails?.lat?.toFixed(3)},{' '}
                          {rasterDetails?.lng?.toFixed(3)}
                        </span>
                      </div>
                    </div>

                    {/* RIGHT SIDE (MiniMap added same as vector UI) */}
                    {/* <div className="px-0 -mr-4">
                      <MiniMap feature={featureDetailsForShapeOutline} />
                    </div> */}
                  </div>
                )}

              {/* FIREEV TOP CARD */}

              {selectedBoundary === 'Custom' &&
                layerDetails?.layer_name === 'FIRE EVENTS' && (
                  <div className="flex flex-col justify-center w-full gap-3">
                    <p className="text-[24px] font-medium leading-none text-black dark:text-foreground">
                      Custom Shape
                    </p>
                    <p className="text-[14px] text-muted-foreground leading-none mt-1">
                      Area :{' '}
                      <span className="font-mono">
                        {areaOfShapeInCustomBoundary != null
                          ? areaOfShapeInCustomBoundary.toFixed(2)
                          : '-'}{' '}
                        sq. km.
                      </span>
                    </p>
                  </div>
                )}

              {selectedBoundary !== 'Custom' &&
                layerDetails?.layer_name === 'FIRE EVENTS' && (
                  <div className="w-full flex flex-col gap-3 min-h-[80px] h-auto">
                    {/* REGION NAME */}
                    <p className="text-[20px] font-medium text-black dark:text-foreground leading-snug break-words">
                      {regionName}
                    </p>

                    {/* DETAILS GRID */}
                    <div
                      className={`grid ${gridColsClass} gap-x-6 gap-y-3 text-[14px] text-muted-foreground`}
                    >
                      {/* DATE */}
                      {hasDate && (
                        <div className="flex items-center gap-2">
                          <Calendar size={16} />
                          <span className="font-mono">
                            {pointerMapDataDetails.acq_date}
                          </span>
                        </div>
                      )}

                      {/* SATELLITE */}
                      {hasSatellite && (
                        <div>
                          Satellite:{' '}
                          <span className="font-medium text-foreground">
                            {pointerMapDataDetails.satellite}
                          </span>
                        </div>
                      )}

                      {/* LAT / LNG */}
                      {hasLatLng && (
                        <div className="flex items-center gap-2">
                          <MapPin size={16} />
                          {pointerMapDataDetails?.latitude != null ? (
                            <span className="font-mono break-words">
                              {pointerMapDataDetails.latitude.toFixed(3)},{' '}
                              {pointerMapDataDetails.longitude.toFixed(3)}
                            </span>
                          ) : (
                            (() => {
                              const [lng, lat] = JSON.parse(
                                pointerCountInsidePolygon?.regionProperty
                                  .centroid,
                              );

                              return (
                                <span className="font-mono break-words">
                                  {lat.toFixed(3)}, {lng.toFixed(3)}
                                </span>
                              );
                            })()
                          )}
                        </div>
                      )}

                      {/* AREA */}
                      {hasArea && (
                        <div>
                          Area:{' '}
                          <span className="font-mono">
                            {pointerCountInsidePolygon?.regionProperty.area} sq.
                            km.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {layerDetails?.layer_name === 'WAREHOUSES' &&
                pointerMapDataDetails && (
                  <div className="flex flex-col justify-center gap-3 w-full min-h-[80px] h-auto">
                    <p className="w-full text-[20px] font-medium text-black dark:text-foreground leading-snug break-words">
                      {pointerMapDataDetails['Infrastructure Name'] || 'N/A'}
                    </p>

                    {/* Last calculated date */}
                    <div className="flex items-center gap-2 text-muted-foreground text-[14px]">
                      <Calendar size={16} className="text-muted-foreground" />
                      <span className="font-mono">
                        {pointerMapDataDetails['Agency Submit Date']
                          ? new Date(
                            pointerMapDataDetails['Agency Submit Date'],
                          ).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                          : 'N/A'}
                      </span>
                    </div>

                    {/* Lat / Lng */}
                    <div className="flex items-center gap-2 text-muted-foreground text-[14px]">
                      <MapPin size={16} className="text-muted-foreground" />
                      <span className="font-mono break-words">
                        {pointerMapDataDetails['M Latitude']?.toFixed(3) ||
                          'N/A'}
                        ,{' '}
                        {pointerMapDataDetails['M Longitude']?.toFixed(3) ||
                          'N/A'}
                      </span>
                    </div>
                  </div>
                )}

              {layerDetails?.layer_name === 'COLD STORAGE' &&
                pointerMapDataDetails && (
                  <div className="flex flex-col justify-center gap-3 w-full min-h-[80px] h-auto">
                    <p className="w-full text-[20px] font-medium text-black dark:text-foreground leading-snug break-words">
                      {pointerMapDataDetails['NameofProject'] || 'N/A'}
                    </p>

                    {/* Lat / Lng */}
                    <div className="flex items-center gap-2 text-muted-foreground text-[14px]">
                      <MapPin size={16} className="text-muted-foreground" />
                      <span className="font-mono">
                        {pointerMapDataDetails['DistrictName'] || 'N/A'},{' '}
                        {pointerMapDataDetails['StateName'] || 'N/A'}
                      </span>
                    </div>
                  </div>
                )}
            </div>
          </div>

          {/* SCROLLABLE SECTION */}
          <div className="flex-1 overflow-y-auto thin-scrollbar scrollbar-thumb-muted scrollbar-track-transparent px-4 sm:px-6 pb-6 space-y-6">
            {/* LAYER TITLE + CATEGORY */}
            <div className="space-y-2 pt-2">
              <p className="text-black dark:text-foreground font-semibold text-[23px] leading-[130%]">
                {layerTitle}
              </p>
              <p className="text-gray-500 font-medium font-mono text-[18px] leading-[130%] uppercase">
                {layerCategory}
              </p>
            </div>

            {selectedBoundary !== 'Custom' &&
              layerDetails?.layer_name === 'FIRE EVENTS' &&
              pointerCountInsidePolygon && (
                <Card className="rounded-md bg-[#C47B55]/10 dark:bg-[#C47B55]/20 border-none shadow-none p-0">
                  <CardContent className="p-5 flex flex-col gap-3">
                    <Fragment>
                      <div className="flex justify-start gap-2">
                        <span className="text-foreground font-semibold text-[16px] leading-[130%]">
                          {layerDetails?.layer_name === 'FIRE EVENTS'
                            ? 'Fire Events in the Region :'
                            : 'Warehouses in the Region :'}
                        </span>

                        <span className="font-mono text-foreground/80 font-normal text-[16px] leading-[130%]">
                          {pointerCountInsidePolygon?.count ?? 0}
                        </span>
                      </div>
                    </Fragment>
                  </CardContent>
                </Card>
              )}

            {(layerDetails?.layer_name === 'FIRE EVENTS' ||
              layerDetails?.layer_name === 'WAREHOUSES') &&
              pointerMapDataDetails ? (
              // CUSTOM POINTER MAP DATA CARD
              <Card className="rounded-md bg-[#C47B55]/10 dark:bg-[#C47B55]/20 border-none shadow-none p-0">
                <CardContent className="p-5 flex flex-col gap-3">
                  {/* FIREEV */}
                  {layerDetails?.layer_name === 'FIRE EVENTS' && (
                    <Fragment>
                      <div className="flex justify-start gap-2">
                        <span className="text-foreground font-semibold text-[16px] leading-[130%]">
                          Date :
                        </span>
                        <span className="font-mono text-foreground/80 font-normal text-[16px] leading-[130%]">
                          {pointerMapDataDetails?.acq_date ?? '-'}
                        </span>
                      </div>

                      <div className="flex justify-start gap-2">
                        <span className="text-foreground font-semibold text-[16px] leading-[130%]">
                          FRP :
                        </span>
                        <span className="font-mono text-foreground/80 font-normal text-[16px] leading-[130%]">
                          {pointerMapDataDetails?.frp ?? '-'}
                        </span>
                      </div>
                    </Fragment>
                  )}

                  {/* WH */}
                  {layerDetails?.layer_name === 'WAREHOUSES' && (
                    <Fragment>
                      <div className="flex justify-start gap-1">
                        <span className="text-foreground font-semibold text-[16px] leading-[130%]">
                          District :
                        </span>
                        <span className="text-foreground/80 font-normal text-[16px] leading-[130%]">
                          {pointerMapDataDetails?.[
                            'Infrastructure District Name'
                          ] ?? '-'}
                        </span>
                      </div>

                      <div className="flex justify-start gap-1">
                        <span className="text-foreground font-semibold text-[16px] leading-[130%]">
                          Capacity :
                        </span>
                        <span className="font-mono text-foreground/80 font-normal text-[16px] leading-[130%]">
                          {pointerMapDataDetails?.[
                            'Total Storage Capacity (MT)'
                          ] ?? '-'}
                        </span>
                      </div>

                      <div className="flex justify-start gap-1">
                        <span className="text-foreground font-semibold text-[16px] leading-[130%]">
                          Status :
                        </span>
                        <span className="text-foreground/80 font-normal text-[16px] leading-[130%]">
                          {pointerMapDataDetails?.[
                            'Infrastructure Operational Status'
                          ] ?? '-'}
                        </span>
                      </div>
                    </Fragment>
                  )}
                </CardContent>
              </Card>
            ) : (
              // DEFAULT INFO CARD
              <InfoCard_v2 hasTopContent={true} />
            )}

            {/* ACCORDION */}
            <Accordion
              type="multiple"
              defaultValue={['rank', 'trend', 'source-citation']}
              className="w-full space-y-3"
            >
              {layerDetails?.layer_name === 'WAREHOUSES' ||
                layerDetails?.layer_name === 'FIRE EVENTS' ||
                layerDetails?.layer_name === 'COLD STORAGE' ||
                (selectedFormat === 'Vector' &&
                  selectedBoundary !== 'Custom' && (
                    <AccordionItem value="rank" className="border-none">
                      <AccordionTrigger className="text-lg font-semibold py-2 hover:no-underline">
                        <div className="flex items-center gap-2">
                          <span>Rank</span>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                              </TooltipTrigger>

                              <TooltipContent
                                side="right"
                                align="center"
                                className="max-w-xs"
                              >
                                <p className="text-sm">
                                  Rank indicates the relative position of this
                                  item compared to others, based on the selected
                                  evaluation criteria. A lower rank represents
                                  higher priority or significance.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="p-0">
                        <RankCard />
                      </AccordionContent>
                    </AccordionItem>
                  ))}

              {(() => {
                const isCustomLulc =
                  selectedBoundary === 'Custom' &&
                  layerDetails?.layer_name === 'LULC';

                const isCropAreaTrendBlocked =
                  (layerDetails?.layer_id &&
                    HIDDEN_TREND_LAYER_IDS.includes(
                      layerDetails.layer_id.toLowerCase().trim(),
                    )) ||
                  (layerDetails?.layer_name &&
                    HIDDEN_TREND_LAYER_IDS.includes(
                      layerDetails.layer_name.toLowerCase().trim(),
                    ));

                const isTrendBlocked =
                  layerDetails?.layer_name === 'LULC' ||
                  layerDetails?.layer_name === 'CROP INTENSITY' ||
                  layerDetails?.layer_name === 'CROPLAND' ||
                  layerDetails?.layer_id === 'cropland' ||
                  layerDetails?.layer_id === 'cropstress' ||
                  layerDetails?.layer_name === 'CROP TYPE' ||
                  layerDetails?.layer_name === 'WAREHOUSES' ||
                  layerDetails?.layer_name === 'COLD STORAGE' ||
                  (layerDetails?.layer_name === 'FIRE EVENTS' &&
                    selectedBoundary !== 'Custom') ||
                  Boolean(isCropAreaTrendBlocked);

                // ★ Case 1: Custom + LULC to show placeholder trend only
                if (isCustomLulc) {
                  return (
                    <AccordionItem value="trend" className="border-none">
                      <AccordionTrigger className="text-lg font-semibold py-2 hover:no-underline">
                        <div className="flex items-center gap-2">
                          <span>Trend</span>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                              </TooltipTrigger>

                              <TooltipContent
                                side="right"
                                align="center"
                                className="max-w-xs"
                              >
                                <p className="text-sm">
                                  Trend shows how this metric is changing over
                                  time. It highlights whether values are
                                  increasing, decreasing, or remaining stable
                                  based on the selected time range.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </AccordionTrigger>

                      <AccordionContent className="p-0">
                        <LayerPercentageTrend />
                      </AccordionContent>
                    </AccordionItem>
                  );
                }

                // ★ Case 2: Trend blocked normally (LULC, crop layers, WH, crop area layers)
                if (isTrendBlocked) return null;

                if (
                  layerDetails?.layer_name === 'crop_land' ||
                  layerDetails?.layer_id === 'cropland' ||
                  isCropAreaTrendBlocked
                )
                  return null;

                if (
                  selectedBoundary !== 'Custom' &&
                  layerDetails?.layer_name === 'crop_stress'
                )
                  return;

                // ★ Case 3: All normal behavior for other layers
                return (
                  <AccordionItem value="trend" className="border-none">
                    <AccordionTrigger className="text-lg font-semibold py-2 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <span>Trend</span>

                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                            </TooltipTrigger>

                            <TooltipContent
                              side="right"
                              align="center"
                              className="max-w-xs"
                            >
                              <p className="text-sm">
                                Trend shows how this metric is changing over
                                time. It highlights whether values are
                                increasing, decreasing, or remaining stable
                                based on the selected time range.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent className="p-0">
                      {selectedBoundary === 'Custom' ? (
                        (() => {
                          const isPercentageLayer =
                            layerDetails?.layer_name &&
                            percentageLayersOnlyForTrend.includes(
                              layerDetails.layer_name.toLowerCase(),
                            );

                          return isPercentageLayer ? (
                            <LayerPercentageTrend />
                          ) : (
                            <CustomShapeTrend />
                          );
                        })()
                      ) : selectedFormat === 'Raster' ? (
                        <RasterTrend />
                      ) : (
                        <VectorTrend />
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })()}

              <AccordionItem value="source-citation" className="border-none">
                <AccordionTrigger className="text-lg font-semibold py-2 hover:no-underline">
                  <div className="flex items-center gap-2">
                    <span>Source & Citation</span>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-muted-foreground cursor-pointer" />
                        </TooltipTrigger>

                        <TooltipContent
                          side="right"
                          align="center"
                          className="max-w-xs"
                        >
                          <p className="text-sm">
                            Source refers to the origin of the data used for
                            this analysis, while Citation provides the official
                            reference or attribution. Together, they ensure
                            transparency and allow users to verify or trace the
                            original data source.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </AccordionTrigger>

                <AccordionContent className="p-0 space-y-2">
                  {/* Source */}
                  <p className="text-[15px] leading-snug text-muted-foreground">
                    {layerDetails?.source?.trim() || 'No source available'}
                  </p>

                  {/* Citation */}
                  {layerDetails?.citation?.trim() &&
                    (() => {
                      const citation = layerDetails.citation.trim();
                      const isUrl =
                        citation.startsWith('http://') ||
                        citation.startsWith('https://');

                      return isUrl ? (
                        <a
                          href={citation}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[15px] leading-snug text-blue-600 underline break-all"
                        >
                          {citation}
                        </a>
                      ) : (
                        <p className="text-[15px] leading-snug text-muted-foreground break-all">
                          {citation}
                        </p>
                      );
                    })()}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
