'use client';

import { Provider } from 'react-redux';
import { store } from '../features/store/store';
import type { ReactNode } from 'react';
import AuthInitializer from './AuthInitializer';

export default function ProviderWrapper({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <AuthInitializer />
      {children}
    </Provider>
  );
}