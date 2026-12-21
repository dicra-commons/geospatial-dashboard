/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Palette } from 'lucide-react';

import ColorScale from './ColorIndexScale';
import ColorscalePaletteSelector from './PaletteSelector/ColorScalePaletteSelector';
import { BUILTINS } from './constants';
import { useDispatch, useSelector } from 'react-redux';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { selectTileFormat } from '@/redux/slices/drawerSlice';
import {
  selectColorRamp,
  selectOnlyDppdColorRamp,
  selectOtherDppdColorRamp,
  setColorRamp,
  setOnlyDppdColorRamp,
  setOtherDppdColorRamp,
  selectLeftColorRamp,
  selectLeftOnlyDppdColorRamp,
  selectLeftOtherDppdColorRamp,
  setLeftColorRamp,
  setLeftOnlyDppdColorRamp,
  setLeftOtherDppdColorRamp,
  selectRightColorRamp,
  selectRightOnlyDppdColorRamp,
  selectRightOtherDppdColorRamp,
  setRightColorRamp,
  setRightOnlyDppdColorRamp,
  setRightOtherDppdColorRamp,
} from '@/redux/slices/unsavedSlices';

const CROP_AREA_LAYER_IDS = new Set([
  'cpareabarley',
  'cpareachickpea',
  'cpareacotton',
  'cpareagroundnut',
  'cpareajute',
  'cparealentil',
  'cpareamaize',
  'cpareamillet',
  'cpareamustard',
  'cpareapigeonpea',
  'cpareapotato',
  'cparearice',
  'cpareasorghum',
  'cpareasoybean',
  'cpareawheat',
]);

const ColorPicker: any = ({ side, layer }: { side?: 'left' | 'right'; layer?: any }) => {
  const dispatch = useDispatch();
  const currentLayerDetails: any = useSelector(selectLayerDetails);
  const tileFormat = useSelector(selectTileFormat);
  const isRaster = tileFormat === 'Raster';
  const layerDetails = layer ?? currentLayerDetails;

  const isCropAreaLayer = Boolean(
    (layerDetails?.layer_id &&
      CROP_AREA_LAYER_IDS.has(layerDetails.layer_id.toLowerCase().trim())) ||
    (layerDetails?.layer_name &&
      CROP_AREA_LAYER_IDS.has(layerDetails.layer_name.toLowerCase().trim())),
  );

  const defaultRamp = useSelector(
    side === 'left'
      ? selectLeftColorRamp
      : side === 'right'
        ? selectRightColorRamp
        : selectColorRamp,
  );
  const onlyDppdRamp = useSelector(
    side === 'left'
      ? selectLeftOnlyDppdColorRamp
      : side === 'right'
        ? selectRightOnlyDppdColorRamp
        : selectOnlyDppdColorRamp,
  );
  const otherDppdRamp = useSelector(
    side === 'left'
      ? selectLeftOtherDppdColorRamp
      : side === 'right'
        ? selectRightOtherDppdColorRamp
        : selectOtherDppdColorRamp,
  );

  const Lname = layerDetails?.layer_name;

  const [selectedScale, setSelectedScale] = useState<any>([]);

  useEffect(() => {
    if (!Lname) return;

    const palette =
      Lname === 'DPPD'
        ? onlyDppdRamp
        : Lname?.toUpperCase().includes('DPPD') || Lname === 'SOIL_M_DEV'
          ? otherDppdRamp
          : defaultRamp;

    setSelectedScale(palette);
  }, [Lname, defaultRamp, onlyDppdRamp, otherDppdRamp]);

  const [open, setOpen] = useState<any>(false);

  /**
   * HANDLE SCALE CLICK
   * */
  const handleScaleClick = (scale: any) => {
    setSelectedScale(scale);

    // console.log('Selected Scale:', scale);

    if (side === 'left') {
      dispatch(setLeftColorRamp(scale));
      dispatch(setLeftOnlyDppdColorRamp(scale));
      dispatch(setLeftOtherDppdColorRamp(scale));
    } else if (side === 'right') {
      dispatch(setRightColorRamp(scale));
      dispatch(setRightOnlyDppdColorRamp(scale));
      dispatch(setRightOtherDppdColorRamp(scale));
    } else {
      dispatch(setColorRamp(scale));
      dispatch(setOnlyDppdColorRamp(scale));
      dispatch(setOtherDppdColorRamp(scale));
    }
  };

  /**
   * Determine color type (Sequential/Divergent)
   * */
  const getColorscaleType = () => {
    const name: any = layerDetails?.colorBarName ?? '';

    if ((BUILTINS.Sequential as any)[name]) return 'Sequential';

    if ((BUILTINS.Divergent as any)[name]) return 'Divergent';

    return 'Sequential'; // fallback
  };

  const colorscaleType: any = getColorscaleType();

  return (
    <div className="w-full flex flex-col gap-4">
      {/* CURRENT LAYER */}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-start gap-2 flex-1">
          {/* Grey block with CLOUD */}
          {isRaster && !isCropAreaLayer && (
            <div className="flex flex-col items-center shrink-0 select-none">
              <div className="h-4 w-5 bg-[#cccccc] border border-white/20 rounded-none" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase leading-none mt-1.5">
                CLOUD
              </span>
            </div>
          )}
          <div className="flex-1 flex flex-col">
            <ColorScale colorscale={selectedScale} onClick={handleScaleClick} />
            <div className="flex justify-between w-full mt-1.5 px-0.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase leading-none">
                Low
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase leading-none">
                High
              </span>
            </div>
          </div>
        </div>

        {/* PALETTE POPOVER BUTTON */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" aria-label="Change colour scheme" className="rounded-sm hover:cursor-pointer">
              <Palette className="w-full h-full " />
            </Button>
          </PopoverTrigger>

          <PopoverContent
            side="right"
            className={`
  w-80
  p-3
  rounded-md
  bg-white/35
  backdrop-blur-2xl
  border border-white/30
  shadow-[0_10px_30px_rgba(0,0,0,0.18)]
  dark:bg-[#7A7A7A]/80
  dark:border-white/20
  dark:shadow-[0_8px_25px_rgba(0,0,0,0.35)]
  space-y-3
  sm:max-w-[280px]
  mb-[7%]
  ml-[10%]
`}
          >
            <ScrollArea className="h-80 pr-2 thin-scrollbar">
              <ColorscalePaletteSelector
                colorscaleType={colorscaleType}
                onClick={(scale: any) => {
                  handleScaleClick(scale);
                  setOpen(false);
                }}
                previousColorscale={selectedScale}
                customBreakpoints={[0, 20, 40, 60, 80, 100]}
                nSwatches={9}
                cubehelix={null}
                updateCubehelix={() => { }}
                updateBreakpointArray={() => { }}
                scaleLength={9}
              />
            </ScrollArea>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
};

export default ColorPicker;
