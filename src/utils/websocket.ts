export type WebSocketEventType =
  | 'board-updated'
  | 'task-added'
  | 'task-moved'
  | 'task-updated'
  | 'task-deleted'
  | 'board-added'
  | 'board-deleted';

export interface WebSocketPayload {
  userId: string;
  sessionId: string;
  boardId?: string;
  taskId?: string;
  timestamp: number;
  boardState?: {
    boards: unknown[];
    activeBoardId: string | null;
    currentUser: string;
  };
}

interface TriggerEventParams {
  event: WebSocketEventType;
  userId: string;
  sessionId: string;
  boardId?: string;
  taskId?: string;
  boardState?: WebSocketPayload['boardState'];
}

export async function triggerWebSocketEvent({
  event,
  userId,
  sessionId,
  boardId,
  taskId,
  boardState,
}: TriggerEventParams): Promise<void> {
  try {
    const response = await fetch('/api/pusher/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'taskly-global',
        event,
        data: {
          userId,
          sessionId,
          boardId,
          taskId,
          timestamp: Date.now(),
          boardState,
        },
      }),
    });

    if (!response.ok) {
      console.warn(`[WS] Trigger falló con status ${response.status}`);
    }
  } catch (error) {
    console.warn('[WS] Error al disparar evento:', error);
  }
}
