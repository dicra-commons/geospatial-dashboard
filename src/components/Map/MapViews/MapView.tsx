import { Fragment, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectBoundaryFormat,
  selectIsMapLoading,
  selectTileFormat,
  setIsDrawerOpen,
  forceResetMapLoading,
} from '@/redux/slices/drawerSlice';

import RasterMapView from './RasterMapView';
import VectorMapView from './VectorMapView';
import MapDraw from '../MapDraw/MapDraw';
import PointMapView from './PointMapView';

import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { AnimatePresence, motion } from 'framer-motion';

/** Maximum time (ms) the loading spinner is allowed to stay on screen.
 *  If async operations are still in flight after this, we force-clear
 *  the loading state to prevent an infinite spinner. */
const MAX_LOADING_MS = 120_000;

const MapView = () => {
  const dispatch = useDispatch();
  const selectedTileType = useSelector(selectTileFormat);
  const selectedBoundary = useSelector(selectBoundaryFormat);
  const layerDetails = useSelector(selectLayerDetails);
  const isMapLoading = useSelector(selectIsMapLoading);

  // Debounce the hide: smooth out rapid true to false to true cycles
  const [loading, setLoading] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isMapLoading) {
      // Show immediately, cancel any pending hide
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      setLoading(true);

      // Safety escape hatch: force-reset if loading gets stuck > MAX_LOADING_MS
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = setTimeout(() => {
        dispatch(forceResetMapLoading());
        safetyTimerRef.current = null;
      }, MAX_LOADING_MS);
    } else {
      // Clear safety timer, loading resolved normally
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
      // Delay hide by 350 ms to coalesce rapid on/off cycles
      hideTimerRef.current = setTimeout(() => {
        setLoading(false);
        hideTimerRef.current = null;
      }, 350);
    }

    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      dispatch(forceResetMapLoading());
    };
  }, [isMapLoading, dispatch]);

  // Force-reset loading state whenever the map view type changes so that a
  // stale counter from a previous view component cannot carry over.
  const prevViewKeyRef = useRef<string | null>(null);
  const viewKey =
    selectedBoundary === 'Custom'
      ? 'custom'
      : layerDetails?.vector_type === 'Point'
        ? 'point'
        : selectedTileType === 'Raster'
          ? 'raster'
          : 'vector';

  useEffect(() => {
    if (prevViewKeyRef.current !== null && prevViewKeyRef.current !== viewKey) {
      // The sub-map component is about to unmount; reset any lingering counter
      dispatch(forceResetMapLoading());
    }
    prevViewKeyRef.current = viewKey;
  }, [viewKey, dispatch]);

  useEffect(() => {
    dispatch(setIsDrawerOpen(false));
  }, [dispatch]);

  const [customLoading, setCustomLoading] = useState(false);

  useEffect(() => {
    if (selectedBoundary === 'Custom') {
      setCustomLoading(true);
      const timer = setTimeout(() => setCustomLoading(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [selectedBoundary]);

  const showSpinner = loading || customLoading;

  return (
    <Fragment>
      <div className="relative w-full h-full">
        {/* MAP-SCOPED LOADING OVERLAY, covers only the map area, not the whole dashboard */}
        <AnimatePresence>
          {showSpinner && (
            <motion.div
              key="map-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 z-[10] flex items-center justify-center bg-white/10 backdrop-blur-sm"
            >
              <div className="animate-spin rounded-full h-20 w-20 border-[10px] border-gray-300 border-t-[#C47B55]" />
            </motion.div>
          )}
        </AnimatePresence>

        {selectedBoundary === 'Custom' ? (
          !customLoading && <MapDraw />
        ) : layerDetails?.vector_type === 'Point' ? (
          <PointMapView />
        ) : selectedTileType === 'Raster' ? (
          <RasterMapView />
        ) : (
          <VectorMapView />
        )}
      </div>
    </Fragment>
  );
};

export default MapView;
