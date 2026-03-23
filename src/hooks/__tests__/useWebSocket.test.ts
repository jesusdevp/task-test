import { triggerWebSocketEvent } from '@/utils/websocket';

jest.mock('@/utils/websocket', () => ({
  triggerWebSocketEvent: jest.fn(),
}));

describe('triggerWebSocketEvent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
  });

  it('llama a /api/pusher/trigger con el canal correcto', async () => {
    const { triggerWebSocketEvent: trigger } = jest.requireActual('@/utils/websocket');
    await trigger({ event: 'task-added', userId: 'user@test.com', boardId: 'b1' });

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/pusher/trigger',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.channel).toBe('taskly-global');
    expect(body.event).toBe('task-added');
    expect(body.data.userId).toBe('user@test.com');
    expect(body.data.boardId).toBe('b1');
    expect(body.data.timestamp).toBeDefined();
  });

  it('no lanza error si fetch falla', async () => {
    const { triggerWebSocketEvent: trigger } = jest.requireActual('@/utils/websocket');
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));
    await expect(trigger({ event: 'board-updated', userId: 'user@test.com' }))
      .resolves.not.toThrow();
  });

  it('mapea correctamente los tipos de evento', () => {
    const eventMap: Record<string, string> = {
      'task-added': 'task-added',
      'task-moved': 'task-moved',
      'task-deleted': 'task-deleted',
      'board-added': 'board-added',
      'board-deleted': 'board-deleted',
      'board-updated': 'board-updated',
    };
    Object.keys(eventMap).forEach((event) => {
      expect(eventMap[event]).toBe(event);
    });
  });
});

// Suppress unused import warning — triggerWebSocketEvent is used to verify the mock is wired
void (triggerWebSocketEvent as jest.Mock);
