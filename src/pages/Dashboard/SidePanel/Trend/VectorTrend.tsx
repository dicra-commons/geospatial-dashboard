/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { selectVectorDetailsGeojson } from '@/redux/slices/vectorSlice';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { getTrendForVector } from '@/api/ApiService';
import { Loader2 } from 'lucide-react';
import { formatLabel } from '@/utils/formatters';
import { selectSelectedRegion } from '@/redux/slices/statesSlice';
import { getLayerIdForDPPDTrend } from '@/utils/layerFormatters';
import { Tag } from '@/components/ui';
import { decryptJose } from '@/utils/decrypt';

const TimeSeriesApexChart = lazy(() => import('@/components/CustomCharts/TimeSeriesApexChart'));

const VectorTrend = () => {
  const selectedVectorGeojson = useSelector(selectVectorDetailsGeojson);
  const selectedLayer = useSelector(selectLayerDetails);

  const [selectedRange, setSelectedRange] = useState<number>(1); // default 1 year
  const [trendData, setTrendData] = useState<[number, number][]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const selectedRegion = useSelector(selectSelectedRegion);

  const handleTimeRangeClick = useCallback(
    async (years: number) => {
      // All payload fields must be present before calling
      if (
        !selectedVectorGeojson?.features?.length ||
        !selectedLayer?.layer_id ||
        !selectedRegion
      ) return;

      setSelectedRange(years);
      setIsLoading(true);

      const endDate = dayjs();
      const startDate = endDate.subtract(years, 'year');

      const payload = {
        startdate: startDate.format('YYYY-MM-DD'),
        enddate: endDate.format('YYYY-MM-DD'),
        geojson: selectedVectorGeojson.features[0].geometry,
        layer_id: getLayerIdForDPPDTrend(selectedLayer),
        state_name: selectedRegion,
      };

      try {
        const res = await getTrendForVector(payload);

        if (res?.status === 200 && res.data !== '') {
          const decrypted = await decryptJose(res.data);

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
    [
      selectedVectorGeojson?.features,
      selectedLayer?.id,
      selectedRegion,
    ],
  );

  useEffect(() => {
    if (
      selectedVectorGeojson?.features &&
      selectedVectorGeojson.features.length > 0 &&
      selectedLayer?.id
    ) {
      handleTimeRangeClick(1);
    }
  }, [
    selectedVectorGeojson?.features,
    selectedLayer?.id,
    handleTimeRangeClick,
  ]);

  return (
    <Card className="p-0 bg-[#C47B55]/10 dark:bg-[#C47B55]/20 rounded-md border-none">
      <CardContent className="p-4 flex flex-col gap-4">
        {/* Time range buttons */}
        <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 mb-3">
          {[1, 3, 5, 10].map((y) => (
            <button
              key={y}
              onClick={() => handleTimeRangeClick(y)}
              className="focus:outline-none flex-shrink-0"
            >
              <Tag
                selected={selectedRange === y}
                className={`
                   text-[11px] sm:text-sm
                   ${
                     selectedRange === y
                       ? 'text-foreground'
                       : 'text-muted-foreground'
                   }       
                `}
              >
                <span className="font-mono">{y}</span>
                &nbsp;year{y > 1 ? 's' : ''}
              </Tag>
            </button>
          ))}
        </div>

        {/* Loader, chart, or No Data */}
        <div className="w-full h-auto flex justify-center items-center">
          {isLoading ? (
            <Loader2 className="animate-spin w-8 h-8 text-[#C47B55]" />
          ) : (Array.isArray(trendData) && trendData.length > 0) ? (
            <Suspense fallback={
              <div className="flex items-center justify-center min-h-[150px]">
                <span className="text-[11px] text-primary/30 animate-pulse">Loading Chart…</span>
              </div>
            }>
              <TimeSeriesApexChart
                yAxisName={formatLabel(selectedLayer?.layer_name)}
                data={trendData}
                height={150}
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

export default VectorTrend;
