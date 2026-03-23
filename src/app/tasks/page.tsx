'use client';

import Board from '@/components/Board';
import { useAppSelector } from '@/hooks/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function TasksPage() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    // This will be triggered by the useEffect redirect, but we return null to prevent flashing
    return null;
  }

  return (
    <main>
      <Board />
    </main>
  );
}