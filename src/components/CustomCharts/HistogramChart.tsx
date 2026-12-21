/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { useSelector } from 'react-redux';
import { selectVectorDetailsOnClick } from '@/redux/slices/vectorSlice';
import { useTheme } from '@/hooks/use-theme';

export type HistogramBin = {
  range: string;
  count: number;
  name: string;
  value: number;
  start: number | null;
  end: number | null;
};

export type HistogramProps = {
  data: HistogramBin[];
  showXAxis?: boolean;
  showYAxis?: boolean;
  onBarClick?: (bin: HistogramBin, index: number) => void;
  className?: string;
};

/* Helpers */

const format = (num: number) =>
  typeof num === 'number' ? parseFloat(num.toFixed(2)) : 0;

/* Color Palette */

const colorPalette = [
  '#C9CCD6', // shiny dark silver
  '#F3E3E3',
  '#E2C0C0',
  '#D6A5A5',
  '#CA8C8C',
  '#B35858',
  '#A73E3E',
  '#9A2222',
  '#8D0303',
];

export default function HistogramChart({
  data,
  showXAxis = true,
  showYAxis = false,
  onBarClick,
  className = '',
}: HistogramProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const textColor = isDark ? '#ffffff' : '#000000';

  const safeData = Array.isArray(data) ? data : [];

  const vectorDetails = useSelector(selectVectorDetailsOnClick);

  const minValue =
    safeData.length > 0
      ? format(Number(safeData[0].start))
      : format(vectorDetails?.min);
  const maxValue =
    safeData.length > 0
      ? format(Number(safeData[safeData.length - 1].end))
      : format(vectorDetails?.max);
  const meanValue = format(vectorDetails?.mean);

  /* Value range for color scaling */

  const valueExtent = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;

    safeData.forEach((d) => {
      const v = Number(d.value ?? d.count ?? 0);
      if (!Number.isNaN(v)) {
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    });

    if (min === max) max = min + 1;

    return { min, max };
  }, [safeData]);

  const getColorForValue = (value: number) => {
    const { min, max } = valueExtent;
    const normalized = (value - min) / (max - min);
    const index = Math.min(
      colorPalette.length - 1,
      Math.max(0, Math.floor(normalized * colorPalette.length)),
    );

    return colorPalette[index];
  };

  /* Mean bin */

  const meanIndex = useMemo(() => {
    if (!safeData.length) return -1;

    let idx = 0;
    let diff = Infinity;

    safeData.forEach((d, i) => {
      const center = (Number(d.start) + Number(d.end)) / 2;
      const delta = Math.abs(center - meanValue);
      if (delta < diff) {
        diff = delta;
        idx = i;
      }
    });

    return idx;
  }, [safeData, meanValue]);

  /* Tooltip */

  const TooltipContent = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const p = payload[0].payload as HistogramBin;

    const formattedName =
      p.start !== null && p.end !== null
        ? `${format(Number(p.start))} to ${format(Number(p.end))}`
        : p.name;

    return (
      <div className="rounded-md border bg-background p-2 text-sm shadow-md font-mono">
        <div className="font-semibold">{formattedName}</div>
        <div className="mt-1 text-muted-foreground">
          Count: <span className="font-mono">{p.value ?? p.count}</span>
        </div>
      </div>
    );
  };

  /* Rounded Bar */

  const RoundedBar = (props: any) => {
    const { x, y, width, height, fill } = props;
    const radius = Math.min(6, width / 2);

    return (
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={radius}
        ry={radius}
        fill={fill}
      />
    );
  };

  /* Render */

  return (
    <div className={`w-full ${className}`}>
      <ResponsiveContainer width="100%" height={130}>
        <BarChart
          data={safeData}
          margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
        >
          {showYAxis ? (
            <YAxis axisLine={false} tickLine={false} tick={false} />
          ) : (
            <YAxis hide />
          )}

          {showXAxis && (
            <XAxis
              dataKey="end"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={(props: any) => {
                const { x, y, index } = props;
                const isFirst = index === 0;
                const isLast = index === safeData.length - 1;

                if (isFirst || isLast) {
                  return (
                    <text
                      x={isLast ? Number(x) - 2 : Number(x)}
                      y={Number(y) + 12}
                      textAnchor={isFirst ? 'start' : 'end'}
                      fontSize={10}
                      fill={textColor}
                      className="font-mono p-0"
                    >
                      {isFirst ? minValue : maxValue}
                    </text>
                  );
                }

                return null;
              }}
            />
          )}

          <Tooltip content={<TooltipContent />} />

          <Bar
            dataKey="value"
            isAnimationActive={false}
            minPointSize={2}
            shape={<RoundedBar />}
            onClick={(_: any, i: number) => {
              if (onBarClick && typeof i === 'number') {
                onBarClick(safeData[i], i);
              }
            }}
          >
            {safeData.map((d, index) => {
              const v = Number(d.value ?? d.count ?? 0);

              return (
                <Cell
                  key={`cell-${index}`}
                  fill={index === meanIndex ? '#9A2222' : getColorForValue(v)}
                  stroke="transparent"
                  style={{ cursor: onBarClick ? 'pointer' : 'default' }}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
