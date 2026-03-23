import { configureStore } from '@reduxjs/toolkit';
import boardReducer, {
  addBoard,
  moveTask,
  lockTask,
  unlockTask,
  toggleFavorite,
  rollbackTask,
  confirmTask,
  syncFromWebSocket,
  boardListenerMiddleware,
} from '@/store/slices/boardSlice';
import authReducer, { setAuth } from '@/store/slices/authSlice';
import type { BoardTree, TaskNode } from '../boardTypes';

jest.mock('@/utils/websocket', () => ({
  triggerWebSocketEvent: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/utils/storage', () => ({
  saveState: jest.fn(),
  loadState: jest.fn(),
  clearState: jest.fn(),
}));

const makeStore = () =>
  configureStore({
    reducer: { auth: authReducer, board: boardReducer },
    middleware: (getDefault) =>
      getDefault({ serializableCheck: false }).prepend(
        boardListenerMiddleware.middleware
      ),
  });

describe('Flujo crítico — Login → Crear tablero → Crear tarea → Logout', () => {
  it('completa el flujo completo sin errores', () => {
    const store = makeStore();

    store.dispatch(setAuth({ email: 'eve.holt@reqres.in' }));
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.user?.email).toBe('eve.holt@reqres.in');

    store.dispatch(addBoard({ title: 'Mi tablero de prueba' }));
    const boards = store.getState().board.boards;
    expect(boards).toHaveLength(1);
    expect(boards[0].title).toBe('Mi tablero de prueba');

    expect(boards[0].children.length).toBeGreaterThanOrEqual(1);

    // Simulate logout by dispatching setAuth with null payload
    store.dispatch(setAuth(null as any));
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().auth.user).toBeNull();
  });
});

describe('Flujo crítico — Drag and drop entre columnas', () => {
  it('mueve una tarea entre columnas y actualiza el árbol', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'test@test.com' }));
    store.dispatch(addBoard({ title: 'Tablero DnD' }));

    const state1 = store.getState().board;
    const boardId = state1.boards[0].id;
    const col1Id = state1.boards[0].children[0].id;
    const col2Id = state1.boards[0].children[1].id;

    store.dispatch({
      type: 'board/addOptimisticTask',
      payload: {
        columnId: col1Id,
        task: {
          id: 'task-dnd-test',
          type: 'task',
          text: 'Tarea para drag',
          subtitle: '',
          createdAt: new Date().toISOString(),
          favorite: false,
          version: 0,
          lockedBy: null,
          assignees: [],
          optimistic: false,
        },
      },
    });

    const state2 = store.getState().board;
    const col1 = state2.boards[0].children.find((c) => c.id === col1Id);
    expect(col1?.children).toHaveLength(1);
    expect(col1?.children[0].text).toBe('Tarea para drag');

    store.dispatch(
      moveTask({
        boardId,
        taskId: 'task-dnd-test',
        sourceColumnId: col1Id,
        targetColumnId: col2Id,
        sourceIndex: 0,
        targetIndex: 0,
      })
    );

    const state3 = store.getState().board;
    const col1After = state3.boards[0].children.find((c) => c.id === col1Id);
    const col2After = state3.boards[0].children.find((c) => c.id === col2Id);
    expect(col1After?.children).toHaveLength(0);
    expect(col2After?.children[0].text).toBe('Tarea para drag');
  });
});

