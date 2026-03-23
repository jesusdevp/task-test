'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useAppDispatch } from '@/hooks/store';
import { setAuth } from '@/store/slices/authSlice';
import { useSplashTrigger } from '@/hooks/useSplash';

const SplashScreen = dynamic(
  () => import('@/components/SplashScreen'),
  { ssr: false }
);

const MIN_SPLASH_MS = 1800;
const LOGOUT_SPLASH_MS = 1200;

let globalInitialized = false;

export default function AppInitializer({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const [ready, setReady] = useState(globalInitialized);
  const [fading, setFading] = useState(false);
  const [showingSplash, setShowingSplash] = useState(false);
  const initRan = useRef(false);

  useEffect(() => {
    if (initRan.current || globalInitialized) {
      setReady(true);
      return;
    }
    initRan.current = true;

    const start = Date.now();
    const token = localStorage.getItem('authToken');
    const email = localStorage.getItem('userEmail');

    if (token && email) {
      dispatch(setAuth({ email }));
    } else {
      dispatch(setAuth(null));
    }

    const elapsed = Date.now() - start;
    const wait = Math.max(0, MIN_SPLASH_MS - elapsed);

    const t1 = setTimeout(() => {
      setFading(true);
      const t2 = setTimeout(() => {
        setReady(true);
        setFading(false);
        globalInitialized = true;
      }, 380);
      return () => clearTimeout(t2);
    }, wait);

    return () => clearTimeout(t1);
  }, [dispatch]);

  const handleSplashTrigger = useCallback(() => {
    setShowingSplash(true);
    setFading(false);
    const t1 = setTimeout(() => {
      setFading(true);
      const t2 = setTimeout(() => {
        setShowingSplash(false);
        setFading(false);
      }, 380);
      return () => clearTimeout(t2);
    }, LOGOUT_SPLASH_MS);
    return () => clearTimeout(t1);
  }, []);

  useSplashTrigger(handleSplashTrigger);

  if (!ready || showingSplash) {
    return <SplashScreen fading={fading} />;
  }

  return <>{children}</>;
}
