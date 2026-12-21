import { Card, CardContent } from '@/components/ui/card';
import { Fragment } from 'react/jsx-runtime';
import { useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import {
  selectVectorDetailsOnClick,
  setVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';
import {
  selectBoundaryFormat,
  selectTileFormat,
  selectZStatForCustomShape,
} from '@/redux/slices/drawerSlice';
import {
  selectLatestAvailableDate,
  selectLayerDetails,
  selectRasterDetailsOnClick,
} from '@/redux/slices/rasterSlice';

import HistogramChart from '@/components/CustomCharts/HistogramChart';
import {
  layerPercentageTransform,
  percentageLayers,
} from '@/utils/layerPercentageTransform';
import { getCategoryName } from '@/utils/categoryName';
import { formatLabel } from '@/utils/formatters';
import { formatDate, parseDDMMYYYYToISO } from '@/utils/dateUtils';

// HELPER FOR MOCK HISTOGRAM FOR CUSTOM SHAPE
const generateMockHistogram = (
  min: number,
  max: number,
  mean: number,
  numBins: number = 9,
) => {
  const mockHistogram: Record<string, number> = {};

  if (min === max) {
    mockHistogram[`${min}-${min + 1}`] = 100;
    return mockHistogram;
  }

  const range = max - min;
  const binWidth = range / numBins;
  const std = range / 6 || 1;

  for (let i = 0; i < numBins; i++) {
    const start = min + i * binWidth;
    const end = start + binWidth;
    const center = (start + end) / 2;

    const exponent = -0.5 * Math.pow((center - mean) / std, 2);
    const weight = Math.exp(exponent);
    const count = Math.max(1, Math.round(weight * 100));

    const key = `${start.toFixed(4)}-${end.toFixed(4)}`;
    mockHistogram[key] = count;
  }

  return mockHistogram;
};

export const InfoCard_v2 = ({
  hasTopContent = false,
}: {
  hasTopContent?: boolean;
}) => {
  const vectorDetails = useSelector(selectVectorDetailsOnClick);
  const rasterDetails = useSelector(selectRasterDetailsOnClick);
  const zStatDetailsForCustomShape = useSelector(selectZStatForCustomShape);
  const dispatch = useDispatch();

  const latestAvailableDate = useSelector(selectLatestAvailableDate);

  const lastUpdated = formatDate(parseDDMMYYYYToISO(latestAvailableDate));

  // console.log('zStatDetailsForCustomShape', zStatDetailsForCustomShape);

  const selectedBoundary = useSelector(selectBoundaryFormat);
  const selectedFormat = useSelector(selectTileFormat); // Raster | Vector
  const layerDetails = useSelector(selectLayerDetails);

  const colorAttribute = useMemo<string>(() => {
    if (!layerDetails?.layer_id) return 'mean';
    const name = layerDetails.layer_name;
    if (['NDWI_DPPD', 'LAI_DPPD', 'NDVI_DPPD', 'LST_DPPD'].includes(name)) {
      return 'DPPD score';
    }
    if (['NO2_DPPD', 'DPPD'].includes(name)) return 'Slope Score';
    return 'mean';
  }, [layerDetails]);

  // Percentage Layer Check
  const layerKey = layerDetails?.layer_name?.toUpperCase() || '';
  const isPercentageLayer =
    percentageLayers.includes(layerKey) ||
    layerDetails?.layer_id === 'cropland';

  const isClassOrPercentageLayer =
    isPercentageLayer || layerDetails?.layer_name === 'LULC';

  useEffect(() => {
    if (
      selectedBoundary === 'Custom' &&
      zStatDetailsForCustomShape &&
      ((!isPercentageLayer &&
        layerDetails?.layer_name !== 'LULC' &&
        layerDetails?.layer_name !== 'FIRE EVENTS') ||
        (zStatDetailsForCustomShape.isFallback && !isClassOrPercentageLayer))
    ) {
      const min = zStatDetailsForCustomShape.min ?? 0;
      const max = zStatDetailsForCustomShape.max ?? 0;
      const mean =
        zStatDetailsForCustomShape[colorAttribute] !== undefined
          ? zStatDetailsForCustomShape[colorAttribute]
          : (zStatDetailsForCustomShape.mean ?? 0);
      const median = zStatDetailsForCustomShape.median ?? mean;

      const histogram = zStatDetailsForCustomShape.histogram
        ? zStatDetailsForCustomShape.histogram
        : JSON.stringify(generateMockHistogram(min, max, mean, 20));

      dispatch(
        setVectorDetailsOnClick({
          min,
          max,
          mean,
          [colorAttribute]: mean,
          median,
          histogram,
        }),
      );
    }
  }, [
    selectedBoundary,
    zStatDetailsForCustomShape,
    isPercentageLayer,
    layerDetails,
    colorAttribute,
    dispatch,
  ]);

  // GUARD RULES
  const isVectorInvalid =
    selectedFormat === 'Vector' &&
    (!vectorDetails ||
      Object.keys(vectorDetails).length === 0 ||
      (vectorDetails[colorAttribute] === undefined &&
        vectorDetails.mean === undefined));

  const isRasterInvalid =
    selectedFormat === 'Raster' &&
    (!rasterDetails || rasterDetails.pixel === undefined);

  const isSixDecimalLayer = ['no2', 'hcho', 'so2'].includes(
    layerDetails?.layer_id?.toLowerCase() || '',
  );

  // FORMATTER
  const format = (num: number) =>
    typeof num === 'number'
      ? parseFloat(num.toFixed(isSixDecimalLayer ? 6 : 2))
      : 0;

  // FINAL VALUE CALC
  const meanValue = format(
    vectorDetails?.[colorAttribute] !== undefined
      ? vectorDetails[colorAttribute]
      : vectorDetails?.mean,
  );
  const pixelValue = format(rasterDetails?.pixel);

  let finalValue = selectedFormat === 'Vector' ? meanValue : pixelValue;

  if (selectedBoundary === 'Custom' && zStatDetailsForCustomShape) {
    finalValue = format(
      zStatDetailsForCustomShape[colorAttribute] !== undefined
        ? zStatDetailsForCustomShape[colorAttribute]
        : zStatDetailsForCustomShape.mean,
    );
  }

  if (
    selectedBoundary === 'Custom' &&
    layerDetails?.layer_name === 'FIRE EVENTS' &&
    zStatDetailsForCustomShape
  ) {
    finalValue = zStatDetailsForCustomShape?.count;
  }

  // HISTOGRAM PARSER
  const parseHistogramData = () => {
    if (!vectorDetails?.histogram) return [];
    try {
      const histogramObj = JSON.parse(vectorDetails.histogram);
      return Object.entries(histogramObj).map(([range, count]) => {
        let start = 0;
        let end = 0;

        const match = range.match(/^(-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)$/);
        if (match) {
          start = parseFloat(match[1]);
          end = parseFloat(match[2]);
        } else {
          const parts = range.split('-');
          start = parseFloat(parts[0]);
          end = parseFloat(parts[1]);
        }

        return {
          range: isSixDecimalLayer
            ? `${start.toFixed(6)}-${end.toFixed(6)}`
            : `${start.toFixed(2)}-${end.toFixed(2)}`,
          count: count as number,
          value: count as number,
          name: range,
          start,
          end,
        };
      });
    } catch {
      return [];
    }
  };

  const histogramData = parseHistogramData();

  const formattedValStr = useMemo(() => {
    if (isSixDecimalLayer) {
      return typeof finalValue === 'number' ? finalValue.toFixed(6) : String(finalValue);
    }
    return typeof finalValue === 'number'
      ? finalValue.toFixed(2)
      : String(finalValue);
  }, [isSixDecimalLayer, finalValue]);

  const valueDisplay = `${formattedValStr} ${layerDetails?.unit || ''}`;

  const fontSizeClass = useMemo(() => {
    const len = valueDisplay.length;
    if (len > 18) return 'text-[16px] sm:text-[18px]';
    if (len > 12) return 'text-[20px] sm:text-[22px]';
    if (len > 8) return 'text-[24px] sm:text-[26px]';
    return 'text-[30.39px]';
  }, [valueDisplay]);

  if (selectedBoundary !== 'Custom' && (isVectorInvalid || isRasterInvalid)) {
    return null;
  }

  return (
    <Card className="bg-[#C47B55]/10 dark:bg-[#C47B55]/20 border-none shadow-none p-0 rounded-md">
      <CardContent className="p-5 h-full flex flex-col justify-between">
        {/* TOP SECTION */}
        {hasTopContent && (
          <Fragment>
            {/* EXISTING (unchanged) UI */}
            {((!isPercentageLayer && !(layerDetails?.layer_name === 'LULC')) ||
              (zStatDetailsForCustomShape?.isFallback &&
                !isClassOrPercentageLayer)) && (
                <div className="flex items-center justify-between gap-4 pb-0">
                  {/* Left side */}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-mono ${fontSizeClass} font-medium leading-[100%] text-foreground wrap-break-word`}
                    >
                      {valueDisplay}
                    </p>
                  </div>

                  {/* Right side */}
                  {layerDetails?.layer_name !== 'FIRE EVENTS' && (
                    <div
                      className={`flex-shrink-0 flex flex-col items-end leading-none gap-1 ${selectedFormat === 'Vector' ? 'mb-4' : ''
                        }`}
                    >
                      <p className="text-[11px] font-medium text-foreground">
                        Calculated on
                      </p>
                      <p className="font-mono text-[14px] font-normal text-foreground">
                        {lastUpdated || '-'}
                      </p>
                    </div>
                  )}
                </div>
              )}

            {selectedBoundary === 'Custom' &&
              ((!isPercentageLayer &&
                layerDetails?.layer_name !== 'LULC' &&
                layerDetails?.layer_name !== 'FIRE EVENTS') ||
                (zStatDetailsForCustomShape?.isFallback &&
                  !isClassOrPercentageLayer)) && (
                <div className="mt-6 -mb-2 w-full">
                  <HistogramChart
                    data={histogramData}
                    showXAxis={true}
                    showYAxis={false}
                    onBarClick={() => { }}
                  />
                </div>
              )}

            {!zStatDetailsForCustomShape?.isFallback &&
              (layerDetails?.layer_name === 'LULC' ||
                layerDetails?.layer_name === 'CROP INTENSITY' ||
                layerDetails?.layer_name === 'CROPLAND' ||
                layerDetails?.layer_id === 'cropland' ||
                layerDetails?.layer_name === 'CROP TYPE' ||
                layerDetails?.layer_name === 'CROP STRESS' ||
                layerDetails?.layer_name === 'FLOODED PADDY' ||
                layerDetails?.layer_id === 'fldpaddy') && (
                <h1 className="text-lg font-medium">
                  {getCategoryName(
                    layerDetails.layer_id === 'cropland'
                      ? 'CROPLAND'
                      : layerDetails.layer_id === 'fldpaddy'
                        ? 'FLOODED PADDY'
                        : layerDetails.layer_name,
                    pixelValue,
                  )}
                </h1>
              )}

            {/* NEW PERCENTAGE LAYER UI (only Custom)         */}
            {selectedBoundary === 'Custom' &&
              (isPercentageLayer || layerDetails?.layer_name === 'LULC') &&
              zStatDetailsForCustomShape?.classes && (
                <div className="mt-0 flex flex-col gap-4">
                  {(() => {
                    const { formattedValues } = layerPercentageTransform(
                      zStatDetailsForCustomShape,
                    );

                    return (
                      <Fragment>
                        {/* GRID OF CLASSES */}
                        <div className="grid grid-cols-2 gap-3">
                          {formattedValues.map((item) => (
                            <div
                              key={item.key}
                              className="flex flex-col gap-1 bg-white/40 dark:bg-white/10 rounded-md p-3 border border-white/20"
                            >
                              <p className="text-[13px] font-medium text-foreground opacity-80">
                                {formatLabel(item.label)}
                              </p>
                              <p className="font-mono text-[20px] font-semibold text-foreground leading-none">
                                {item.value} %
                              </p>
                            </div>
                          ))}
                        </div>
                      </Fragment>
                    );
                  })()}
                </div>
              )}

            {selectedBoundary === 'Custom' &&
              (isPercentageLayer ||
                layerDetails?.layer_name === 'FIRE EVENTS') &&
              zStatDetailsForCustomShape && (
                <div className="mt-0 flex flex-col gap-4">
                  {(() => {
                    return (
                      <Fragment>
                        {/* GRID OF CLASSES */}
                        <div className="grid grid-cols-2 gap-3"></div>
                      </Fragment>
                    );
                  })()}
                </div>
              )}
          </Fragment>
        )}

        {/* BOTTOM HISTOGRAM (unchanged) */}
        {selectedFormat === 'Vector' && selectedBoundary !== 'Custom' && (
          <div className="w-full">
            <HistogramChart
              data={histogramData}
              showXAxis={true}
              showYAxis={false}
              onBarClick={() => { }}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};
