/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice } from '@reduxjs/toolkit';

export interface RasterState {
  layerDetails: any;
  rasterDetailsOnMouseOver: { value: number };
  rasterDetailsOnClick: any;
  rasterDetailsLoading: boolean;
  latestAvailableDate: null;
}

const initialState: RasterState = {
  layerDetails: {},
  rasterDetailsOnMouseOver: { value: 0 },
  rasterDetailsOnClick: null,
  rasterDetailsLoading: false,
  latestAvailableDate: null,
};

export const rasterSlice = createSlice({
  name: 'raster',
  initialState,
  reducers: {
    setLayerDetails: (state, action) => {
      state.layerDetails = action.payload;
    },
    setRasterDetailsOnMouseOver: (state, action) => {
      state.rasterDetailsOnMouseOver = { value: action.payload };
    },
    setRasterDetailsOnClick: (state, action) => {
      state.rasterDetailsOnClick = action.payload;
    },
    setRasterDetailsLoading: (state, action) => {
      state.rasterDetailsLoading = action.payload;
    },
    setLatestAvailableDate: (state, action) => {
      state.latestAvailableDate = action.payload;
    },
  },
});

export const {
  setLayerDetails,
  setRasterDetailsOnMouseOver,
  setRasterDetailsOnClick,
  setRasterDetailsLoading,
  setLatestAvailableDate,
} = rasterSlice.actions;

export const selectLayerDetails = (state: any) => state.raster.layerDetails;
export const selectRasterDetailsOnMouseOver = (state: any) =>
  state.raster.rasterDetailsOnMouseOver;
export const selectRasterDetailsOnClick = (state: any) =>
  state.raster.rasterDetailsOnClick;
export const selectRasterDetailsLoading = (state: any) =>
  state.raster.rasterDetailsLoading;

export const selectLatestAvailableDate = (state: any) =>
  state.raster.latestAvailableDate;

export const rasterReducer = rasterSlice.reducer;
