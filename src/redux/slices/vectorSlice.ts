/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice } from '@reduxjs/toolkit';
export interface VectorState {
  vectorDetailsOnClick: any;
  vectorDetailsOnMouseOver: any;

  vectorDetailsGeojson: any;

  featureDetailsForShapeOutline: any;

  rankOfRegion: null;
}

const initialState: VectorState = {
  vectorDetailsOnClick: null,
  vectorDetailsOnMouseOver: null,
  vectorDetailsGeojson: null,
  featureDetailsForShapeOutline: null,
  rankOfRegion: null,
};

export const vectorSlice = createSlice({
  name: 'vector',
  initialState,
  reducers: {
    setVectorDetailsOnClick: (state, action) => {
      state.vectorDetailsOnClick = action.payload;
    },
    setVectorDetailsOnMouseOver: (state, action) => {
      state.vectorDetailsOnMouseOver = action.payload;
    },

    setVectorDetailsGeojson: (state, action) => {
      state.vectorDetailsGeojson = action.payload;
    },

    setFeatureDetailsForShapeOutline: (state, action) => {
      state.featureDetailsForShapeOutline = action.payload;
    },

    setRankOfRegion: (state, action) => {
      state.rankOfRegion = action.payload;
    },
  },
});

export const {
  setVectorDetailsOnClick,
  setVectorDetailsOnMouseOver,
  setVectorDetailsGeojson,
  setFeatureDetailsForShapeOutline,
  setRankOfRegion,
} = vectorSlice.actions;

export const selectVectorDetailsOnClick = (state: any) =>
  state.vector.vectorDetailsOnClick;

export const selectVectorDetailsOnMouseOver = (state: any) =>
  state.vector.vectorDetailsOnMouseOver;

export const selectVectorDetailsGeojson = (state: any) =>
  state.vector.vectorDetailsGeojson;

export const selectFeatureDetailsForShapeOutline = (state: any) =>
  state.vector.featureDetailsForShapeOutline;

export const selectRankOfRegion = (state: any) => state.vector.rankOfRegion;

export const vectorReducer = vectorSlice.reducer;