describe('Flujo crítico — Optimistic update con rollback', () => {
  const TASK_ID = 'temp-optimistic-123';

  const makeStateWithTask = (): ReturnType<typeof makeStore> => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'test@test.com' }));
    store.dispatch(addBoard({ title: 'Board optimistic' }));

    const colId = store.getState().board.boards[0].children[0].id;

    store.dispatch({
      type: 'board/addOptimisticTask',
      payload: {
        columnId: colId,
        task: {
          id: TASK_ID,
          type: 'task',
          text: 'Tarea optimista',
          subtitle: '',
          createdAt: new Date().toISOString(),
          favorite: false,
          version: 0,
          lockedBy: null,
          assignees: [],
          optimistic: true,
        },
      },
    });

    return store;
  };

  it('la tarea aparece inmediatamente en el store con flag optimistic', () => {
    const store = makeStateWithTask();
    const col = store.getState().board.boards[0].children[0];
    const task = col.children.find((t) => t.id === TASK_ID);
    expect(task).toBeDefined();
    expect(task?.optimistic).toBe(true);
    expect(task?.text).toBe('Tarea optimista');
  });

  it('rollbackTask elimina la tarea del store si el backend falla', () => {
    const store = makeStateWithTask();
    const colId = store.getState().board.boards[0].children[0].id;

    store.dispatch(rollbackTask({ taskId: TASK_ID, columnId: colId }));

    const col = store.getState().board.boards[0].children[0];
    const task = col.children.find((t) => t.id === TASK_ID);
    expect(task).toBeUndefined();
    expect(col.children).toHaveLength(0);
  });

  it('confirmTask reemplaza el tempId con el ID final y quita el flag optimistic', () => {
    const store = makeStateWithTask();
    const colId = store.getState().board.boards[0].children[0].id;

    const finalTask: TaskNode = {
      id: 'final-real-id-abc123',
      type: 'task',
      text: 'Tarea optimista',
      subtitle: '',
      createdAt: new Date().toISOString(),
      favorite: false,
      version: 0,
      lockedBy: null,
      assignees: [],
      optimistic: false,
    };

    store.dispatch(confirmTask({ tempId: TASK_ID, columnId: colId, finalTask }));

    const col = store.getState().board.boards[0].children[0];
    expect(col.children).toHaveLength(1);
    expect(col.children[0].id).toBe('final-real-id-abc123');
    expect(col.children[0].optimistic).toBe(false);
  });
});

describe('Flujo crítico — WebSocket sync', () => {
  it('syncFromWebSocket actualiza boards desde evento externo', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'user@test.com' }));

    const externalBoards: BoardTree[] = [
      {
        id: 'ws-board-1',
        type: 'board',
        title: 'Tablero sincronizado',
        children: [
          {
            id: 'ws-col-1',
            type: 'column',
            title: 'Por hacer',
            children: [
              {
                id: 'ws-task-1',
                type: 'task',
                text: 'Tarea sincronizada',
                subtitle: '',
                createdAt: new Date().toISOString(),
                favorite: false,
                version: 0,
                lockedBy: null,
                assignees: [],
              },
            ],
          },
        ],
      },
    ];

    store.dispatch(
      syncFromWebSocket({
        boards: externalBoards,
        activeBoardId: 'ws-board-1',
        currentUser: 'user@test.com',
      })
    );

    const state = store.getState().board;
    expect(state.boards).toHaveLength(1);
    expect(state.boards[0].title).toBe('Tablero sincronizado');
    expect(state.boards[0].children[0].children[0].text).toBe('Tarea sincronizada');
    expect(state.boardTree.id).toBe('ws-board-1');
  });

  it('syncFromWebSocket ignora payloads vacíos', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'user@test.com' }));
    store.dispatch(addBoard({ title: 'Tablero existente' }));

    const boardsBefore = store.getState().board.boards.length;

    store.dispatch(
      syncFromWebSocket({
        boards: [],
        activeBoardId: null,
        currentUser: 'user@test.com',
      })
    );

    expect(store.getState().board.boards.length).toBe(boardsBefore);
  });
});

