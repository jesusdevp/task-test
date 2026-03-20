'use client';

import { TaskBoard } from '@/features/tasks/TaskBoard';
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
      <h1>Tasks Board</h1>
      <TaskBoard />
    </main>
  );
}