/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { LineChart, Line, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import dayjs from 'dayjs';
import { useTheme } from '@/hooks/use-theme';

interface TimeSeriesChartProps {
  yAxisName: string;
  data: [number, number][]; // [[timestamp, value]]
  height?: number;
}

const CustomTooltip = ({ active, payload, label, yAxisName }: any) => {
  if (!active || !payload?.length) return null;

  const isSixDecimals =
    yAxisName &&
    ['NO2', 'HCHO', 'SO2'].some(
      (layer) => yAxisName.trim().toUpperCase() === layer.toUpperCase()
    );
  const decimalFixed = isSixDecimals ? 6 : 2;

  return (
    <div
      className="
        rounded-md border shadow-md p-3
        bg-background
        border-border
      "
    >
      {/* Date */}
      <div className="text-xs font-mono text-muted-foreground">
        {dayjs(label).format('DD-MM-YYYY')}
      </div>

      {/* Value */}
      <div className="mt-1 text-sm font-mono text-foreground">
        {payload[0].value.toFixed(decimalFixed)}
      </div>
    </div>
  );
};

const TimeSeriesChart: React.FC<TimeSeriesChartProps> = ({
  yAxisName,
  data,
  height = 250,
}) => {
  // Transform [[timestamp, value]] -> [{ ts, value }]
  const transformedData = data.map(([ts, value]) => ({ ts, value }));

  const { theme } = useTheme();

  const isDark = theme === 'dark';

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={transformedData}>
        <XAxis
          dataKey="ts"
          type="number"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(ts) => dayjs(ts).format('DD-MM-YYYY')}
          tick={{
            fontSize: 12,
            fontFamily: 'JetBrains Mono, monospace',
            fill: isDark ? '#A1A1AA' : '#525252', // muted-foreground
          }}
          axisLine={{
            stroke: isDark ? '#3F3F46' : '#E5E7EB', // border
          }}
          tickLine={{
            stroke: isDark ? '#3F3F46' : '#E5E7EB',
          }}
        />

        <Tooltip
          content={<CustomTooltip yAxisName={yAxisName} />}
          cursor={{
            stroke: isDark ? '#525252' : '#D4D4D8',
            strokeDasharray: '3 3',
          }}
        />

        <Line
          type="monotone"
          dataKey="value"
          stroke="#C47B55" // brand color stays same
          strokeWidth={2}
          dot={false}
          activeDot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default TimeSeriesChart;
