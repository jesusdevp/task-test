'use client';

import { useAppSelector } from '@/hooks/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { isAuthenticated, initialized } = useAppSelector((state) => state.auth);
  const router = useRouter();

  if (!initialized) {
    return null;
  }

  console.log({ isAuthenticated, initialized });

  useEffect(() => {

    if (isAuthenticated) {
      router.replace('/tasks');
    }
  }, [isAuthenticated, router]);

  return null;
}