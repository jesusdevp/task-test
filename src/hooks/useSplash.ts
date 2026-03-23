import { useEffect, useState } from 'react';

export const SPLASH_EVENT = 'taskly:show-splash';

export function triggerSplash() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SPLASH_EVENT));
  }
}

export function useSplashTrigger(onTrigger: () => void) {
  useEffect(() => {
    const handler = () => onTrigger();
    window.addEventListener(SPLASH_EVENT, handler);
    return () => window.removeEventListener(SPLASH_EVENT, handler);
  }, [onTrigger]);
}
