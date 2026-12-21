/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice } from '@reduxjs/toolkit';

export interface StatesSliceState {
  selectedRegion: string | null;
  selectedRegionId: number | null;
  selectedRegionConfig: any | null;
  regionDisplayName: null;

  dynamicStateRoute: null;
}

const initialState: StatesSliceState = {
  selectedRegion: null,
  selectedRegionId: null,
  selectedRegionConfig: null,
  regionDisplayName: null,
  dynamicStateRoute: null,
};

export const statesSlice = createSlice({
  name: 'states',
  initialState,
  reducers: {
    // store payload as-is (e.g. a string)
    setSelectedRegion: (state, action) => {
      state.selectedRegion = action.payload;
    },

    setRegionDisplayName: (state, action) => {
      state.regionDisplayName = action.payload;
    },

    // store payload as-is (e.g. a number)
    setSelectedRegionId: (state, action) => {
      state.selectedRegionId = action.payload;
    },

    // store payload as-is (could be an object, id, etc.)
    setSelectedRegionData: (state, action) => {
      state.selectedRegionConfig = action.payload;
    },

    setDynamicStateRoute: (state, action) => {
      state.dynamicStateRoute = action.payload;
    },
  },
});

export const {
  setSelectedRegion,
  setSelectedRegionId,
  setSelectedRegionData,
  setRegionDisplayName,
  setDynamicStateRoute,
} = statesSlice.actions;

// SELECTORS
export const selectSelectedRegion = (state: any) => state.states.selectedRegion;

export const selectRegionDisplayName = (state: any) =>
  state.states.regionDisplayName;

export const selectSelectedRegionId = (state: any) =>
  state.states.selectedRegionId;

export const selectSelectedRegionConfig = (state: any) =>
  state.states.selectedRegionConfig;

export const selectDynamicStateRoute = (state: any) =>
  state.states.dynamicStateRoute;

export const statesReducer = statesSlice.reducer;
