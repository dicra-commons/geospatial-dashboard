/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import ColorPicker from '@/components/Map/ColorPicker/ColorPicker';

const lulcItems = [
  { color: '#1A5BAB', label: 'Water' },
  { color: '#358221', label: 'Trees' },
  { color: '#87D19E', label: 'Flooded Veg' },
  { color: '#FFDB5C', label: 'Crops' },
  { color: '#ED022A', label: 'Built Area' },
  { color: '#91908e', label: 'Bare Ground' },
  { color: '#F2FAFF', label: 'Snow / Ice' },
  { color: '#C8C8C8', label: 'Clouds' },
  { color: '#C6AD8D', label: 'Rangeland' },
];

const cropIntensityItems = [
  { color: '#FFFF00', label: 'Single crop' },
  { color: '#00FF01', label: 'Double crop' },
  { color: '#FF00FE', label: 'Triple crop' },
  { color: '#C0C0C0', label: 'Other LULC' },
];

const croplandItems = [
  { color: '#00FF01', label: 'Cropland' },
  { color: '#C0C0C0', label: 'Non-Cropland' },
];

const cropTypeItems = [
  { color: '#006401', label: 'Other LULC' },
  { color: '#00FF01', label: 'Kharif crop' },
  { color: '#A0522C', label: 'Rabi crop' },
  { color: '#01FFFF', label: 'Summer crop' },
  { color: '#FFFF01', label: 'Double crop' },
  { color: '#EE82EF', label: 'Triple crop' },
  { color: '#FFC0CB', label: 'Rice–Fallow' },
  { color: '#C0C0C0', label: 'Mixed crops' },
];

const cropStressItems = [
  { color: '#FE0000', label: 'Severe stress' },
  { color: '#FF9F00', label: 'Moderate stress' },
  { color: '#FFFF00', label: 'Mild stress' },
  { color: '#005F01', label: 'No stress' },
  { color: '#009EDF', label: 'Cropland' },
  { color: '#0000FE', label: 'Water' },
  { color: '#C0C0C0', label: 'Other LULC' },
];

interface CompareLegendProps {
  layer: any;
  clickData?: any | null;
  align: 'left' | 'right';
  className?: string;
}

export const CompareLegend: React.FC<CompareLegendProps> = ({
  layer,
  align,
  className,
}) => {
  if (!layer) return null;

  const isLULC = layer.layer_name === 'LULC';
  const isWarehouses = layer.layer_name === 'WAREHOUSES';
  const isFireEvents = layer.layer_name === 'FIRE EVENTS';
  const isColdStorage = layer.layer_name === 'COLD STORAGE';

  const isCropIntensity = layer.layer_name === 'CROP INTENSITY';
  const isCropland =
    layer.layer_name === 'CROP LAND' || layer.layer_id === 'cropland';
  const isCropType = layer.layer_name === 'CROP TYPE';
  const isCropStress = layer.layer_name === 'CROP STRESS';

  const isCategorical =
    isLULC ||
    isWarehouses ||
    isFireEvents ||
    isColdStorage ||
    isCropIntensity ||
    isCropland ||
    isCropType ||
    isCropStress;

  return (
    <div
      className={
        className ??
        `
          py-3 px-2 rounded-md backdrop-blur-2xl space-y-3 relative
          bg-white/35 border border-white/30 shadow-[0_10px_30px_rgba(0,0,0,0.18)]
          dark:bg-[#7A7A7A]/80 dark:border-white/20 dark:shadow-[0_8px_25px_rgba(0,0,0,0.35)]
          text-black dark:text-white pointer-events-auto w-80
        `
      }
    >

      {/* Legend Contents */}
      <div className="w-full">
        {/* LULC */}
        {isLULC && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-left">
            {lulcItems.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-block h-3 w-3 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Warehouses */}
        {isWarehouses && (
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 bg-red-600 rounded-full border border-white inline-block shrink-0" />
            <span className="text-slate-700 dark:text-slate-200">
              Warehouses
            </span>
          </div>
        )}

        {/* Fire Events */}
        {isFireEvents && (
          <div className="flex flex-col gap-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-red-600 rounded-full border border-white inline-block shrink-0" />
              <span className="text-slate-700 dark:text-slate-200">
                Fire Events
              </span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
              *FRP : Fire Radiative Power
            </div>
          </div>
        )}

        {/* Cold Storage */}
        {isColdStorage && (
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 bg-red-600 rounded-full border border-white inline-block shrink-0" />
            <span className="text-slate-700 dark:text-slate-200">
              Cold Storages
            </span>
          </div>
        )}

        {/* Crop Intensity */}
        {isCropIntensity && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-left">
            {cropIntensityItems.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-block h-3 w-3 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Cropland */}
        {isCropland && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-left">
            {croplandItems.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-block h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Crop Type */}
        {isCropType && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-left">
            {cropTypeItems.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-block h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Crop Stress */}
        {isCropStress && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-left">
            {cropStressItems.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-block h-3 w-3 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Continuous Color Scale / Picker */}
        {!isCategorical && <ColorPicker side={align} layer={layer} />}
      </div>
    </div>
  );
};
