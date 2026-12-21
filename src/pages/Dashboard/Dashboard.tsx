import MapView from '@/components/Map/MapViews/MapView';
import SidePanel from './SidePanel/SidePanel';
import Legend from '@/components/Map/Legends/Legend';
import LayerSelection from './LayerSelection/LayerSelection';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectIsLeftPanelOpen,
  selectIsMapLoading,
  setIsLeftPanelOpen,
  selectShowStartupDialog,
  selectLeftPanelWidthPercent,
  selectIsLeftPanelResizing,
} from '@/redux/slices/drawerSlice';
import { selectSelectedRegion, selectSelectedRegionId } from '@/redux/slices/statesSlice';
import { useMediaQuery } from 'react-responsive';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';

import { motion } from 'framer-motion';

const Home = () => {
  const dispatch = useDispatch();
  const isMapLoading = useSelector(selectIsMapLoading);
  const isMobile = useMediaQuery({ maxWidth: 768 });
  const isLG = useMediaQuery({ query: '(min-width: 1024px)' });
  const is2XL = useMediaQuery({ query: '(min-width: 1536px)' });

  const isLeftPanelOpen = useSelector(selectIsLeftPanelOpen);
  const leftPanelWidthPercent = useSelector(selectLeftPanelWidthPercent);
  const isLeftPanelResizing = useSelector(selectIsLeftPanelResizing);
  const showDialog = useSelector(selectShowStartupDialog);
  const regionSelected = useSelector(selectSelectedRegion);
  const regionSelectedID = useSelector(selectSelectedRegionId);

  const shouldRenderLayerSelection = regionSelected && !showDialog;

  const [showLegend, setShowLegend] = useState(false);

  useEffect(() => {
    if (isMobile) {
      // Screen switched to mobile to close panel
      dispatch(setIsLeftPanelOpen(false));
    } else {
      // Screen switched to tablet/desktop to open panel
      dispatch(setIsLeftPanelOpen(true));
    }
  }, [isMobile, dispatch]);

  const defaultWidthPercent = is2XL ? 20 : isLG ? 36 : 53;
  const effectiveWidthPercent = leftPanelWidthPercent ?? defaultWidthPercent;
  const legendLeft = isLeftPanelOpen
    ? `calc(max(${effectiveWidthPercent}%, 340px) + 36px)`
    : '16px';

  return (
    <div
      className={`
        relative
        h-full
        w-full flex flex-col
        bg-background overflow-hidden
      `}
    >
      {shouldRenderLayerSelection && (
        <div className={isMapLoading ? 'z-999' : 'z-50'}>
          <LayerSelection />
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div></div>
        <div></div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="relative h-full sm:h-[88vh] lg:h-full border overflow-hidden">
          {/* Map */}
          <MapView key={`map-view-${regionSelectedID ?? ''}-${regionSelected ?? ''}`} />

          {/* MOBILE LEGEND TOGGLE BUTTON  */}
          {isMobile && (
            <Button
              onClick={() => setShowLegend((prev) => !prev)}
              size={'default'}
              className={`absolute right-4 p-3 rounded-md
                bg-sidebar text-sidebar-foreground
                border border-sidebar-border
                shadow-md hover:bg-sidebar-accent
                ${isMobile ? 'bottom-4' : 'bottom-3'}
              `}
            >
              Legend
            </Button>
          )}

          {/*  Legend (mobile toggled, desktop always visible)  */}
          {(showLegend || !isMobile) && (
            <motion.div
              className={`
                absolute ml-1
                ${isMobile ? 'bottom-16' : 'bottom-5'}
                ${isMapLoading ? 'z-50' : 'z-10'}
                flex flex-col gap-3 w-[70%] max-w-60 sm:w-auto
              `}
              animate={{
                left: isMobile ? '16px' : legendLeft,
              }}
              transition={
                isLeftPanelResizing
                  ? { duration: 0 }
                  : {
                      type: 'tween',
                      duration: 0.45,
                      ease: 'easeInOut',
                    }
              }
            >
              <Legend />
            </motion.div>
          )}

          {/* Side Panel */}
          <SidePanel />
        </div>
      </div>
    </div>
  );
};

export default Home;
