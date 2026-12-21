/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, lazy, Suspense } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useSelector } from 'react-redux';
import { selectZStatForCustomShape } from '@/redux/slices/drawerSlice';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { formatLabel } from '@/utils/formatters';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
const TimeSeriesApexChart = lazy(() => import('@/components/CustomCharts/TimeSeriesApexChart'));

const LayerPercentageTrend = () => {
  const zStatDetailsForCustomShape = useSelector(selectZStatForCustomShape);
  const selectedLayer = useSelector(selectLayerDetails);

  const [classList, setClassList] = useState<any[]>([]);
  const [trendMap, setTrendMap] = useState<Record<string, any[]>>({});
  const [selectedClass, setSelectedClass] = useState<string | null>(null);

  useEffect(() => {
    if (!zStatDetailsForCustomShape) return;

    const { classes, trend } = zStatDetailsForCustomShape;

    if (!classes || !trend) return;

    // Convert { "1": "Single Crop", ... } to [{key:"1",label:"Single Crop"}]
    const formattedClasses = Object.entries(classes).map(([key, label]) => ({
      key,
      label,
    }));

    setClassList(formattedClasses);
    setTrendMap(trend);

    // default selected class to first one
    if (formattedClasses.length > 0) {
      setSelectedClass(formattedClasses[0].key);
    }
  }, [zStatDetailsForCustomShape]);

  // chart data = trend[classKey]
  const topChartData = selectedClass ? trendMap[selectedClass] || [] : [];

  const lulcChartData =
    selectedClass && trendMap[selectedClass]
      ? trendMap[selectedClass].map(([year, value]) => [
          new Date(`${year}-01-01`).getTime(),
          value,
        ])
      : [];

  const chartData =
    selectedLayer?.layer_name === 'LULC' ? lulcChartData : topChartData;

  return (
    <Card className="p-0 bg-[#C47B55]/10 dark:bg-[#C47B552E]/20 rounded-md border-none">
      <CardContent className="p-4 space-y-4">
        {classList.length === 0 ? (
          <div className="w-full h-auto flex justify-center items-center py-4">
            <span className="text-[#C47B55] font-medium">No Data Found</span>
          </div>
        ) : (
          <>
            {/* CLASS DROPDOWN */}
            <div className="flex flex-col gap-2">
              <Select value={selectedClass || ''} onValueChange={setSelectedClass}>
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>

                <SelectContent>
                  {classList.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* TREND CHART */}
            <div className="mt-4">
              {selectedClass && (
                <Suspense fallback={
                  <div className="flex items-center justify-center min-h-[150px]">
                    <span className="text-[11px] text-primary/30 animate-pulse">Loading Chart…</span>
                  </div>
                }>
                  <TimeSeriesApexChart
                    yAxisName={formatLabel(
                      classList.find((c) => c.key === selectedClass)?.label
                    )}
                    data={chartData}
                    height={150}
                  />
                </Suspense>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default LayerPercentageTrend;
