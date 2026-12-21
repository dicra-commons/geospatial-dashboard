/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface StatesSliceState {
  selectedDistrictFromSearch: string | null;
  selectedMandalFromSearch: string | null;
  selectedOsmLocation: {
    lat: number;
    lon: number;
    name: string;
    district?: string;
    subdistrict?: string;
    state_district?: string;
  } | null;

  customShapeGeojson: null;
  fireEventsGeojson: null;

  pointerMapData: null;

  dateFromLayerPanel: null;
  colorRamp: string[];
  onlyDppdColorRamp: string[];
  otherDppdColorRamp: string[];

  leftColorRamp: string[];
  leftOnlyDppdColorRamp: string[];
  leftOtherDppdColorRamp: string[];

  rightColorRamp: string[];
  rightOnlyDppdColorRamp: string[];
  rightOtherDppdColorRamp: string[];

  areaOfShapeInCustomBoundary: null;

  totalRankingIndex: null;

  pointerCountInsidePolygon: null;
}

const initialState: StatesSliceState = {
  totalRankingIndex: null,
  selectedDistrictFromSearch: null,
  selectedMandalFromSearch: null,
  selectedOsmLocation: null,
  customShapeGeojson: null,
  fireEventsGeojson: null,
  pointerMapData: null,
  dateFromLayerPanel: null,
  areaOfShapeInCustomBoundary: null,
  pointerCountInsidePolygon: null,
  colorRamp: [
    '#fafa6e',
    '#bdea75',
    '#86d780',
    '#54c18a',
    '#23aa8f',
    '#00918d',
    '#007882',
    '#1f5f70',
    '#2a4858',
  ],
  onlyDppdColorRamp: [
    '#A50026',
    '#D73027',
    '#F46D43',
    '#FDAE61',
    '#FEE08B',
    '#FFFFBF',
    '#D9EF8B',
    '#A6D96A',
    '#66BD63',
    '#1A9850',
    '#006837',
  ],
  otherDppdColorRamp: [
    '#A50026',
    '#D73027',
    '#F46D43',
    '#FDAE61',
    '#FEE08B',
    '#FFFFBF',
    '#D9EF8B',
    '#A6D96A',
    '#66BD63',
    '#1A9850',
    '#006837',
  ],
  leftColorRamp: [
    '#fafa6e',
    '#bdea75',
    '#86d780',
    '#54c18a',
    '#23aa8f',
    '#00918d',
    '#007882',
    '#1f5f70',
    '#2a4858',
  ],
  leftOnlyDppdColorRamp: [
    '#A50026',
    '#D73027',
    '#F46D43',
    '#FDAE61',
    '#FEE08B',
    '#FFFFBF',
    '#D9EF8B',
    '#A6D96A',
    '#66BD63',
    '#1A9850',
    '#006837',
  ],
  leftOtherDppdColorRamp: [
    '#A50026',
    '#D73027',
    '#F46D43',
    '#FDAE61',
    '#FEE08B',
    '#FFFFBF',
    '#D9EF8B',
    '#A6D96A',
    '#66BD63',
    '#1A9850',
    '#006837',
  ],
  rightColorRamp: [
    '#ffffcc',
    '#ffeda0',
    '#fed976',
    '#feb24c',
    '#fd8d3c',
    '#fc4e2a',
    '#e31a1c',
    '#bd0026',
    '#800026',
  ],
  rightOnlyDppdColorRamp: [
    '#053061',
    '#2166ac',
    '#4393c3',
    '#92c5de',
    '#d1e5f0',
    '#f7f7f7',
    '#fddbc7',
    '#f4a582',
    '#d6604d',
    '#b2182b',
    '#67001f',
  ],
  rightOtherDppdColorRamp: [
    '#67001f',
    '#b2182b',
    '#d6604d',
    '#f4a582',
    '#fddbc7',
    '#f7f7f7',
    '#d1e5f0',
    '#92c5de',
    '#4393c3',
    '#2166ac',
    '#053061',
  ],
};

