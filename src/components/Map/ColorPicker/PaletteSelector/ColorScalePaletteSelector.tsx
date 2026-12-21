/* eslint-disable @typescript-eslint/no-explicit-any */

import chroma from 'chroma-js';
import ColorScale from '../ColorIndexScale';
import {
  BREWER,
  BUILTINS,
  CMOCEAN,
  CUBEHELIX,
  DEFAULT_GAMMA,
  DEFAULT_LIGHTNESS,
  DEFAULT_NPREVIEWCOLORS,
} from '../constants';

import { Separator } from '@/components/ui/separator';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { useSelector } from 'react-redux';

import {
  defaultColorRamp,
  defaultOnlyDppdColorRamp,
  defaultOtherDppdColorRamp,
} from '@/utils/defaultLayerColors';

export default function ColorScalePaletteSelector(props: any) {
  const {
    colorscaleType,
    onClick,
    previousColorscale,
    customBreakpoints,
    nSwatches,
    updateBreakpointArray,
    scaleLength,
  } = props;

  /** Build classification groups */
  const sequentialBuiltins: any = (BUILTINS as any).Sequential || {};
  const sequentialBrewer: any = (BREWER as any).Sequential || [];

  const divergentBuiltins: any = (BUILTINS as any).Divergent || {};
  const divergentBrewer: any = (BREWER as any).Divergent || [];

  const currentLayerDetails: any = useSelector(selectLayerDetails);

  const Lname = currentLayerDetails?.layer_name;

  const resetPalette =
    Lname === 'DPPD'
      ? defaultOnlyDppdColorRamp
      : Lname?.toUpperCase().includes('DPPD') || Lname === 'SOIL_M_DEV'
        ? defaultOtherDppdColorRamp
        : defaultColorRamp;

  return (
    <div className="flex flex-col gap-8 p-3">
      {/* RESET */}
      <div className="space-y-2">
        <div className="text-[10px] font-semibold text-gray-700 uppercase tracking-wide">
          Reset
        </div>

        <div
          className="p-3 rounded-lg border border-gray-300 hover:bg-gray-50 transition cursor-pointer"
          onClick={() => onClick(resetPalette)}
        >
          <ColorScale
            colorscale={resetPalette}
            label="RESET"
            scaleLength={DEFAULT_NPREVIEWCOLORS}
          />
        </div>
      </div>

      <Separator />

      {/* SEQUENTIAL SECTION */}
      <div className="space-y-3">
        <div className="text-[10px] font-semibold text-gray-700 uppercase tracking-wide">
          Sequential Scales
        </div>

        <div className="flex flex-col gap-5">
          {/* BUILT-IN SEQUENTIAL */}
          {Object.keys(sequentialBuiltins).map((name: any) => {
            const scale = sequentialBuiltins[name];
            return (
              <div
                key={name}
                className="p-3 rounded-lg border border-gray-300 hover:bg-gray-50 transition cursor-pointer"
                onClick={() => onClick(scale)}
              >
                <ColorScale
                  label={name}
                  colorscale={scale}
                  scaleLength={scale.length}
                />
              </div>
            );
          })}

          {/* BREWER SEQUENTIAL */}
          {sequentialBrewer.map((name: any) => {
            const scale = (chroma as any).brewer[name];
            return (
              <div
                key={name}
                className="p-3 rounded-lg border border-gray-300 hover:bg-gray-50 transition cursor-pointer"
                onClick={() => onClick(scale)}
              >
                <ColorScale
                  label={name}
                  colorscale={scale}
                  scaleLength={scale.length}
                />
              </div>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* DIVERGENT SECTION */}
      <div className="space-y-3">
        <div className="text-[10px] font-semibold text-gray-700 uppercase tracking-wide">
          Divergent Scales
        </div>

        <div className="flex flex-col gap-5">
          {/* BUILT-IN DIVERGENT */}
          {Object.keys(divergentBuiltins).map((name: any) => {
            const scale = divergentBuiltins[name];
            return (
              <div
                key={name}
                className="p-3 rounded-lg border border-gray-300 hover:bg-gray-50 transition cursor-pointer"
                onClick={() => onClick(scale)}
              >
                <ColorScale
                  label={name}
                  colorscale={scale}
                  scaleLength={scale.length}
                />
              </div>
            );
          })}

          {/* BREWER DIVERGENT */}
          {divergentBrewer.map((name: any) => {
            const scale = (chroma as any).brewer[name];
            return (
              <div
                key={name}
                className="p-3 rounded-lg border border-gray-300 hover:bg-gray-50 transition cursor-pointer"
                onClick={() => onClick(scale)}
              >
                <ColorScale
                  label={name}
                  colorscale={scale}
                  scaleLength={scale.length}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* CUBEHELIX, unchanged */}
      {colorscaleType === 'cubehelix' && (
        <>
          <Separator />
          <div className="space-y-3">
            <div className="text-[10px] font-semibold text-gray-700 uppercase tracking-wide">
              Cubehelix Variants
            </div>

            <div className="flex flex-col gap-5">
              {CUBEHELIX.map((cfg: any) => {
                const scale = chroma
                  .cubehelix()
                  .start(cfg.start)
                  .rotations(cfg.rotations)
                  .gamma(DEFAULT_GAMMA)
                  .lightness(DEFAULT_LIGHTNESS)
                  .scale()
                  .correctLightness()
                  .colors(scaleLength || DEFAULT_NPREVIEWCOLORS);
                return (
                  <div
                    key={`ch-${cfg.start}-${cfg.rotations}`}
                    className="p-3 rounded-lg border border-gray-300-black hover:bg-gray-50 transition cursor-pointer"
                    onClick={() => onClick(scale)}
                  >
                    <ColorScale
                      label={`s${cfg.start} r${cfg.rotations}`}
                      colorscale={scale}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* CMOCEAN, unchanged */}
      {colorscaleType === 'cmocean' && (
        <>
          <Separator />
          <div className="space-y-3">
            <div className="text-[10px] font-semibold text-gray-700 uppercase tracking-wide">
              CMOcean Palettes
            </div>

            <div className="flex flex-col gap-5">
              {Object.keys(CMOCEAN).map((name: any) => {
                const scale = (CMOCEAN as any)[name];
                return (
                  <div
                    key={name}
                    className="p-3 rounded-lg border border-gray-300 hover:bg-gray-50 transition cursor-pointer"
                    onClick={() => onClick(scale)}
                  >
                    <ColorScale
                      label={name}
                      colorscale={scale}
                      scaleLength={scale.length}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* CUSTOM, unchanged */}
      {colorscaleType === 'custom' && (
        <>
          <Separator />
          <div className="space-y-4">
            <div className="text-[10px] font-semibold text-gray-700 uppercase tracking-wide">
              Custom Scale
            </div>

            {(() => {
              const scale = chroma
                .scale(previousColorscale)
                .classes(customBreakpoints)
                .mode('lch')
                .colors(scaleLength || nSwatches);
              return (
                <div
                  className="p-3 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
                  onClick={() => onClick(scale)}
                >
                  <ColorScale
                    label="Preview"
                    colorscale={scale}
                  />
                </div>
              );
            })()}

            <input
              type="text"
              defaultValue={customBreakpoints.join(',')}
              onChange={(e: any) =>
                updateBreakpointArray(
                  e.target.value.split(',').map((v: any) => Number(v.trim()))
                )
              }
              className="border border-gray-300 p-2 rounded text-xs w-full"
            />
          </div>
        </>
      )}
    </div>
  );
}
