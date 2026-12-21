import { Card, CardContent } from '@/components/ui/card';
import { Fragment } from 'react/jsx-runtime';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectVectorDetailsOnClick } from '@/redux/slices/vectorSlice';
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
import ValueLine from './ValueLine';
import {
  layerPercentageTransform,
  percentageLayers,
} from '@/utils/layerPercentageTransform';
import { getCategoryName } from '@/utils/categoryName';
import { formatLabel } from '@/utils/formatters';
import { formatDate, parseDDMMYYYYToISO } from '@/utils/dateUtils';
import { formatScientific } from '@/utils/scientificFormatter';

export const InfoCard = ({
  hasTopContent = false,
}: {
  hasTopContent?: boolean;
}) => {
  const vectorDetails = useSelector(selectVectorDetailsOnClick);
  const rasterDetails = useSelector(selectRasterDetailsOnClick);
  const zStatDetailsForCustomShape = useSelector(selectZStatForCustomShape);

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
    layerDetails?.layer_id?.toLowerCase() || ''
  );

  // FORMATTER
  const format = (num: number) =>
    typeof num === 'number' ? parseFloat(num.toFixed(isSixDecimalLayer ? 6 : 2)) : 0;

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
            ? `${formatScientific(start)}-${formatScientific(end)}`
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
    return isSixDecimalLayer
      ? formatScientific(finalValue)
      : typeof finalValue === 'number'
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

  // Percentage Layer Check
  const layerKey = layerDetails?.layer_name?.toUpperCase() || '';
  const isPercentageLayer =
    percentageLayers.includes(layerKey) ||
    layerDetails?.layer_id === 'cropland';

  return (
    <Card className="bg-[#C47B55]/10 dark:bg-[#C47B55]/20 border-none shadow-none p-0 rounded-md">
      <CardContent className="p-5 h-full flex flex-col justify-between">
        {/* TOP SECTION */}
        {hasTopContent && (
          <Fragment>
            {/* EXISTING (unchanged) UI */}
            {!isPercentageLayer && !(layerDetails?.layer_name === 'LULC') && (
              <div className="flex items-start justify-between gap-4 pb-0">
                {/* Left side */}
                <div className="flex-1 min-w-0">
                  <p className={`font-mono ${fontSizeClass} font-medium leading-[100%] text-foreground wrap-break-word`}>
                    {valueDisplay}
                  </p>
                </div>

                {/* Right side */}
                {layerDetails?.layer_name !== 'FIRE EVENTS' && (
                  <div
                    className={`flex-shrink-0 flex flex-col items-end leading-none gap-1 ${
                      selectedFormat === 'Vector' ? 'mb-4' : ''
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
              !isPercentageLayer &&
              layerDetails?.layer_name !== 'LULC' &&
              layerDetails?.layer_name !== 'FIRE EVENTS' && (
                <div className="flex justify-center py-2 pt-8">
                  <ValueLine
                    data={{
                      min: format(zStatDetailsForCustomShape?.min),
                      avg: format(zStatDetailsForCustomShape?.mean),
                      max: format(zStatDetailsForCustomShape?.max),
                    }}
                  />
                </div>
              )}

            {(layerDetails?.layer_name === 'LULC' ||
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
              onBarClick={() => {}}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};
