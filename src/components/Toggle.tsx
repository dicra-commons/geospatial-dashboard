'use client';

import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

import {
  selectBoundaryFormat,
  selectTileFormat,
  setBoundaryFormat,
  setIsDrawerOpen,
  setIsLeftPanelOpen,
  setTileFormat,
  setZStatForCustomShape,
} from '@/redux/slices/drawerSlice';
import {
  setFeatureDetailsForShapeOutline,
  setVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';
import {
  selectLayerDetails,
  setRasterDetailsOnClick,
} from '@/redux/slices/rasterSlice';

const Toggle: React.FC = () => {
  const dispatch = useDispatch();
  const selected = useSelector(selectTileFormat);
  const layerDetails = useSelector(selectLayerDetails);

  const selectedBoundary = useSelector(selectBoundaryFormat);

  const rasterEnabled = layerDetails?.raster_status === true;
  const vectorEnabled = layerDetails?.vector_status === true;

  // Auto-switch selection
  useEffect(() => {
    if (selected === 'Raster' && !rasterEnabled && vectorEnabled) {
      dispatch(setTileFormat('Vector'));
    }
    if (selected === 'Vector' && !vectorEnabled && rasterEnabled) {
      dispatch(setTileFormat('Raster'));
    }
  }, [selected, rasterEnabled, vectorEnabled, dispatch]);

  // Auto-default to DISTRICT for Infrastructure category (category_id === 8)
  useEffect(() => {
    if (layerDetails?.category_id === 8) {
      dispatch(setBoundaryFormat('DISTRICT'));
    }
  }, [layerDetails?.id, dispatch]);

  const handleSelect = (value: 'Raster' | 'Vector') => {
    if (
      (value === 'Raster' && !rasterEnabled) ||
      (value === 'Vector' && !vectorEnabled)
    ) {
      return;
    }

    dispatch(setTileFormat(value));
    dispatch(setIsDrawerOpen(false));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setFeatureDetailsForShapeOutline(null));
  };

  /* BOUNDARY SELECT HANDLER */
  const handleBoundarySelect = (value: string) => {
    const mappedValue = value === 'Custom' ? 'Custom' : value.toUpperCase(); // DISTRICT, MANDAL, Custom

    dispatch(setBoundaryFormat(mappedValue));
    dispatch(setIsDrawerOpen(false));
    dispatch(setVectorDetailsOnClick(null));
    dispatch(setRasterDetailsOnClick(null));
    dispatch(setZStatForCustomShape(null));

    if (value === 'Custom') {
      dispatch(setIsLeftPanelOpen(false));
    }
  };

  return (
    <div className="space-y-3">
      {/* BOUNDARY SECTION */}
      <div
        className="
          w-full min-w-[220px] max-w-[260px] p-2
          rounded-md bg-[#7A7A7A]/65 backdrop-blur-2xl 
          border border-white/20 
          shadow-[0_4px_25px_rgba(0,0,0,0.35)] 
          space-y-3 sm:max-w-[280px]
        "
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-white">Boundary</span>

          <div className="grow" />

          <Select
            value={selectedBoundary || 'DISTRICT'}
            onValueChange={handleBoundarySelect}
          >
            <SelectTrigger className="text-sm rounded-sm w-[130px] bg-[#C47B55] hc:bg-[#AB613B] text-white! border-white/20 hover:bg-[#f2f2f2] hover:text-black!">
              <SelectValue placeholder="District" />
            </SelectTrigger>

            <SelectContent className="bg-[#C47B55] hc:bg-[#AB613B] text-white border border-white/20">
              <SelectItem
                value="DISTRICT"
                className="text-white hover:bg-[#f2f2f2] hover:text-black"
              >
                District
              </SelectItem>

              <SelectItem
                value="MANDAL"
                className="text-white hover:bg-[#f2f2f2] hover:text-black"
              >
                Sub District
              </SelectItem>

              <SelectItem
                value="Custom"
                className="text-white hover:bg-[#f2f2f2] hover:text-black"
                disabled={
                  layerDetails?.layer_id === 'warehouses' ||
                  layerDetails?.layer_id === 'coldstorage' ||
                  layerDetails?.layer_name === 'WAREHOUSES' ||
                  layerDetails?.layer_name === 'COLD STORAGE'
                }
              >
                Custom
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TYPE SECTION */}
      {selectedBoundary !== 'Custom' && (
        <div
          className="
          w-full min-w-[220px] max-w-[260px] p-1
          rounded-md bg-[#7A7A7A]/65 backdrop-blur-2xl 
          border border-white/20 
          shadow-[0_4px_25px_rgba(0,0,0,0.35)] 
          space-y-3 sm:max-w-[280px]
        "
        >
          <div className="flex items-center gap-3">
            <span className="text-sm ml-1 font-medium text-white">Type</span>

            <div className="flex rounded-md py-1 gap-0 ml-auto">
              <Button
                onClick={() => handleSelect('Raster')}
                disabled={!rasterEnabled}
                className={`
                rounded-sm p-3 text-sm font-medium border
                ${
                  selected === 'Raster'
                    ? 'bg-[#C47B55] hc:bg-[#AB613B] text-white border-transparent'
                    : 'bg-transparent text-white border-none shadow-none'
                }
                ${
                  !rasterEnabled
                    ? 'cursor-not-allowed opacity-50'
                    : 'hover:cursor-pointer hover:bg-white hover:text-black'
                }
              `}
              >
                Raster
              </Button>

              <Button
                onClick={() => handleSelect('Vector')}
                disabled={!vectorEnabled}
                className={`
                rounded-md p-3 text-sm font-medium border
                ${
                  selected === 'Vector'
                    ? 'bg-[#C47B55] hc:bg-[#AB613B] text-white border-transparent'
                    : 'bg-transparent text-white border-none shadow-none'
                }
                ${
                  !vectorEnabled
                    ? 'cursor-not-allowed opacity-50'
                    : 'hover:cursor-pointer hover:bg-white hover:text-black'
                }
              `}
              >
                Vector
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Toggle;
