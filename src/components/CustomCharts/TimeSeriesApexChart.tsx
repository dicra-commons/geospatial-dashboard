/* eslint-disable react-hooks/exhaustive-deps */
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactApexChart from 'react-apexcharts';
import dayjs from 'dayjs';
import { useTheme } from '@/hooks/use-theme';
import ReactDOMServer from 'react-dom/server';

interface TimeSeriesApexChartProps {
  yAxisName: string;
  data: [number, number][];
  height?: number;
  showXAxis?: boolean;
  showYAxis?: boolean;
  type?: 'line' | 'area';
  valueFormatter?: (val: number) => string;
}

interface ChartTooltipProps {
  ts: number | string;
  value: number;
  yAxisName?: string;
}

const ChartTooltip: React.FC<ChartTooltipProps> = ({
  ts,
  value,
  yAxisName,
}) => {
  const isSixDecimals =
    yAxisName &&
    ['NO2', 'HCHO', 'SO2'].some(
      (layer) => yAxisName.trim().toUpperCase() === layer.toUpperCase(),
    );
  const decimalFixed = isSixDecimals ? 6 : 2;

  return (
    <div
      className="
        rounded-md p-2
        bg-white/35 dark:bg-[#7A7A7A]/80
        border-none
        shadow-[0_10px_30px_rgba(0,0,0,0.18)]
        dark:shadow-[0_8px_25px_rgba(0,0,0,0.35)]
        backdrop-blur-2xl
        flex flex-col
        text-sm
      "
    >
      <div className="text-xs font-mono tracking-wide text-muted-foreground">
        {dayjs(ts).format('DD MMM YYYY')}
      </div>

      <div className="mt-1 font-mono font-medium text-foreground">
        {Number(value).toFixed(decimalFixed)}
      </div>
    </div>
  );
};

// Pure helper
function buildOverwriteCategories(
  timestamps: number[],
  startIdx: number,
  endIdx: number,
  spanYears: number,
  MAX_VISIBLE = 4,
): string[] {
  const fmt = (ts: number) => {
    if (spanYears >= 3) return dayjs(ts).format('YYYY');
    if (spanYears >= 1) return dayjs(ts).format('MMM YY');
    return dayjs(ts).format('DD MMM');
  };

  const visibleSet = new Set<number>([startIdx, endIdx]);
  const span = endIdx - startIdx;

  if (span > 1) {
    const targetInteriorCount = Math.max(0, MAX_VISIBLE - 2);
    let step = 2;
    if (targetInteriorCount > 0) {
      step = Math.max(2, Math.floor(span / (targetInteriorCount + 1)));
    }

    for (let i = startIdx + step; i < endIdx - 1; i += step) {
      visibleSet.add(i);
    }
  }

  return timestamps.map((ts, i) => (visibleSet.has(i) ? fmt(ts) : ''));
}

// Y-axis domain helper
// Computes a symmetric-friendly [min, max] that:
//   • Always includes 0
//   • Adds ~10% headroom above and below the data extremes
//   • Ensures the zero line sits at a consistent visual proportion
function computeYDomain(values: number[]): { yMin: number; yMax: number } {
  if (values.length === 0) return { yMin: -1, yMax: 1 };

  const rawMax = Math.max(...values);
  const rawMin = Math.min(...values);

  // Clamp so 0 is always included in the domain
  const dataMax = Math.max(0, rawMax);
  const dataMin = Math.min(0, rawMin);

  const range = dataMax - dataMin || 1;
  const pad = range * 0.12; // 12% headroom

  return {
    yMin: dataMin - (dataMin < 0 ? pad : 0),
    yMax: dataMax + (dataMax > 0 ? pad : 0),
  };
}

// Threshold stop helper
// Converts the zero baseline into a gradient stop offset (0-1) so the fill
// color transitions exactly at the zero line.
//   offset = yMax / (yMax - yMin) to fraction of total range above zero
function zeroStopOffset(yMin: number, yMax: number): number {
  if (yMax <= 0) return 0; // all negative to no positive fill
  if (yMin >= 0) return 1; // all positive to full positive fill
  return yMax / (yMax - yMin);
}

// Component
const TimeSeriesApexChart: React.FC<TimeSeriesApexChartProps> = ({
  yAxisName,
  data,
  height = 250,
  showXAxis = true,
  showYAxis = false,
  type = 'line',
  valueFormatter,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Dynamic right-padding via ResizeObserver
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(300);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rightPadding = useMemo(() => {
    return Math.max(18, Math.min(40, containerWidth * 0.06));
  }, [containerWidth]);

  const axisFontSize = useMemo(() => {
    const size = Math.max(8, Math.min(12, containerWidth * 0.034));
    return `${Math.round(size)}px`;
  }, [containerWidth]);

  const maxVisibleTicks = useMemo(() => {
    const labelWidthEstimate = 52 * (parseFloat(axisFontSize) / 12);
    const usableWidth = Math.max(0, containerWidth - 60 - rightPadding);
    return Math.max(2, Math.floor(usableWidth / labelWidthEstimate));
  }, [containerWidth, axisFontSize, rightPadding]);

  const yAxisTickAmount = useMemo(() => {
    const usableWidth = Math.max(0, containerWidth - 60 - rightPadding);
    return Math.max(3, Math.min(6, Math.floor(usableWidth / 60)));
  }, [containerWidth, rightPadding]);

  // Data
  const validData = useMemo(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    () => data.filter(([_, val]) => val !== -9999),
    [data],
  );

  const series = useMemo(
    () => [{ name: 'value', data: validData }],
    [validData],
  );

  // Y-axis domain (zero-anchored)
  const { yMin, yMax } = useMemo(() => {
    const values = validData.map(([, v]) => v);
    return computeYDomain(values);
  }, [validData]);

  // Offset of the zero line within the [yMin, yMax] range (0 = bottom, 1 = top)
  const zeroOffset = useMemo(() => zeroStopOffset(yMin, yMax), [yMin, yMax]);

  // Dataset polarity flags
  const hasPositive = yMax > 0;
  const hasNegative = yMin < 0;

  // Theme-aware palette
  // Positive: warm terracotta (existing brand colour)
  // Negative: cool steel blue (visually distinct, complements terracotta)
  const COLOR_POSITIVE = '#C47B55';
  const COLOR_NEGATIVE = isDark ? '#5B8DB8' : '#4A7DA8';

  // xAxis config
  const xAxisConfig = useMemo(() => {
    if (validData.length === 0) {
      return {
        categories: [] as number[],
        overwriteCategories: [] as string[],
      };
    }

    const timestamps = validData.map(([ts]) => ts);
    const spanYears = dayjs(timestamps[timestamps.length - 1]).diff(
      dayjs(timestamps[0]),
      'year',
    );

    const overwriteCategories = buildOverwriteCategories(
      timestamps,
      0,
      timestamps.length - 1,
      spanYears,
      maxVisibleTicks,
    );

    return { categories: timestamps, overwriteCategories };
  }, [validData, maxVisibleTicks]);

  // Fill config
  // When type='area': build a 4-stop gradient that transitions at the zero line.
  //   Stops above zero to positive colour (terracotta)
  //   Stops below zero to negative colour (steel blue)
  // When type='line': no fill.
  // ApexCharts gradient stops use percentage offsets of the bounding box
  // height (top=0%, bottom=100%). Since we have a custom yMin/yMax, the zero
  // line sits at:  zeroPercent = (1 - zeroOffset) * 100
  const fillConfig: ApexCharts.ApexOptions['fill'] = useMemo(() => {
    if (type !== 'area') return { opacity: 1 };

    // Percentage position of the zero line (0% = top of chart, 100% = bottom)
    const zeroPercent = Math.round((1 - zeroOffset) * 100);

    if (!hasNegative) {
      // All positive to simple single-colour gradient (original behaviour)
      return {
        type: 'gradient',
        gradient: {
          shadeIntensity: 0.4,
          opacityFrom: 0.35,
          opacityTo: 0.05,
          stops: [0, 90, 100],
          colorStops: [
            { offset: 0, color: COLOR_POSITIVE, opacity: 0.35 },
            { offset: 90, color: COLOR_POSITIVE, opacity: 0.05 },
            { offset: 100, color: COLOR_POSITIVE, opacity: 0 },
          ],
        },
      };
    }

    if (!hasPositive) {
      // All negative to single-colour gradient, inverted
      return {
        type: 'gradient',
        gradient: {
          shadeIntensity: 0.4,
          opacityFrom: 0,
          opacityTo: 0.35,
          stops: [0, 10, 100],
          colorStops: [
            { offset: 0, color: COLOR_NEGATIVE, opacity: 0 },
            { offset: 10, color: COLOR_NEGATIVE, opacity: 0.05 },
            { offset: 100, color: COLOR_NEGATIVE, opacity: 0.35 },
          ],
        },
      };
    }

    // Mixed to two-colour gradient that transitions exactly at zeroPercent
    return {
      type: 'gradient',
      gradient: {
        shadeIntensity: 0,
        opacityFrom: 1,
        opacityTo: 1,
        colorStops: [
          // Positive zone (above zero line)
          { offset: 0, color: COLOR_POSITIVE, opacity: 0.35 },
          {
            offset: Math.max(0, zeroPercent - 1),
            color: COLOR_POSITIVE,
            opacity: 0.05,
          },
          // Zero transition
          { offset: zeroPercent, color: COLOR_POSITIVE, opacity: 0 },
          { offset: zeroPercent, color: COLOR_NEGATIVE, opacity: 0 },
          // Negative zone (below zero line)
          {
            offset: Math.min(100, zeroPercent + 1),
            color: COLOR_NEGATIVE,
            opacity: 0.05,
          },
          { offset: 100, color: COLOR_NEGATIVE, opacity: 0.35 },
        ],
      },
    };
  }, [
    type,
    zeroOffset,
    hasPositive,
    hasNegative,
    COLOR_POSITIVE,
    COLOR_NEGATIVE,
  ]);

  // Stroke colour: switch at zero via gradient on stroke
  // ApexCharts supports a single stroke colour or per-series. For mixed data
  // we use the positive colour as the primary (line is typically one colour).
  // If you need a split-colour line, a workaround would be two overlapping
  // series clipped to >=0 and <=0 respectively; we keep it simple here.
  const strokeColor = hasPositive ? COLOR_POSITIVE : COLOR_NEGATIVE;

  // Chart options
  const options: ApexCharts.ApexOptions = useMemo(
    () => ({
      chart: {
        type: 'area',
        stacked: false,
        height,
        width: '100%',
        background: 'transparent',
        zoom: { enabled: false },
        toolbar: { show: false },
        animations: { enabled: false },
      },

      legend: { show: false },
      dataLabels: { enabled: false },
      markers: { size: 0 },

      stroke: {
        curve: 'monotoneCubic',
        width: 2,
        colors: [strokeColor],
      },

      fill: fillConfig,

      colors: [strokeColor],

      grid: {
        show: true,
        // Only show the zero-line annotation; keep grid clean otherwise
        borderColor: 'transparent',
        strokeDashArray: 0,
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: false } },
        // Reserve bottom space for x-axis labels so they are never clipped
        padding: { top: 0, bottom: showXAxis ? Math.max(5, Math.round(height * 0.02)) : 0, left: 20, right: rightPadding },
      },

      // Annotations: zero line acts as the x-axis when negatives exist
      // When the dataset is all-positive, the bottom axisBorder IS the zero
      // line so no annotation is needed. When negatives are present the
      // axisBorder sits at the bottom of the chart (below the negative area)
      // so we hide it and draw a single solid annotation at y=0 instead.
      annotations: hasNegative
        ? {
          yaxis: [
            {
              y: 0,
              borderColor: isDark ? '#A1A1AA' : '#71717A',
              borderWidth: 1,
              strokeDashArray: 0,
              label: { text: '' },
            },
          ],
        }
        : {},

      xaxis: {
        type: 'category',
        categories: xAxisConfig.categories,
        overwriteCategories: xAxisConfig.overwriteCategories,
        tickPlacement: 'on',

        labels: {
          show: showXAxis,
          hideOverlappingLabels: false,
          rotate: 0,
          offsetY: hasNegative ? -3 : 4,
          style: {
            fontSize: axisFontSize,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 500,
            colors: isDark ? '#A1A1AA' : '#525252',
          },
        },

        axisBorder: {
          // Hide the bottom border when negatives are present, the y=0
          // annotation above becomes the sole x-axis line.
          show: showXAxis && !hasNegative,
          color: isDark ? '#A1A1AA' : '#71717A',
        },

        axisTicks: {
          show: showXAxis,
          color: isDark ? '#A1A1AA' : '#71717A',
          offsetY: hasNegative
            ? -Math.round(height * 0.14)
            : Math.round(height * 0.02),
        },

        tooltip: { enabled: false },
      },

      yaxis: {
        show: showYAxis,
        // Pin the domain so zero is always visible
        min: yMin,
        max: yMax,
        tickAmount: yAxisTickAmount,
        labels: {
          formatter: (val) =>
            valueFormatter ? valueFormatter(val) : val.toFixed(0),
          offsetX: -10,
          style: {
            fontSize: axisFontSize,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 500,
            colors: isDark ? '#A1A1AA' : '#525252',
          },
        },
        axisBorder: {
          show: showYAxis,
          color: isDark ? '#A1A1AA' : '#71717A',
        },
        axisTicks: {
          show: showYAxis,
          color: isDark ? '#A1A1AA' : '#71717A',
        },
      },

      tooltip: {
        shared: false,
        followCursor: true,
        custom: ({ series, seriesIndex, dataPointIndex, w }) => {
          const ts = w.globals.seriesX[seriesIndex][dataPointIndex];
          const value = series[seriesIndex][dataPointIndex];
          if (ts == null || value == null) return '';
          return ReactDOMServer.renderToString(
            <ChartTooltip ts={ts} value={value} yAxisName={yAxisName} />,
          );
        },
      },
    }),
    [
      height,
      isDark,
      showXAxis,
      showYAxis,
      xAxisConfig,
      fillConfig,
      strokeColor,
      rightPadding,
      axisFontSize,
      yAxisTickAmount,
      yMin,
      yMax,
      hasNegative,
      yAxisName,
      valueFormatter,
    ],
  );

  // Extra clearance below the chart so x-axis labels (which ApexCharts renders
  // inside the SVG but near the bottom edge) are never visually clipped by the
  // parent container.
  const xAxisClearance = showXAxis ? Math.max(5, Math.round(height * 0.04)) : 0;

  return (
    <div
      ref={containerRef}
      className="w-full overflow-visible"
      style={{ height: height + xAxisClearance }}
    >
      {/* The inner div is exactly `height` tall, ApexCharts fills it and its
          SVG labels overflow into the xAxisClearance zone below. */}
      <div style={{ height, overflow: 'visible' }}>
        <ReactApexChart
          options={options}
          series={series}
          type={type}
          height="100%"
          width="100%"
        />
      </div>
    </div>
  );
};

export default TimeSeriesApexChart;
