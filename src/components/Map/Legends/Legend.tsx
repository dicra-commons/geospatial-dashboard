/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Info, MapPin } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import {
  selectBoundaryFormat,
  selectTileFormat,
  selectZStatForCustomShape,
} from '@/redux/slices/drawerSlice';
import {
  selectLatestAvailableDate,
  selectLayerDetails,
  selectRasterDetailsOnMouseOver,
} from '@/redux/slices/rasterSlice';
import { selectVectorDetailsOnMouseOver } from '@/redux/slices/vectorSlice';

import { useSelector } from 'react-redux';
import { formatLabel } from '@/utils/formatters';
import {
  selectPointerMapData,
  selectDateFromLayerPanel,
} from '@/redux/slices/unsavedSlices';
import ColorPicker from '../ColorPicker/ColorPicker';
import { percentageLayers } from '@/utils/layerPercentageTransform';
import LulcLegend from './LulcLegend';
import CropLegend from './CropLegend';
import {
  formatDate,
  getExpectedUpdateDate,
  parseDDMMYYYYToISO,
} from '@/utils/dateUtils';

const Legend = () => {
  const layerDetails = useSelector(selectLayerDetails);
  // console.log('layerDetails', layerDetails);

  const latestAvailableDate = useSelector(selectLatestAvailableDate);
  // console.log('latestAvailableDate', latestAvailableDate);

  const rasterDetailsOnMouseOver = useSelector(selectRasterDetailsOnMouseOver);
  const vectorDetailsOnMouseOver = useSelector(selectVectorDetailsOnMouseOver);
  const selected = useSelector(selectTileFormat); // 'Raster' | 'Vector'

  const pointerMapDataDetails = useSelector(selectPointerMapData);

  const selectedBoundary = useSelector(selectBoundaryFormat);
  const dateFromLayerPanel = useSelector(selectDateFromLayerPanel);
  const zStatDetailsForCustomShape = useSelector(selectZStatForCustomShape);

  if (!layerDetails || Object.keys(layerDetails).length === 0) return null;

  /* FORMAT HELPERS
  --*/

  const isSixDecimalLayer = ['no2', 'hcho', 'so2'].includes(
    layerDetails?.layer_id?.toLowerCase() || '',
  );

  const formatNum = (v: any) => {
    if (isSixDecimalLayer) {
      return isNaN(Number(v)) ? '0.000000' : Number(v).toFixed(6);
    }
    return isNaN(Number(v)) ? '0.00' : Number(v).toFixed(2);
  };

  // const formatCentroid = (centroid: string) => {
  //   try {
  //     const arr = JSON.parse(centroid); // [long, lat]
  //     if (!Array.isArray(arr) || arr.length !== 2) return centroid;
  //     return `${formatNum(arr[1])}, ${formatNum(arr[0])}`;
  //   } catch {
  //     return centroid;
  //   }
  // };

  const formatCentroid = (centroid: unknown) => {
    if (typeof centroid !== 'string') return centroid;

    try {
      let normalized = centroid.trim();

      // Ensure it looks like [x y] or [x, y]
      if (!normalized.startsWith('[') || !normalized.endsWith(']')) {
        return centroid;
      }

      // Convert "[x y]" to "[x,y]"
      if (!normalized.includes(',') && normalized.includes(' ')) {
        normalized = normalized.replace(/\s+/, ',');
      }

      const arr = JSON.parse(normalized); // [long, lat]

      if (
        !Array.isArray(arr) ||
        arr.length !== 2 ||
        typeof arr[0] !== 'number' ||
        typeof arr[1] !== 'number'
      ) {
        return centroid;
      }

      // Return as "lat, long"
      return `${formatNum(arr[1])}, ${formatNum(arr[0])}`;
    } catch {
      return centroid;
    }
  };
  const displayDate = dateFromLayerPanel || latestAvailableDate;
  const lastUpdated = formatDate(parseDDMMYYYYToISO(displayDate));
  const expectedUpdateDate = getExpectedUpdateDate(
    latestAvailableDate,
    layerDetails?.frequency,
  );

  const isPercentageLayer =
    (layerDetails?.layer_name &&
      percentageLayers.includes(layerDetails.layer_name.toUpperCase())) ||
    layerDetails?.layer_id === 'cropland';

  const isSpecialNonValueLayer =
    layerDetails?.layer_name === 'LULC' ||
    layerDetails?.layer_name === 'WAREHOUSES' ||
    layerDetails?.layer_name === 'FIRE EVENTS' ||
    layerDetails?.layer_name === 'COLD STORAGE' ||
    layerDetails?.layer_name === 'CROP INTENSITY' ||
    layerDetails?.layer_name === 'CROPLAND' ||
    layerDetails?.layer_id === 'cropland' ||
    layerDetails?.layer_name === 'CROP TYPE' ||
    layerDetails?.layer_name === 'CROP STRESS';

  const customColorAttribute = (() => {
    if (!layerDetails?.layer_id) return 'mean';
    const name = layerDetails.layer_name;
    if (['NDWI_DPPD', 'LAI_DPPD', 'NDVI_DPPD', 'LST_DPPD'].includes(name)) {
      return 'DPPD score';
    }
    if (['NO2_DPPD', 'DPPD'].includes(name)) return 'Slope Score';
    return 'mean';
  })();

  const customMeanValue =
    selectedBoundary === 'Custom' && zStatDetailsForCustomShape
      ? zStatDetailsForCustomShape[customColorAttribute] !== undefined
        ? zStatDetailsForCustomShape[customColorAttribute]
        : zStatDetailsForCustomShape.mean
      : undefined;

  const updateInfoSection = (
    <>
      {/* LAST UPDATED */}
      {lastUpdated && (
        <div className="font-medium text-sm mt-3">
          Last Updated :
          <span className="font-mono ml-1 opacity-80">{lastUpdated}</span>
        </div>
      )}
      {/* NEXT UPDATE: a date, or "As per data source" without a frequency or once the date has gone by */}
      <div className="font-medium text-sm mt-3 flex items-center gap-1.5 flex-wrap">
        Next update :
        {expectedUpdateDate ? (
          <span className="font-mono opacity-80">~ {expectedUpdateDate}</span>
        ) : (
          <span className="opacity-80">As per data source</span>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Next update info"
              className="inline-flex items-center text-sidebar-foreground/70 hover:text-sidebar-foreground transition-colors cursor-pointer"
            >
              <Info size={14} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-56 text-center">
            Updates depend on when the data source releases new data, so the
            expected date may change.
          </TooltipContent>
        </Tooltip>
      </div>
    </>
  );

  return (
    <div
      className={`
        p-3 rounded-md space-y-2
        bg-sidebar text-sidebar-foreground
        border border-sidebar-border
        shadow-lg

        ${layerDetails?.layer_name === 'LULC'
          ? 'w-81.25'
          : 'w-70 min-w-55  sm:max-w-95'
        }
      `}
    >
      {/* PRIMARY ROW, Layer Name
         */}
      <div className=" font-bold text-[20px] leading-tight">
        {formatLabel(layerDetails.display_name)}
      </div>

      {/* SECONDARY ROW, STACKED
         */}
      {!isSpecialNonValueLayer &&
        layerDetails?.layer_name !== 'LULC' &&
        layerDetails?.layer_name !== 'FLOODED PADDY' &&
        layerDetails?.layer_id !== 'fldpaddy' && (
          <div className="flex flex-col gap-1">
            {/* VALUE */}
            {selectedBoundary === 'Custom' &&
              customMeanValue !== undefined &&
              customMeanValue !== null &&
              !Number.isNaN(Number(customMeanValue)) && (
                <div className="font-mono font-semibold text-[20px] leading-none">
                  {formatNum(customMeanValue)} {layerDetails?.unit}
                </div>
              )}
            {selectedBoundary !== 'Custom' &&
              selected === 'Raster' &&
              rasterDetailsOnMouseOver && (
                <div className="font-mono  font-semibold text-[20px] leading-none">
                  {formatNum(rasterDetailsOnMouseOver.value?.pixel)}{' '}
                  {layerDetails?.unit}
                </div>
              )}
            {selectedBoundary !== 'Custom' &&
              layerDetails?.layer_name !== 'FIRE EVENTS' &&
              layerDetails?.layer_name !== 'WAREHOUSES' &&
              selected === 'Vector' &&
              vectorDetailsOnMouseOver && (
                <div className="font-mono  font-semibold text-[20px] leading-none">
                  {formatNum(vectorDetailsOnMouseOver.mean)}{' '}
                  {layerDetails?.unit}
                </div>
              )}

            {updateInfoSection}

            {/* CENTROID (Raster) */}
            {selectedBoundary !== 'Custom' &&
              selected === 'Raster' &&
              layerDetails?.layer_name !== 'FIRE EVENTS' &&
              layerDetails?.layer_name !== 'WAREHOUSES' &&
              rasterDetailsOnMouseOver && (
                <div className="flex items-center gap-2  mt-2 text-sm">
                  <MapPin size={14} />
                  <span className="font-mono">
                    {rasterDetailsOnMouseOver.value?.lat},{' '}
                    {rasterDetailsOnMouseOver.value?.long}
                  </span>
                </div>
              )}

            {/* DISTRICT NAME (Vector) */}
            {selectedBoundary !== 'Custom' &&
              selected === 'Vector' &&
              layerDetails?.layer_name !== 'FIRE EVENTS' &&
              layerDetails?.layer_name !== 'WAREHOUSES' &&
              vectorDetailsOnMouseOver?.district_name && (
                <div className="flex items-center gap-2  mt-2 text-sm">
                  <MapPin size={14} />
                  {/* <span>
                    {selectedBoundary === 'MANDAL'
                      ? vectorDetailsOnMouseOver.subdistrict_name
                      : vectorDetailsOnMouseOver.district_name}
                  </span>{' '}
                  |{' '} */}
                  <span className="font-mono">
                    {vectorDetailsOnMouseOver &&
                      formatCentroid(vectorDetailsOnMouseOver?.centroid)}
                  </span>
                </div>
              )}

            {/* LAT/LONG ONLY for FIREEV */}
            {selectedBoundary !== 'Custom' &&
              selected === 'Vector' &&
              layerDetails?.layer_name === 'FIRE EVENTS' &&
              pointerMapDataDetails && (
                <div className="flex flex-col gap-1  mt-2 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} />
                    <span className="font-mono">
                      Lat: {pointerMapDataDetails.latitude}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={14} />
                    <span className="font-mono">
                      Lon: {pointerMapDataDetails.longitude}
                    </span>
                  </div>
                </div>
              )}
          </div>
        )}

      {!isPercentageLayer && (
        <div className="w-full">
          {layerDetails?.layer_name === 'LULC' ? (
            <LulcLegend />
          ) : layerDetails?.layer_name === 'WAREHOUSES' ? (
            <span className="flex items-center">
              {/* Circle marker */}
              <span
                className="
                  w-3.25 h-3.25 
                  bg-red-600 
                  rounded-full 
                  border border-white 
                  inline-block 
                  mr-2
                "
              ></span>

              {/* Label */}
              <span className="text-xs">Warehouses&nbsp;&nbsp;</span>
            </span>
          ) : layerDetails?.layer_name === 'FIRE EVENTS' ? (
            <span className="flex flex-col">
              {/* Row with circle + label */}
              <span className="flex items-center">
                {/* Circle icon */}
                <span
                  className="
                    w-3.25 h-3.25
                    bg-red-600 
                    rounded-full 
                    border border-white 
                    inline-block 
                    mr-2
                  "
                ></span>

                {/* Label */}
                <span className="text-xs">Fire Events&nbsp;&nbsp;</span>
              </span>

              {/* Note text */}
              <div className="text-[10px] mt-2">
                *FRP : Fire Radiative Power
              </div>
            </span>
          ) : layerDetails?.layer_name === 'COLD STORAGE' ? (
            <span className="flex flex-col">
              {/* Row with circle + label */}
              <span className="flex items-center">
                {/* Circle icon */}
                <span
                  className="
                    w-3.25 h-3.25
                    bg-red-600 
                    rounded-full 
                    border border-white 
                    inline-block 
                    mr-2
                  "
                ></span>

                {/* Label */}
                <span className="text-xs">Cold Storages&nbsp;&nbsp;</span>
              </span>
            </span>
          ) : (
            selectedBoundary !== 'Custom' && <ColorPicker />
          )}
        </div>
      )}
      {isPercentageLayer && (
        <div className="w-full">
          {layerDetails.layer_name === 'CROP INTENSITY' ||
            layerDetails.layer_name === 'CROPLAND' ||
            layerDetails.layer_id === 'cropland' ||
            layerDetails.layer_name === 'CROP TYPE' ||
            layerDetails.layer_name === 'CROP STRESS' ||
            layerDetails.layer_name === 'FLOODED PADDY' ||
            layerDetails.layer_id === 'fldpaddy' ? (
            <CropLegend />
          ) : null}
        </div>
      )}
      {isSpecialNonValueLayer && updateInfoSection}
    </div>
  );
};

export default Legend;
