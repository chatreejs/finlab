import { combineReducers, configureStore } from '@reduxjs/toolkit';
import {
  createMigrate,
  FLUSH,
  MigrationManifest,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PersistedState,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import storage from 'redux-persist/es/storage';

// Import the slice file, not the tool's index. The index pulls in views that
// import @config, which would make an import cycle.
import { migrateToPlans } from '../tools/loan-tracker/migrations';
import loanTrackerReducer from '../tools/loan-tracker/slice';
import salaryTrackerReducer from '../tools/salary-tracker/slice';
import { migrateLegacyStorage } from './legacy-storage';

migrateLegacyStorage(window.localStorage);

const migrations: MigrationManifest = {
  // Loan Tracker moves from one loan to a list of plans
  2: (state: PersistedState) => {
    const saved = state as PersistedState & {
      loanTracker?: Parameters<typeof migrateToPlans>[0];
    };
    return (
      saved && { ...saved, loanTracker: migrateToPlans(saved.loanTracker) }
    );
  },
};

const persistConfig = {
  key: 'finlab-store',
  version: 2,
  storage,
  migrate: createMigrate(migrations),
};

// One key per tool. A store saved before a tool existed has no key for it,
// and the default reconciler keeps the tool's initial state.
const rootReducer = combineReducers({
  loanTracker: loanTrackerReducer,
  salaryTracker: salaryTrackerReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
  devTools: import.meta.env.DEV,
});

export const persistor = persistStore(store);

// Type definitions for the root state and dispatch function
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
