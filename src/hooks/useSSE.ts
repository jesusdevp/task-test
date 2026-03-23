import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/store';
import { initBoardAsync } from '@/store/slices/boardSlice';

export function useSSE() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!user?.email) return;

    const eventSource = new EventSource('/api/sse');
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'board_updated' && data.userId !== user.email) {
          dispatch(initBoardAsync(user.email));
        }
      } catch {
        // ignore parse errors
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [user?.email, dispatch]);
}
