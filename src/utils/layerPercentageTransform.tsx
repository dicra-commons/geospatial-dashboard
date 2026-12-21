interface APIResponse {
  code: number;
  classes: Record<string, string>;
  data: Record<string, Record<string, number>>;
  trend: Record<string, [number, number][]>;
}

export const percentageLayers = [
  'CROP INTENSITY',
  'CROPLAND',
  'CROP TYPE',
  'CROP STRESS',
  'FLOODED PADDY',
];

export const percentageLayersOnlyForTrend = ['crop_stress'];

export function layerPercentageTransform(api: APIResponse) {
  const classList = Object.entries(api.classes).map(([key, label]) => ({
    key,
    label,
  }));

  // assuming only ONE date inside api.data
  const dateKey = Object.keys(api.data)[0];
  const valuesForDate = api.data[dateKey];

  const formattedValues = Object.entries(valuesForDate).map(
    ([classKey, value]) => ({
      key: classKey,
      label: api.classes[classKey],
      value: value.toFixed(4),
    }),
  );

  const chartMap = Object.entries(api.trend).reduce(
    (acc, [key, arr]) => {
      acc[key] = arr.map(([ts, val]) => ({
        date: new Date(ts),
        value: val,
      }));
      return acc;
    },
    {} as Record<string, { date: Date; value: number }[]>,
  );

  return {
    classList,
    formattedValues,
    chartMap,
    defaultSelectedClass: classList[0]?.key ?? null,
  };
}
