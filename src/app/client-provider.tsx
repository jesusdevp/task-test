'use client';

import { Provider } from 'react-redux';
import { store } from '@/store';
import type { ReactNode } from 'react';
import AuthInitializer from './AuthInitializer';

export default function ClientProvider({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <AuthInitializer />
      {children}
    </Provider>
  );
}