/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState, lazy, Suspense } from 'react';
import type { ClickPayload } from './Analysis';

import dayjs from 'dayjs';
import { Loader2 } from 'lucide-react';
import { getTrendForRaster } from '@/api/ApiService';
import { decryptJose } from '@/utils/decrypt';
import { formatLabel } from '@/utils/formatters';
import { getLayerIdForDPPDTrend } from '@/utils/layerFormatters';
const TimeSeriesApexChart = lazy(
  () => import('@/components/CustomCharts/TimeSeriesApexChart'),
);
import { selectSelectedRegion } from '@/redux/slices/statesSlice';
import { useSelector } from 'react-redux';

type LayerDetailsPanelProps = {
  layer: any;
  align?: 'left' | 'right';
  clickData?: ClickPayload | null;
};

export const LayerDetailsPanel: React.FC<LayerDetailsPanelProps> = ({
  layer,
  align = 'left',
  clickData,
}) => {
  const isRight = align === 'right';
  const selectedRegion = useSelector(selectSelectedRegion);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isAboutCardHovered, setIsAboutCardHovered] = useState(false);

  const [selectedRange, setSelectedRange] = useState<number>(1);
  const [trendData, setTrendData] = useState<[number, number][]>([]);
  const [isLoadingTrend, setIsLoadingTrend] = useState(false);

  /* Trend fetch */
  const handleTrendFetch = async (years: number) => {
    if (!clickData || !layer?.layer_id) return;

    setSelectedRange(years);
    setIsLoadingTrend(true);

    const endDate = dayjs();
    const startDate = endDate.subtract(years, 'year');

    const payload = {
      startdate: startDate.format('YYYY-MM-DD'),
      enddate: endDate.format('YYYY-MM-DD'),
      layer_id: getLayerIdForDPPDTrend(layer),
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
    if (clickData && layer?.layer_id) handleTrendFetch(1);
  }, [clickData?.lat, clickData?.lng, layer?.layer_id]);

  if (!layer) return null;

  /* Range button labels */
  const rangeOptions = [
    { value: 1, label: '1Y' },
    { value: 3, label: '3Y' },
    { value: 5, label: '5Y' },
    { value: 10, label: '10Y' },
  ];

  return (
    <div
      ref={scrollRef}
      className={`
        shrink-0
        flex flex-col gap-3
        ${isRight ? 'items-end' : 'items-start'}
      `}
    >
      {/* LAYER IDENTITY CARD
 */}
      <div
        onMouseEnter={() => setIsAboutCardHovered(true)}
        onMouseLeave={() => setIsAboutCardHovered(false)}
        className={`
          w-80
          rounded-2xl
          backdrop-blur-2xl
          bg-[#C47B55]/10 border border-white/30 
          dark:bg-[#C47B55]/20 dark:border-zinc-800 
          ${expanded ? 'max-h-[250px] flex flex-col' : 'h-[200px] flex flex-col overflow-hidden'}
        `}
      >
        {/* Card header, layer name + category pill */}
        <div
          className={`
            px-4 pt-4 pb-3
            border-b border-[#C47B55]/30 dark:border-[#C47B55]/30
            shrink-0
            ${isRight ? 'text-right' : 'text-left'}
          `}
        >
          <h2 className="text-sm font-semibold text-primary/90 leading-snug tracking-tight">
            {layer.display_name}
            {layer.category_id === 9 ? ' DPPD' : ''}
          </h2>
          {layer.category_name && (
            <span className="inline-flex mt-1.5 items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.08] border border-white/[0.12] text-primary/50 tracking-wide uppercase">
              {layer.category_name}
            </span>
          )}
        </div>

        {/* Description section */}
        <div
          className={`
            px-4 pb-2
            flex-1 flex flex-col min-h-0
            ${isRight ? 'text-right' : 'text-left'}
          `}
        >
          <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/35 mb-2 shrink-0">
            About
          </p>

          <div className="flex flex-col flex-1 min-h-0 justify-between">
            <p
              className={`
                text-[13px] text-primary/70 leading-relaxed
                transition-all duration-300
                ${!expanded ? 'line-clamp-4' : 'flex-1 overflow-y-auto'}
                ${expanded && isAboutCardHovered ? 'thin-scrollbar' : 'no-scrollbar'}
              `}
            >
              {layer.long_description}
            </p>

            {layer.long_description &&
              layer.long_description.split(' ').length > 40 && (
                <button
                  onClick={() => setExpanded((prev) => !prev)}
                  className={`
                    mt-2 text-[11px] font-medium shrink-0
                    text-[#C47B55] hover:text-[#d18b6a]
                    transition-colors duration-150
                    ${isRight ? 'self-end' : 'self-start'}
                    focus:outline-none focus-visible:underline
                  `}
                >
                  {expanded ? 'Show less' : 'Read more'}
                </button>
              )}
          </div>
        </div>
      </div>

      {/* TREND ANALYSIS CARD  (visible only when a location is clicked)
 */}
      {clickData && (
        <div
          className="
            w-80
            rounded-2xl
            overflow-hidden
            backdrop-blur-2xl
            bg-[#C47B55]/10 border border-white/30 
            dark:bg-[#C47B55]/20 dark:border-zinc-800 
          "
        >
          {/* Card header */}
          <div
            className="
              flex items-center justify-between
              px-4 pt-4 pb-3
              border-b border-[#C47B55]/30 dark:border-[#C47B55]/30
            "
          >
            <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/35">
              Trend Analysis
            </p>

            {/* Range pills */}
            <div className="flex items-center gap-1">
              {rangeOptions.map(({ value, label }) => {
                const isActive = selectedRange === value;
                return (
                  <button
                    key={value}
                    onClick={() => handleTrendFetch(value)}
                    className={`
                      h-6 px-2.5 rounded-lg text-[10px] font-semibold
                      transition-all duration-150
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B55]/50
                      ${
                        isActive
                          ? 'bg-[#C47B55]/10/20 border border-[#C47B55]/50 text-[#C47B55]'
                          : 'bg-white/5 border border-white/10 text-primary/45 hover:border-[#C47B55]/40 hover:text-[#C47B55]/80'
                      }
                    `}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart area */}
          <div className="px-2 py-3 min-h-[120px] flex items-center justify-center ">
            {isLoadingTrend ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="animate-spin w-5 h-5 text-[#C47B55]/70" />
                <span className="text-[11px] text-primary/30">
                  Fetching data…
                </span>
              </div>
            ) : (Array.isArray(trendData) && trendData.length > 0) ? (
              <Suspense
                fallback={
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="animate-spin w-5 h-5 text-[#C47B55]/70" />
                    <span className="text-[11px] text-primary/30">
                      Loading Chart…
                    </span>
                  </div>
                }
              >
                <TimeSeriesApexChart
                  yAxisName={formatLabel(layer?.layer_name)}
                  data={trendData}
                  height={140}
                />
              </Suspense>
            ) : (
              <div className="flex flex-col items-center gap-1.5 py-4">
                <span className="text-primary/20 text-xl">-</span>
                <span className="text-[11px] text-primary/30">
                  No trend data available
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
