'use client';

import { useAppSelector } from '@/hooks/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { isAuthenticated, initialized } = useAppSelector((state) => state.auth);
  const router = useRouter();

  useEffect(() => {
    if (!initialized) return;
    if (isAuthenticated) {
      router.replace('/tasks');
    } else {
      router.replace('/login');
    }
  }, [isAuthenticated, initialized, router]);

  return null;
}
