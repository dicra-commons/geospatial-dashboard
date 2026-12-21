import React from 'react';
import {
  DEFAULT_SCALE,
  DEFAULT_DPPD_COLOR_RAMP,
  DEFAULTDEV_SCALE,
} from './constants';
import { useSelector } from 'react-redux';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';

interface ColorScaleProps {
  colorscale?: string[];
  label?: string;
  start?: number;
  rot?: number;
  onClick?: (scale: string[], start?: number, rot?: number) => void;
  scaleLength?: number;
}

const ColorScale: React.FC<ColorScaleProps> = ({
  colorscale,

  label,
  start,
  rot,
  onClick,
}) => {
  const currentLayer = useSelector(selectLayerDetails);

  const scale = colorscale ?? DEFAULT_SCALE;
  const devScaleCF = colorscale ?? DEFAULT_DPPD_COLOR_RAMP;
  const devScale = colorscale ?? DEFAULTDEV_SCALE;

  /**
   * PICK CORRECT SCALE BY LAYER
   * */
  const isCF =
    currentLayer === 'NO2_DPPD' ||
    currentLayer === 'PM25_DPPD' ||
    currentLayer === 'LST_DPPD' ||
    currentLayer === 'DPPD';

  const isDev =
    currentLayer === 'SOIL_M_DEV' ||
    currentLayer === 'LAI_DPPD' ||
    currentLayer === 'SOC_DPPD' ||
    currentLayer === 'NDVI_DPPD';

  const selectedScale = isCF ? devScaleCF : isDev ? devScale : scale;

  return (
    <div
      className={`w-full flex items-center gap-3 font-medium text-black ${onClick ? 'cursor-pointer' : ''}`}
      onClick={() => {
        if (onClick) {
          onClick(selectedScale, start, rot);
        }
      }}
    >
      {/* LABEL (optional) */}
      {label && <div className="text-xs w-1/4 select-none">{label}</div>}

      {/* COLOR SCALE PALETTE */}
      <div className={`flex ${label ? 'w-3/4' : 'w-full'}`}>
        {selectedScale.map((color, index) => (
          <div
            key={index}
            className="h-4"
            style={{
              backgroundColor: color,
              width: `${100 / scale.length}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default ColorScale;
