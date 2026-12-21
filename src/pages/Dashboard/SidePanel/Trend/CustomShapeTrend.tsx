/* eslint-disable react-hooks/exhaustive-deps */
import React, { Component, useRef, useState, useEffect, lazy, Suspense } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { selectLayerDetails, selectLatestAvailableDate } from '@/redux/slices/rasterSlice';
import { Loader2 } from 'lucide-react';
import { getCropFireLatestTrend, getTrendForVector } from '@/api/ApiService';
import { selectCustomShapeGeojson } from '@/redux/slices/unsavedSlices';
import { formatLabel } from '@/utils/formatters';
import { Tag } from '@/components/ui';
import { selectBoundaryFormat } from '@/redux/slices/drawerSlice';
import { decryptJose } from '@/utils/decrypt';
import { getLayerIdForDPPDTrend } from '@/utils/layerFormatters';
import { selectSelectedRegion } from '@/redux/slices/statesSlice';

const TimeSeriesApexChart = lazy(() => import('@/components/CustomCharts/TimeSeriesApexChart'));

const CustomShapeTrend = () => {
  const selectedLayer = useSelector(selectLayerDetails);
  const latestAvailableDate = useSelector(selectLatestAvailableDate);

  const selectedCustomShapeGeojson = useSelector(selectCustomShapeGeojson);
  const selectedBoundary = useSelector(selectBoundaryFormat);
  const selectedRegion = useSelector(selectSelectedRegion);

  const regionSelected = useSelector(selectSelectedRegion);

  const [selectedRange, setSelectedRange] = useState<number>(1); // default 1 year
  const [trendData, setTrendData] = useState<[number, number][]>([]); 
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleTimeRangeClick = useRef<any>(null);
  handleTimeRangeClick.current = async (years: number) => {
    const geometry =
      selectedCustomShapeGeojson?.features?.[0]?.geometry ||
      (selectedCustomShapeGeojson?.type === 'Feature'
        ? selectedCustomShapeGeojson.geometry
        : selectedCustomShapeGeojson?.coordinates
          ? selectedCustomShapeGeojson
          : null);

    const layerId = getLayerIdForDPPDTrend(selectedLayer) || selectedLayer?.layer_id || selectedLayer?.id;

    // All payload fields must be present before calling
    if (!geometry || !layerId) return;

    setSelectedRange(years);
    setIsLoading(true);

    const endDate = dayjs();
    const startDate = endDate.subtract(years, 'year');

    const payload = {
      startdate: startDate.format('YYYY-MM-DD'),
      enddate: endDate.format('YYYY-MM-DD'),
      geojson: geometry,
      layer_id: layerId,
      state_name: selectedRegion,
    };

    try {
      const res = await getTrendForVector(payload);

      if (res?.status === 200 && res.data !== '') {
        const decrypted = await decryptJose(res.data);

        setTrendData(decrypted?.trend || []);
      } else {
        setTrendData([]); // no data
      }
    } catch (e) {
      // console.log('Error fetching trend:', e);
      setTrendData([]); // API failed
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFireEventsTrend = useRef<any>(null);
  fetchFireEventsTrend.current = async () => {
    const geometry =
      selectedCustomShapeGeojson?.features?.[0]?.geometry ||
      (selectedCustomShapeGeojson?.type === 'Feature'
        ? selectedCustomShapeGeojson.geometry
        : selectedCustomShapeGeojson?.coordinates
          ? selectedCustomShapeGeojson
          : null);

    const layerId = selectedLayer?.layer_id || selectedLayer?.id;
    const rawEndDate = latestAvailableDate || selectedLayer?.last_updated || dayjs().format('YYYY-MM-DD');

    // All payload fields must be present before calling
    if (!layerId || !geometry || !regionSelected) return;

    setIsLoading(true);

    let formattedDate = rawEndDate;
    if (formattedDate && typeof formattedDate === 'string') {
      const clean = formattedDate.trim();
      const parts = clean.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[2].length === 4) {
          // DD-MM-YYYY -> YYYY-MM-DD
          formattedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        } else if (parts[0].length === 4) {
          // YYYY-MM-DD -> YYYY-MM-DD
          formattedDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
        }
      }
    }

    const payload = {
      layer_id: layerId,
      geojson: geometry,
      enddate: formattedDate,
      startdate: '2021-01-01',
      state_name: regionSelected,
    };

    try {
      const res = await getCropFireLatestTrend(payload);

      if (
        res?.status === 200 &&
        res.data?.code === 200 &&
        res.data?.trend?.length > 0
      ) {
        setTrendData(res.data.trend || []);
      } else {
        setTrendData([]);
      }
    } catch (e) {
      // console.log('e', e);
      setTrendData([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Run payload automatically on mount and when dependencies change
  useEffect(() => {
    const isFireEvents =
      selectedLayer?.layer_name?.trim().toUpperCase() === 'FIRE EVENTS';

    if (isFireEvents) {
      fetchFireEventsTrend.current?.();
      return;
    }

    handleTimeRangeClick.current?.(1);
  }, [
    selectedCustomShapeGeojson,
    selectedLayer?.layer_id,
    selectedLayer?.layer_name,
    selectedBoundary,
    latestAvailableDate,
    regionSelected,
  ]);

  const isFireEvents =
    selectedLayer?.layer_name?.trim().toUpperCase() === 'FIRE EVENTS';

  return (
    <Card className="p-0 bg-[#C47B55]/10 dark:bg-[#C47B552E]/20 rounded-md border-none">
      <CardContent className="p-4 flex flex-col gap-4">
        {/* Time range buttons */}
        {!isFireEvents && (
          <div className="flex flex-wrap gap-x-2 gap-y-1 justify-between items-center mb-3">
            {[1, 3, 5, 10].map((y) => (
              <button
                key={y}
                onClick={() => handleTimeRangeClick.current(y)}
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
        )}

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

class CustomShapeTrendErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('CustomShapeTrend Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="p-0 bg-[#C47B55]/10 dark:bg-[#C47B552E]/20 rounded-md border-none">
          <CardContent className="p-4 flex justify-center items-center">
            <span className="text-[#C47B55] font-medium">No Data Found</span>
          </CardContent>
        </Card>
      );
    }
    return this.props.children;
  }
}

const CustomShapeTrendSafe = () => {
  return (
    <CustomShapeTrendErrorBoundary>
      <CustomShapeTrend />
    </CustomShapeTrendErrorBoundary>
  );
};

export default CustomShapeTrendSafe;