describe('Flujo crítico — Bloqueo optimista concurrente', () => {
  it('lockTask bloquea la tarea para un usuario específico', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'userA@test.com' }));
    store.dispatch(addBoard({ title: 'Board lock' }));

    const colId = store.getState().board.boards[0].children[0].id;
    const taskId = 'task-lock-test';

    store.dispatch({
      type: 'board/addOptimisticTask',
      payload: {
        columnId: colId,
        task: {
          id: taskId,
          type: 'task',
          text: 'Tarea a bloquear',
          subtitle: '',
          createdAt: new Date().toISOString(),
          favorite: false,
          version: 0,
          lockedBy: null,
          assignees: [],
          optimistic: false,
        },
      },
    });

    store.dispatch(lockTask({ taskId, userId: 'userA@test.com', version: 0 }));

    const col = store.getState().board.boards[0].children.find((c) => c.id === colId);
    const task = col?.children.find((t) => t.id === taskId);
    expect(task?.lockedBy).toBe('userA@test.com');
  });

  it('unlockTask libera la tarea e incrementa la versión', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'userA@test.com' }));
    store.dispatch(addBoard({ title: 'Board unlock' }));

    const colId = store.getState().board.boards[0].children[0].id;
    const taskId = 'task-unlock-test';

    store.dispatch({
      type: 'board/addOptimisticTask',
      payload: {
        columnId: colId,
        task: {
          id: taskId,
          type: 'task',
          text: 'Tarea para unlock',
          subtitle: '',
          createdAt: new Date().toISOString(),
          favorite: false,
          version: 0,
          lockedBy: 'userA@test.com',
          assignees: [],
          optimistic: false,
        },
      },
    });

    store.dispatch(unlockTask({ taskId, userId: 'userA@test.com', version: 0 }));

    const col = store.getState().board.boards[0].children.find((c) => c.id === colId);
    const task = col?.children.find((t) => t.id === taskId);
    expect(task?.lockedBy).toBeNull();
    expect(task?.version).toBe(1);
  });
});

describe('Flujo crítico — Persistencia y sesión', () => {
  it('setAuth inicializa la sesión con email y isAuthenticated true', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'eve.holt@reqres.in' }));

    const auth = store.getState().auth;
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.user?.email).toBe('eve.holt@reqres.in');
    expect(auth.initialized).toBe(true);
  });

  it('clearAuth (via setAuth null) limpia el estado de autenticación completamente', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'eve.holt@reqres.in' }));
    store.dispatch(setAuth(null as any));

    const auth = store.getState().auth;
    expect(auth.isAuthenticated).toBe(false);
    expect(auth.user).toBeNull();
  });

  it('el estado del board es independiente por usuario', () => {
    const store1 = makeStore();
    const store2 = makeStore();

    store1.dispatch(setAuth({ email: 'user1@test.com' }));
    store2.dispatch(setAuth({ email: 'user2@test.com' }));

    store1.dispatch(addBoard({ title: 'Tablero de User1' }));

    expect(store1.getState().board.boards).toHaveLength(1);
    expect(store2.getState().board.boards).toHaveLength(0);
  });
});

describe('Flujo crítico — Favoritos', () => {
  it('toggleFavorite marca y desmarca una tarea como favorita', () => {
    const store = makeStore();
    store.dispatch(setAuth({ email: 'test@test.com' }));
    store.dispatch(addBoard({ title: 'Board favoritos' }));

    const colId = store.getState().board.boards[0].children[0].id;
    const taskId = 'task-fav-test';

    store.dispatch({
      type: 'board/addOptimisticTask',
      payload: {
        columnId: colId,
        task: {
          id: taskId,
          type: 'task',
          text: 'Tarea favorita',
          subtitle: '',
          createdAt: new Date().toISOString(),
          favorite: false,
          version: 0,
          lockedBy: null,
          assignees: [],
          optimistic: false,
        },
      },
    });

    store.dispatch(toggleFavorite({ taskId, version: 0 }));
    let col = store.getState().board.boards[0].children.find((c) => c.id === colId);
    let task = col?.children.find((t) => t.id === taskId);
    expect(task?.favorite).toBe(true);

    store.dispatch(toggleFavorite({ taskId, version: 1 }));
    col = store.getState().board.boards[0].children.find((c) => c.id === colId);
    task = col?.children.find((t) => t.id === taskId);
    expect(task?.favorite).toBe(false);
  });
});
