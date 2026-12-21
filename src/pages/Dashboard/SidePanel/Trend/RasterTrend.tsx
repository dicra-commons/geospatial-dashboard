/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import {
  selectLayerDetails,
  selectRasterDetailsOnClick,
} from '@/redux/slices/rasterSlice';
import { Loader2 } from 'lucide-react';
import { getTrendForRaster } from '@/api/ApiService';
import { formatLabel } from '@/utils/formatters';
import { getLayerIdForDPPDTrend } from '@/utils/layerFormatters';
import { selectSelectedRegion } from '@/redux/slices/statesSlice';
import { Tag } from '@/components/ui';
import { decryptJose } from '@/utils/decrypt';
import { formatScientific } from '@/utils/scientificFormatter';

const TimeSeriesApexChart = lazy(
  () => import('@/components/CustomCharts/TimeSeriesApexChart'),
);

const RasterTrend = () => {
  const selectedLayer = useSelector(selectLayerDetails);

  const selectedRasterDetails = useSelector(selectRasterDetailsOnClick);

  const selectedRegion = useSelector(selectSelectedRegion);

  const [selectedRange, setSelectedRange] = useState<number>(1); // default 1 year
  const [trendData, setTrendData] = useState<[number, number][]>([]); 
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const rawLayerId =
    getLayerIdForDPPDTrend(selectedLayer) || selectedLayer?.layer_id || '';
  const cleanLayerId = rawLayerId.toLowerCase().trim();
  const isExponentialLayer = ['no2', 'co', 'so2'].includes(cleanLayerId);

  const handleTimeRangeClick = useCallback(
    async (years: number) => {
      setSelectedRange(years);
      setIsLoading(true);

      const endDate = dayjs();
      const startDate = endDate.subtract(years, 'year');

      const payload = {
        startdate: startDate.format('YYYY-MM-DD'),
        enddate: endDate.format('YYYY-MM-DD'),

        layer_id: getLayerIdForDPPDTrend(selectedLayer),

        latitude: selectedRasterDetails?.lat,
        longitude: selectedRasterDetails?.lng,
        state_name: selectedRegion,
      };

      // console.log('payload', payload);

      try {
        const res = await getTrendForRaster(payload);

        if (res?.status === 200 && res.data !== '') {
          const decrypted = await decryptJose(res.data);
          console.log('decrypted', decrypted);

          setTrendData(decrypted?.trend || []);
        } else {
          setTrendData([]);
        }
      } catch (e) {
        // console.log('Error fetching trend:', e);
        setTrendData([]);
      } finally {
        setIsLoading(false);
      }
    },
    [selectedRasterDetails?.lat, selectedRasterDetails?.lng, selectedLayer?.id],
  );

  // Run 1-year payload automatically on mount
  useEffect(() => {
    if (
      selectedRasterDetails?.lat &&
      selectedRasterDetails?.lng &&
      selectedLayer?.id
    ) {
      handleTimeRangeClick(1);
    }
  }, [
    selectedRasterDetails?.lat,
    selectedRasterDetails?.lng,
    selectedLayer?.id,
    handleTimeRangeClick,
  ]);

  return (
    <Card className="p-0 bg-[#C47B55]/10 dark:bg-[#C47B55]/20 rounded-md border-none">
      <CardContent className="p-4 flex flex-col gap-4">
        {/* Time range buttons */}
        <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 mb-3">
          {[1, 3, 5, 10].map((y) => {
            const isActive = selectedRange === y;

            return (
              <button
                key={y}
                onClick={() => handleTimeRangeClick(y)}
                className="focus:outline-none flex-shrink-0"
              >
                <Tag
                  selected={isActive}
                  className={`
            transition-colors text-[11px] sm:text-sm
            ${isActive ? 'text-foreground' : 'text-muted-foreground'}
          `}
                >
                  <span className="font-mono">{y}</span>
                  &nbsp;year{y > 1 ? 's' : ''}
                </Tag>
              </button>
            );
          })}
        </div>

        {/* Loader, chart, or No Data */}
        <div className="w-full h-auto flex justify-center items-center">
          {isLoading ? (
            <Loader2 className="animate-spin w-8 h-8 text-[#C47B55]" />
          ) : Array.isArray(trendData) && trendData.length > 0 ? (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[150px]">
                  <span className="text-[11px] text-primary/30 animate-pulse">
                    Loading Chart…
                  </span>
                </div>
              }
            >
              <TimeSeriesApexChart
                yAxisName={formatLabel(selectedLayer?.layer_name)}
                data={trendData}
                height={150}
                valueFormatter={
                  isExponentialLayer ? (val) => formatScientific(val) : undefined
                }
              />
            </Suspense>
          ) : (
            <span className="text-[#C47B55] font-medium">No Data Found</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RasterTrend;
