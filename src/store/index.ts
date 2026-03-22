import { configureStore } from '@reduxjs/toolkit';
import boardReducer from './boardSlice';

// Infer the `RootState` and `AppDispatch` types from the store itself
export const store = configureStore({
  reducer: {
    board: boardReducer,
  },
  // Add middleware for development
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // Disable for simplicity with Redux Toolkit
    }),
});

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;