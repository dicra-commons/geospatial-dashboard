/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice } from '@reduxjs/toolkit';

export interface DrawerState {
  isDrawerOpen: boolean;
  tileFormat: string;
  isLeftPanelOpen: boolean;
  isMapLoading: boolean;
  /** Reference counter, loading is true when this > 0 */
  mapLoadingCount: number;
  boundaryFormat: string;
  zStatForCustomShape: any | null;
  colorScale: null;
  showStartupDialog: null;
  leftPanelWidthPercent: number | null;
  isLeftPanelResizing: boolean;
}

const initialState: DrawerState = {
  isDrawerOpen: false,
  tileFormat: 'Raster',
  isLeftPanelOpen: true,
  isMapLoading: false,
  mapLoadingCount: 0,
  boundaryFormat: 'DISTRICT',
  zStatForCustomShape: null,
  colorScale: null,
  showStartupDialog: null,
  leftPanelWidthPercent: null,
  isLeftPanelResizing: false,
};

export const drawerSlice = createSlice({
  name: 'drawer',
  initialState,
  reducers: {
    setIsDrawerOpen: (state, action) => {
      state.isDrawerOpen = action.payload;
    },
    setTileFormat: (state, action) => {
      state.tileFormat = action.payload;
    },
    setIsLeftPanelOpen: (state, action) => {
      state.isLeftPanelOpen = action.payload;
    },
    /** Legacy direct setter, still supported for backward compat */
    setIsMapLoading: (state, action) => {
      state.isMapLoading = action.payload;
      // Reset counter to match when using the legacy setter
      state.mapLoadingCount = action.payload ? 1 : 0;
    },
    /** Increment the loading reference counter */
    incrementMapLoading: (state) => {
      state.mapLoadingCount = Math.max(0, state.mapLoadingCount) + 1;
      state.isMapLoading = true;
    },
    /** Decrement the loading reference counter; clears loading when it hits 0 */
    decrementMapLoading: (state) => {
      state.mapLoadingCount = Math.max(0, state.mapLoadingCount - 1);
      state.isMapLoading = state.mapLoadingCount > 0;
    },
    /** Force-reset loading to false regardless of counter, safety escape hatch */
    forceResetMapLoading: (state) => {
      state.mapLoadingCount = 0;
      state.isMapLoading = false;
    },
    setBoundaryFormat: (state, action) => {
      state.boundaryFormat = action.payload;
    },
    setZStatForCustomShape: (state, action) => {
      state.zStatForCustomShape = action.payload;
    },
    setShowStartupDialog: (state, action) => {
      state.showStartupDialog = action.payload;
    },
    setLeftPanelWidthPercent: (state, action) => {
      state.leftPanelWidthPercent = action.payload;
    },
    setIsLeftPanelResizing: (state, action) => {
      state.isLeftPanelResizing = action.payload;
    },
  },
});

export const {
  setIsDrawerOpen,
  setTileFormat,
  setIsLeftPanelOpen,
  setIsMapLoading,
  incrementMapLoading,
  decrementMapLoading,
  forceResetMapLoading,
  setBoundaryFormat,
  setZStatForCustomShape,
  setShowStartupDialog,
  setLeftPanelWidthPercent,
  setIsLeftPanelResizing,
} = drawerSlice.actions;

export const selectIsDrawerOpen = (state: any) => state.drawer.isDrawerOpen;
export const selectTileFormat = (state: any) => state.drawer.tileFormat;
export const selectBoundaryFormat = (state: any) => state.drawer.boundaryFormat;
export const selectIsLeftPanelOpen = (state: any) => state.drawer.isLeftPanelOpen;
export const selectIsMapLoading = (state: any) => state.drawer.isMapLoading;
export const selectZStatForCustomShape = (state: any) => state.drawer.zStatForCustomShape;
export const selectShowStartupDialog = (state: any) => state.drawer.showStartupDialog;
export const selectLeftPanelWidthPercent = (state: any) => state.drawer.leftPanelWidthPercent;
export const selectIsLeftPanelResizing = (state: any) => state.drawer.isLeftPanelResizing;

export const drawerReducer = drawerSlice.reducer;
