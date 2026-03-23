'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/store';
import { initBoardAsync } from '@/store/slices/boardSlice';
import type { WebSocketPayload } from '@/utils/websocket';
import type { Channel } from 'pusher-js';

export type WebSocketEvent =
  | 'board-updated'
  | 'task-added'
  | 'task-moved'
  | 'task-updated'
  | 'task-deleted'
  | 'board-added'
  | 'board-deleted';

const SESSION_ID = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

if (typeof window !== 'undefined') {
  (window as any).__tasklySessionId = SESSION_ID;
}

export function useWebSocket() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const channelRef = useRef<Channel | null>(null);
  const subscribedRef = useRef(false);

  const handleEvent = useCallback(
    (event: WebSocketEvent, payload: WebSocketPayload) => {
      if (!user?.email) return;

      console.log(`[WS] Evento recibido: ${event}`, payload);

      if (payload.sessionId === SESSION_ID) {
        console.log('[WS] Misma pestaña — ignorado');
        return;
      }

      if (payload.userId !== user.email) {
        console.log(`[WS] Evento de otro usuario (${payload.userId}) — ignorado`);
        return;
      }

      console.log(`[WS] Aplicando cambio — evento: ${event}`);

      if (payload.boardState && (payload.boardState.boards as unknown[]).length > 0) {
        import('@/store/slices/boardSlice').then(() => {
          import('@/store').then(({ store }) => {
            store.dispatch({
              type: 'board/syncFromWebSocket',
              payload: {
                boards: payload.boardState!.boards,
                activeBoardId: payload.boardState!.activeBoardId,
                currentUser: payload.boardState!.currentUser,
              },
            });
          });
        });
      } else {
        dispatch(initBoardAsync(user.email));
      }
    },
    [dispatch, user?.email]
  );

  useEffect(() => {
    if (!user?.email) return;
    if (subscribedRef.current) return;

    let cleanup: (() => void) | null = null;

    const initPusher = async () => {
      const { getPusherClient } = await import('@/lib/pusher');
      const pusher = getPusherClient();
      const channelName = 'taskly-global';

      if (pusher.channel(channelName)) {
        console.log('[WS] Canal ya suscrito — reutilizando');
        channelRef.current = pusher.channel(channelName) as Channel;
        subscribedRef.current = true;
        return;
      }

      const channel = pusher.subscribe(channelName);
      channelRef.current = channel;
      subscribedRef.current = true;

      const events: WebSocketEvent[] = [
        'board-updated', 'task-added', 'task-moved',
        'task-updated', 'task-deleted', 'board-added', 'board-deleted',
      ];

      events.forEach((event) => {
        channel.bind(event, (payload: WebSocketPayload) => {
          handleEvent(event, payload);
        });
      });

      channel.bind('pusher:subscription_succeeded', () => {
        console.log('[WS] Conectado al canal taskly-global');
      });

      channel.bind('pusher:subscription_error', (error: unknown) => {
        console.error('[WS] Error de suscripción:', error);
      });

      cleanup = () => {
        events.forEach((e) => channel.unbind(e));
        channel.unsubscribe();
        channelRef.current = null;
        subscribedRef.current = false;
      };
    };

    initPusher();
    return () => { cleanup?.(); };
  }, [user?.email, handleEvent]);

  return {
    isConnected: !!channelRef.current,
    sessionId: SESSION_ID,
  };
}
