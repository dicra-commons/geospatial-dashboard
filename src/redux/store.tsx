import { configureStore } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage'; // Storage for web

import { drawerReducer } from './slices/drawerSlice';
import { vectorReducer } from './slices/vectorSlice';
import { rasterReducer } from './slices/rasterSlice';
import { statesReducer } from './slices/statesSlice';
import { unsavedReducer } from './slices/unsavedSlices';

// Persist configuration
// const persistConfig = {
//   key: 'root',
//   storage,
//   whitelist: ['map', 'field'], // Only persist these reducers
// };

// Combine reducers into a persisted reducer
const rootReducer = {
  drawer: persistReducer({ key: 'geospatial-drawer', storage }, drawerReducer),
  vector: persistReducer({ key: 'geospatial-vector', storage }, vectorReducer),
  raster: persistReducer({ key: 'geospatial-raster', storage }, rasterReducer),
  states: persistReducer({ key: 'geospatial-states', storage }, statesReducer),

  unsaved: unsavedReducer,
};

// Configure store with persisted reducers
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

// Create persistor
export const persistor = persistStore(store);

// Infer types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