export const statesSlice = createSlice({
  name: 'unsaved',
  initialState,
  reducers: {
    setTotalRankingIndex: (state, action: PayloadAction<any>) => {
      state.totalRankingIndex = action.payload;
    },

    setSelectedDistrictFromSearch: (
      state,
      action: PayloadAction<string | null>
    ) => {
      state.selectedDistrictFromSearch = action.payload;
    },

    setSelectedOsmLocation: (
      state,
      action: PayloadAction<{
        lat: number;
        lon: number;
        name: string;
        district?: string;
        subdistrict?: string;
        state_district?: string;
      } | null>
    ) => {
      state.selectedOsmLocation = action.payload;
    },

    setSelectedMandalFromSearch: (
      state,
      action: PayloadAction<string | null>
    ) => {
      state.selectedMandalFromSearch = action.payload;
    },

    setCustomShapeGeojson: (state, action) => {
      state.customShapeGeojson = action.payload;
    },

    setFireEventsGeojson: (state, action) => {
      state.fireEventsGeojson = action.payload;
    },

    setPointerMapData: (state, action) => {
      state.pointerMapData = action.payload;
    },

    setDateFromLayerPanel: (state, action) => {
      state.dateFromLayerPanel = action.payload;
    },

    setColorRamp: (state, action) => {
      state.colorRamp = action.payload;
    },

    setOnlyDppdColorRamp: (state, action) => {
      state.onlyDppdColorRamp = action.payload;
    },

    setOtherDppdColorRamp: (state, action) => {
      state.otherDppdColorRamp = action.payload;
    },

    setLeftColorRamp: (state, action) => {
      state.leftColorRamp = action.payload;
    },

    setLeftOnlyDppdColorRamp: (state, action) => {
      state.leftOnlyDppdColorRamp = action.payload;
    },

    setLeftOtherDppdColorRamp: (state, action) => {
      state.leftOtherDppdColorRamp = action.payload;
    },

    setRightColorRamp: (state, action) => {
      state.rightColorRamp = action.payload;
    },

    setRightOnlyDppdColorRamp: (state, action) => {
      state.rightOnlyDppdColorRamp = action.payload;
    },

    setRightOtherDppdColorRamp: (state, action) => {
      state.rightOtherDppdColorRamp = action.payload;
    },

    setAreaOfShapeInCustomBoundary: (state, action) => {
      state.areaOfShapeInCustomBoundary = action.payload;
    },

    setPointerCountInsidePolygon: (state, action) => {
      state.pointerCountInsidePolygon = action.payload;
    },
  },
});

export const {
  setSelectedDistrictFromSearch,
  setSelectedOsmLocation,
  setSelectedMandalFromSearch,
  setCustomShapeGeojson,
  setFireEventsGeojson,
  setPointerMapData,
  setDateFromLayerPanel,
  setColorRamp,
  setOnlyDppdColorRamp,
  setOtherDppdColorRamp,
  setLeftColorRamp,
  setLeftOnlyDppdColorRamp,
  setLeftOtherDppdColorRamp,
  setRightColorRamp,
  setRightOnlyDppdColorRamp,
  setRightOtherDppdColorRamp,
  setAreaOfShapeInCustomBoundary,
  setTotalRankingIndex,
  setPointerCountInsidePolygon,
} = statesSlice.actions;

// SELECTORS
export const selectTotalRankingIndex = (state: any) =>
  state.unsaved.totalRankingIndex;

export const selectSelectedDistrictFromSearch = (state: any) =>
  state.unsaved.selectedDistrictFromSearch;

export const selectSelectedOsmLocation = (state: any) =>
  state.unsaved.selectedOsmLocation;

export const selectSelectedMandalFromSearch = (state: any) =>
  state.unsaved.selectedMandalFromSearch;

export const selectCustomShapeGeojson = (state: any) =>
  state.unsaved.customShapeGeojson;

export const selectFireEventsGeojson = (state: any) =>
  state.unsaved.fireEventsGeojson;

export const selectPointerMapData = (state: any) =>
  state.unsaved.pointerMapData;

export const selectDateFromLayerPanel = (state: any) =>
  state.unsaved.dateFromLayerPanel;

export const selectColorRamp = (state: any) => state.unsaved.colorRamp;

export const selectOnlyDppdColorRamp = (state: any) =>
  state.unsaved.onlyDppdColorRamp;

export const selectOtherDppdColorRamp = (state: any) =>
  state.unsaved.otherDppdColorRamp;

export const selectLeftColorRamp = (state: any) => state.unsaved.leftColorRamp;

export const selectLeftOnlyDppdColorRamp = (state: any) =>
  state.unsaved.leftOnlyDppdColorRamp;

export const selectLeftOtherDppdColorRamp = (state: any) =>
  state.unsaved.leftOtherDppdColorRamp;

export const selectRightColorRamp = (state: any) => state.unsaved.rightColorRamp;

export const selectRightOnlyDppdColorRamp = (state: any) =>
  state.unsaved.rightOnlyDppdColorRamp;

export const selectRightOtherDppdColorRamp = (state: any) =>
  state.unsaved.rightOtherDppdColorRamp;

export const selectAreaOfShapeInCustomBoundary = (state: any) =>
  state.unsaved.areaOfShapeInCustomBoundary;

export const selectPointerCountInsidePolygon = (state: any) =>
  state.unsaved.pointerCountInsidePolygon;

export const unsavedReducer = statesSlice.reducer;
