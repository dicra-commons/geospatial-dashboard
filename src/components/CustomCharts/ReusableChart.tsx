/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import * as Recharts from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';

interface ReusableChartProps {
  id?: string;
  data: any[];
  series: any[];
  chartType?: 'composed' | 'pie' | 'radialBar' | 'line'; // added 'line'
  xKey?: string;
  height?: number;
  margin?: any;
  showYAxis?: boolean;
  showTooltip?: boolean;
  tooltipProps?: any;
  syncId?: string;
  customTooltip?: React.ComponentType<any>;
  disableClicks?: boolean;
}

function buildChartConfig(series: any[]) {
  const cfg: Record<string, any> = {};
  series.forEach((s) => {
    const themeValue = typeof s.color === 'object' ? s.color : undefined;
    cfg[s.key] = {
      label: s.name || s.key,
      ...(themeValue ? { theme: themeValue } : { color: s.color }),
    };
  });
  return cfg;
}

export default function ReusableChart({
  id,
  data,
  series,
  chartType = 'composed',
  xKey = 'name',
  height = 100,
  margin = { top: 0, right: 0, left: 0, bottom: 0 },
  showYAxis = false,
  showTooltip = true,
  tooltipProps,
  syncId,
  customTooltip,
  disableClicks = false,
}: ReusableChartProps) {
  const config = React.useMemo(() => buildChartConfig(series), [series]);
  const BAR_RADIUS: [number, number, number, number] = [6, 6, 0, 0];

  const preventClick = disableClicks
    ? { onClick: (e: any) => e && e.stopPropagation() }
    : {};

  return (
    <ChartContainer id={id} config={config} className="w-full h-full p-0 m-0">
      <div style={{ height, padding: 0, margin: 0 }}>
        <Recharts.ResponsiveContainer>
          {/* PIE */}
          {chartType === 'pie' ? (
            <Recharts.PieChart {...preventClick}>
              {series.map((s, i) => (
                <Recharts.Pie
                  key={s.key || i}
                  data={data}
                  dataKey={s.key}
                  nameKey={xKey}
                  cx="50%"
                  cy="50%"
                  outerRadius="80%"
                  label
                  {...preventClick}
                >
                  {Array.isArray(s.color)
                    ? data.map((_: any, index: number) => (
                        <Recharts.Cell
                          key={`cell-${index}`}
                          fill={s.color[index % s.color.length]}
                          {...preventClick}
                        />
                      ))
                    : s.color && (
                        <Recharts.Cell fill={s.color} {...preventClick} />
                      )}
                </Recharts.Pie>
              ))}
              {showTooltip && (
                <Recharts.Tooltip
                  content={
                    customTooltip ? (
                      React.createElement(customTooltip)
                    ) : (
                      <ChartTooltipContent {...tooltipProps} />
                    )
                  }
                />
              )}
            </Recharts.PieChart>
          ) : chartType === 'radialBar' ? (
            /* RADIAL BAR */
            <Recharts.RadialBarChart data={data} {...preventClick}>
              {series.map((s, i) => (
                <Recharts.RadialBar
                  key={s.key || i}
                  dataKey={s.key}
                  name={s.name || s.key}
                  fill={s.color}
                  strokeWidth={s.strokeWidth}
                  {...preventClick}
                />
              ))}
              {showTooltip && (
                <Recharts.Tooltip
                  content={<ChartTooltipContent {...tooltipProps} />}
                />
              )}
            </Recharts.RadialBarChart>
          ) : chartType === 'line' ? (
            /* PURE LINE */
            <Recharts.LineChart
              data={data}
              margin={margin}
              syncId={syncId}
              className="m-0 p-0"
              {...preventClick}
            >
              <Recharts.XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
              {showYAxis && <Recharts.YAxis />}
              <Recharts.CartesianGrid strokeDasharray="3 3" />

              {series.map((s, i) => (
                <Recharts.Line
                  key={s.key || i}
                  type={s.lineType || 'monotone'}
                  dataKey={s.key}
                  name={s.name || s.key}
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2}
                  dot={s.dot ?? { r: 3 }}
                  activeDot={s.activeDot ?? { r: 5 }}
                  strokeDasharray={s.strokeDasharray}
                  {...preventClick}
                />
              ))}

              {showTooltip && (
                <Recharts.Tooltip
                  content={<ChartTooltipContent {...tooltipProps} />}
                />
              )}
            </Recharts.LineChart>
          ) : (
            /* COMPOSED (default) */
            <Recharts.ComposedChart
              data={data}
              margin={margin}
              syncId={syncId}
              className="m-0 p-0"
              {...preventClick}
            >
              <Recharts.XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
              {showYAxis && <Recharts.YAxis />}
              <Recharts.CartesianGrid strokeDasharray="3 3" />

              {series.map((s, i) => {
                const color =
                  typeof s.color === 'string'
                    ? s.color
                    : `var(--color-${s.key})`;

                const common = {
                  key: s.key || i,
                  dataKey: s.key,
                  name: s.name || s.key,
                  stroke: color,
                  fill: color,
                  strokeWidth: s.strokeWidth ?? 2,
                  stackId: s.stackId,
                  yAxisId: s.yAxisId,
                  ...preventClick,
                };

                switch (s.type) {
                  case 'bar':
                    return (
                      <Recharts.Bar
                        {...common}
                        radius={BAR_RADIUS}
                        barSize={20}
                      />
                    );
                  case 'area':
                    return <Recharts.Area {...common} />;
                  case 'line':
                  default:
                    return (
                      <Recharts.Line
                        {...common}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                        strokeDasharray={s.strokeDasharray}
                      />
                    );
                }
              })}

              {showTooltip && (
                <Recharts.Tooltip
                  content={<ChartTooltipContent {...tooltipProps} />}
                />
              )}
            </Recharts.ComposedChart>
          )}
        </Recharts.ResponsiveContainer>
      </div>
    </ChartContainer>
  );
}
