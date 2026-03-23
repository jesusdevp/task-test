import { createSlice, createAsyncThunk, createListenerMiddleware, PayloadAction } from '@reduxjs/toolkit';
import CryptoJS from 'crypto-js';
import { loadState, saveState } from '@/utils/storage';
import { triggerWebSocketEvent } from '@/utils/websocket';
import type { RootState } from '@/store';

const getSessionId = (): string => {
  if (typeof window === 'undefined') return 'server';
  if (!(window as any).__tasklySessionId) {
    (window as any).__tasklySessionId =
      `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
  return (window as any).__tasklySessionId;
};

// ================================
// TYPES
// ================================
export interface TaskNode {
  id: string;
  type: 'task';
  text: string;
  subtitle: string;
  createdAt: string;
  favorite?: boolean;
  version: number;
  lockedBy: string | null;
  assignees?: Array<{ url?: string; initials?: string }>;
  optimistic?: boolean;
}

export interface ColumnNode {
  id: string;
  type: 'column';
  title: string;
  children: TaskNode[];
}

export interface BoardTree {
  id: string;
  type: 'board';
  title: string;
  collapsed?: boolean;
  children: ColumnNode[];
}

export interface BoardState {
  boards: BoardTree[];
  activeBoardId: string | null;
  boardTree: BoardTree;
  currentUser: string;
  loading: boolean;
  error: string | null;
}

// ================================
// HELPERS
// ================================
const validateTaskName = (name: string): boolean => {
  const pattern = /^[a-zA-Z0-9\s\-_@.!#$%^&*()]+$/;
  return pattern.test(name);
};

const generateTaskId = (user: string): string => {
  const date = new Date().toISOString();
  const hash = CryptoJS.SHA256(date + user).toString(CryptoJS.enc.Hex);
  return `${date}-${user}-${hash.substring(0, 8)}`;
};

const syncBoardTreeToBoards = (state: BoardState) => {
  const idx = state.boards.findIndex((b) => b.id === state.activeBoardId);
  if (idx !== -1) {
    state.boards[idx] = { ...state.boardTree };
  }
};

export const createDefaultBoard = (title: string): BoardTree => ({
  id: `board-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  type: 'board',
  title,
  children: [
    { id: `col-${Date.now()}-1`, type: 'column', title: 'Por hacer', children: [] },
    { id: `col-${Date.now()}-2`, type: 'column', title: 'En progreso', children: [] },
    { id: `col-${Date.now()}-3`, type: 'column', title: 'Completadas', children: [] },
  ],
});

// ================================
// ASYNC THUNKS
// ================================

export const validateTaskNameAsync = createAsyncThunk(
  'board/validateTaskName',
  async (taskName: string, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/tasks/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskName }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        return rejectWithValue(errorData.error || 'Validation failed');
      }
      return await response.json();
    } catch {
      return rejectWithValue('Network error');
    }
  }
);

export const addTaskAsync = createAsyncThunk(
  'board/addTaskAsync',
  async (
    payload: { columnId: string; taskName: string; subtitle?: string },
    { getState, dispatch, rejectWithValue }
  ) => {
    const { columnId, taskName, subtitle } = payload;
    const state = getState() as { board: BoardState; auth: { user: { email: string } | null } };
    const boardState = state.board;

    const targetColumn = boardState.boardTree.children.find((c) => c.id === columnId);
    if (!targetColumn) {
      return rejectWithValue('Columna no encontrada');
    }

    const duplicate = targetColumn.children.some(
      (t) => t.text.toLowerCase() === taskName.toLowerCase()
    );
    if (duplicate) {
      return rejectWithValue(`Ya existe una tarea llamada "${taskName}"`);
    }

    const userId = state.auth?.user?.email ?? boardState.currentUser;
    const date = new Date().toISOString();
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const optimisticTask: TaskNode = {
      id: tempId,
      type: 'task',
      text: taskName,
      subtitle: subtitle || '',
      createdAt: date,
      favorite: false,
      version: 0,
      lockedBy: null,
      assignees: [],
      optimistic: true,
    };

    dispatch({ type: 'board/addOptimisticTask', payload: { columnId, task: optimisticTask } });

    try {
      const response = await fetch('/api/tasks/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskName }),
      });

      const data = await response.json();

      if (!response.ok || !data.valid) {
        dispatch({ type: 'board/rollbackTask', payload: { taskId: tempId, columnId } });
        return rejectWithValue(data.error || 'Nombre de tarea inválido');
      }

      const hash = CryptoJS.SHA256(date + userId).toString(CryptoJS.enc.Hex);
      const finalId = `${date}-${userId}-${hash.substring(0, 8)}`;

      const finalTask: TaskNode = {
        ...optimisticTask,
        id: finalId,
        optimistic: false,
      };

      dispatch({ type: 'board/confirmTask', payload: { tempId, columnId, finalTask } });

      return { columnId, task: finalTask };

    } catch {
      dispatch({ type: 'board/rollbackTask', payload: { taskId: tempId, columnId } });
      return rejectWithValue('Error al validar la tarea con el servidor');
    }
  }
);

export const initBoardAsync = createAsyncThunk(
  'board/initBoard',
  async (userId: string, { rejectWithValue }) => {
    try {
      const savedState = loadState(userId);
      return savedState ?? null;
    } catch {
      return rejectWithValue('Failed to load board data');
    }
  }
);

// ================================
// INITIAL STATE
// ================================
const defaultBoardTree: BoardTree = {
  id: 'empty',
  type: 'board',
  title: '',
  children: [],
};

const initialState: BoardState = {
  boards: [],
  activeBoardId: null,
  boardTree: defaultBoardTree,
  currentUser: 'demo-user',
  loading: false,
  error: null,
};

// ================================
// SLICE
// ================================
const boardSlice = createSlice({
  name: 'board',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    clearBoardError: (state) => {
      state.error = null;
    },

    addColumn: (state, action: PayloadAction<{ boardId?: string; title: string }>) => {
      const { boardId, title } = action.payload;
      const newColumn: ColumnNode = {
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'column',
        title,
        children: [],
      };
      if (boardId) {
        const board = state.boards.find((b) => b.id === boardId);
        if (board) board.children.push(newColumn);
        if (state.activeBoardId === boardId) state.boardTree.children.push(newColumn);
        const idx = state.boards.findIndex((b) => b.id === boardId);
        if (idx !== -1) state.boards[idx] = boardId === state.activeBoardId ? state.boardTree : state.boards[idx];
      } else {
        state.boardTree.children = [...state.boardTree.children, newColumn];
        syncBoardTreeToBoards(state);
      }
    },

    removeColumn: (state, action: PayloadAction<{ columnId: string }>) => {
      const { columnId } = action.payload;
      state.boardTree.children = state.boardTree.children.filter((col) => col.id !== columnId);
      syncBoardTreeToBoards(state);
    },

    addTask: (state, action: PayloadAction<{ columnId: string; taskName: string; subtitle?: string }>) => {
      const { columnId, taskName, subtitle } = action.payload;

      if (!validateTaskName(taskName)) {
        state.error = 'El nombre de la tarea contiene caracteres no permitidos';
        return;
      }

      // Search boardTree first, then boards[] as fallback
      let targetColumn: ColumnNode | undefined;
      let ownerBoardId: string | null = state.activeBoardId;

      targetColumn = state.boardTree.children.find((c) => c.id === columnId);

      if (!targetColumn) {
        for (const board of state.boards) {
          const col = board.children.find((c) => c.id === columnId);
          if (col) {
            targetColumn = col;
            ownerBoardId = board.id;
            break;
          }
        }
      }

      if (!targetColumn) return;

      const duplicateTask = targetColumn.children.find(
        (t) => t.text.toLowerCase() === taskName.toLowerCase()
      );
      if (duplicateTask) {
        state.error = `Ya existe una tarea llamada "${duplicateTask.text}" en esta columna`;
        return;
      }

      state.error = null;

      const taskId = generateTaskId(state.currentUser);
      const newTask: TaskNode = {
        id: taskId,
        type: 'task',
        text: taskName,
        subtitle: subtitle || '',
        createdAt: new Date().toISOString(),
        favorite: false,
        version: 0,
        lockedBy: null,
        assignees: [],
      };

      targetColumn.children.push(newTask);

      // Sync: if owner board is the active one, syncBoardTreeToBoards covers it.
      // Otherwise the mutation is already in boards[] via Immer proxy.
      if (ownerBoardId === state.activeBoardId) {
        syncBoardTreeToBoards(state);
      }
    },

    editTask: (
      state,
      action: PayloadAction<{ taskId: string; newText: string; userId: string; version: number }>
    ) => {
      const { taskId, newText, userId, version } = action.payload;
      if (!validateTaskName(newText)) {
        state.error = 'El nombre de la tarea contiene caracteres no permitidos';
        return;
      }
      state.boardTree.children = state.boardTree.children.map((column) => {
        const taskIndex = column.children.findIndex((t) => t.id === taskId);
        if (taskIndex !== -1) {
          const task = column.children[taskIndex];
          if (task.version !== version) {
            console.warn(`Conflicto de versión en tarea ${taskId}`);
            return column;
          }
          if (task.lockedBy && task.lockedBy !== userId) {
            console.warn(`Tarea ${taskId} bloqueada por ${task.lockedBy}`);
            return column;
          }
          return {
            ...column,
            children: [
              ...column.children.slice(0, taskIndex),
              { ...task, text: newText, version: task.version + 1, lockedBy: null },
              ...column.children.slice(taskIndex + 1),
            ],
          };
        }
        return column;
      });
      syncBoardTreeToBoards(state);
    },

    editSubtitle: (
      state,
      action: PayloadAction<{ taskId: string; subtitle: string; version: number }>
    ) => {
      const { taskId, subtitle, version } = action.payload;
      for (const column of state.boardTree.children) {
        const task = column.children.find((t) => t.id === taskId);
        if (task) {
          if (task.version !== version) return;
          task.subtitle = subtitle;
          task.version += 1;
          break;
        }
      }
      syncBoardTreeToBoards(state);
    },

    removeTask: (state, action: PayloadAction<{ taskId: string }>) => {
      const { taskId } = action.payload;
      state.boardTree.children = state.boardTree.children.map((column) => ({
        ...column,
        children: column.children.filter((task) => task.id !== taskId),
      }));
      syncBoardTreeToBoards(state);
    },

    moveTask: (
      state,
      action: PayloadAction<{
        boardId?: string;
        taskId: string;
        sourceColumnId: string;
        targetColumnId: string;
        sourceIndex: number;
        targetIndex: number;
      }>
    ) => {
      const { boardId, sourceColumnId, targetColumnId, sourceIndex, targetIndex } = action.payload;
      const targetBoardId = boardId ?? state.activeBoardId;
      const board = targetBoardId ? state.boards.find((b) => b.id === targetBoardId) : null;

      if (board) {
        const sourceColumn = board.children.find((c) => c.id === sourceColumnId);
        const targetColumn = board.children.find((c) => c.id === targetColumnId);
        if (!sourceColumn || !targetColumn) return;
        const [removed] = sourceColumn.children.splice(sourceIndex, 1);
        targetColumn.children.splice(targetIndex, 0, removed);
        if (state.activeBoardId === board.id) {
          state.boardTree = board;
        }
      } else {
        // Fallback: operate on boardTree (backwards compat when boards[] is empty)
        const sourceColumn = state.boardTree.children.find((c) => c.id === sourceColumnId);
        const targetColumn = state.boardTree.children.find((c) => c.id === targetColumnId);
        if (!sourceColumn || !targetColumn) return;
        const [removed] = sourceColumn.children.splice(sourceIndex, 1);
        targetColumn.children.splice(targetIndex, 0, removed);
        syncBoardTreeToBoards(state);
      }
    },

    reorderTask: (
      state,
      action: PayloadAction<{
        boardId?: string;
        columnId: string;
        sourceIndex: number;
        targetIndex: number;
      }>
    ) => {
      const { boardId, columnId, sourceIndex, targetIndex } = action.payload;
      const targetBoardId = boardId ?? state.activeBoardId;
      const board = targetBoardId ? state.boards.find((b) => b.id === targetBoardId) : null;

      if (board) {
        const column = board.children.find((c) => c.id === columnId);
        if (!column) return;
        const [removed] = column.children.splice(sourceIndex, 1);
        column.children.splice(targetIndex, 0, removed);
        if (state.activeBoardId === board.id) {
          state.boardTree = board;
        }
      } else {
        // Fallback: operate on boardTree (backwards compat when boards[] is empty)
        const column = state.boardTree.children.find((c) => c.id === columnId);
        if (!column) return;
        const [removed] = column.children.splice(sourceIndex, 1);
        column.children.splice(targetIndex, 0, removed);
        syncBoardTreeToBoards(state);
      }
    },

    renameBoard: (state, action: PayloadAction<{ boardId: string; title: string }>) => {
      const { boardId } = action.payload;
      const title = action.payload.title.trim();
      const duplicate = state.boards.some(
        (b) => b.title.toLowerCase() === title.toLowerCase() && b.id !== boardId
      );
      if (duplicate) {
        state.error = `Ya existe un tablero llamado "${title}"`;
        return;
      }
      state.error = null;
      const board = state.boards.find((b) => b.id === boardId);
      if (board) board.title = title;
      if (state.activeBoardId === boardId) state.boardTree.title = title;
      syncBoardTreeToBoards(state);
    },

    toggleBoardCollapsed: (state, action: PayloadAction<string>) => {
      const board = state.boards.find((b) => b.id === action.payload);
      if (board) board.collapsed = !board.collapsed;
      if (state.activeBoardId === action.payload) {
        state.boardTree.collapsed = !state.boardTree.collapsed;
      }
    },

    deleteBoard: (state, action: PayloadAction<string>) => {
      const boardId = action.payload;
      state.boards = state.boards.filter((b) => b.id !== boardId);
      if (state.activeBoardId === boardId) {
        const next = state.boards[0] ?? null;
        if (next) {
          state.activeBoardId = next.id;
          state.boardTree = next;
        } else {
          state.activeBoardId = null;
        }
      }
    },

    reorderBoards: (state, action: PayloadAction<{ sourceIndex: number; destinationIndex: number }>) => {
      const { sourceIndex, destinationIndex } = action.payload;
      const reordered = [...state.boards];
      const [removed] = reordered.splice(sourceIndex, 1);
      reordered.splice(destinationIndex, 0, removed);
      state.boards = reordered;
    },

    setCurrentUser: (state, action: PayloadAction<string>) => {
      state.currentUser = action.payload;
    },

    lockTask: (
      state,
      action: PayloadAction<{ taskId: string; userId: string; version: number }>
    ) => {
      const { taskId, userId, version } = action.payload;
      for (const column of state.boardTree.children) {
        const task = column.children.find((t) => t.id === taskId);
        if (task) {
          if (task.version !== version) {
            console.warn(`Conflicto de versión en tarea ${taskId}. Esperada: ${task.version}, recibida: ${version}`);
            return;
          }
          if (task.lockedBy && task.lockedBy !== userId) {
            console.warn(`Tarea ${taskId} bloqueada por ${task.lockedBy}`);
            return;
          }
          task.lockedBy = userId;
          task.version += 1;
          syncBoardTreeToBoards(state);
          return;
        }
      }
    },

    unlockTask: (
      state,
      action: PayloadAction<{ taskId: string; userId: string; version: number }>
    ) => {
      const { taskId, userId, version } = action.payload;
      for (const column of state.boardTree.children) {
        const task = column.children.find((t) => t.id === taskId);
        if (task) {
          if (task.version !== version) {
            console.warn(`Conflicto de versión en tarea ${taskId}. Esperada: ${task.version}, recibida: ${version}`);
            return;
          }
          if (task.lockedBy !== userId) {
            console.warn(`Solo ${task.lockedBy} puede desbloquear la tarea ${taskId}`);
            return;
          }
          task.lockedBy = null;
          task.version += 1;
          syncBoardTreeToBoards(state);
          return;
        }
      }
    },

    forceUnlockTask: (state, action: PayloadAction<{ taskId: string }>) => {
      const { taskId } = action.payload;
      for (const column of state.boardTree.children) {
        const task = column.children.find((t) => t.id === taskId);
        if (task) {
          task.lockedBy = null;
          task.version += 1;
          break;
        }
      }
      syncBoardTreeToBoards(state);
    },

    // version is optional for backwards compat with existing tests
    toggleFavorite: (state, action: PayloadAction<{ taskId: string; version?: number }>) => {
      const { taskId } = action.payload;
      state.boardTree.children = state.boardTree.children.map((column) => ({
        ...column,
        children: column.children.map((task) =>
          task.id === taskId ? { ...task, favorite: !task.favorite } : task
        ),
      }));
      syncBoardTreeToBoards(state);
    },

    addBoard: (state, action: PayloadAction<{ title: string }>) => {
      const title = action.payload.title.trim();
      const duplicate = state.boards.some(
        (b) => b.title.toLowerCase() === title.toLowerCase()
      );
      if (duplicate) {
        state.error = `Ya existe un tablero llamado "${title}"`;
        return;
      }
      state.error = null;
      const newBoard = createDefaultBoard(title);
      state.boards.push(newBoard);
      state.activeBoardId = newBoard.id;
      state.boardTree = newBoard;
    },

    setActiveBoard: (state, action: PayloadAction<string>) => {
      const board = state.boards.find((b) => b.id === action.payload);
      if (board) {
        const currentIdx = state.boards.findIndex((b) => b.id === state.activeBoardId);
        if (currentIdx !== -1) state.boards[currentIdx] = state.boardTree;
        state.activeBoardId = board.id;
        state.boardTree = board;
      }
    },

    addOptimisticTask: (
      state,
      action: PayloadAction<{ columnId: string; task: TaskNode }>
    ) => {
      const { columnId, task } = action.payload;
      const column = state.boardTree.children.find((c) => c.id === columnId);
      if (column) {
        column.children.push(task);
        syncBoardTreeToBoards(state);
      }
    },

    rollbackTask: (state, action: PayloadAction<{ taskId: string; columnId: string }>) => {
      const { taskId, columnId } = action.payload;
      for (const board of state.boards) {
        const column = board.children.find((c) => c.id === columnId);
        if (column) {
          column.children = column.children.filter((t) => t.id !== taskId);
        }
      }
      const column = state.boardTree.children.find((c) => c.id === columnId);
      if (column) {
        column.children = column.children.filter((t) => t.id !== taskId);
      }
      syncBoardTreeToBoards(state);
    },

    confirmTask: (
      state,
      action: PayloadAction<{ tempId: string; columnId: string; finalTask: TaskNode }>
    ) => {
      const { tempId, columnId, finalTask } = action.payload;
      for (const board of state.boards) {
        const column = board.children.find((c) => c.id === columnId);
        if (column) {
          const idx = column.children.findIndex((t) => t.id === tempId);
          if (idx !== -1) column.children[idx] = finalTask;
        }
      }
      const column = state.boardTree.children.find((c) => c.id === columnId);
      if (column) {
        const idx = column.children.findIndex((t) => t.id === tempId);
        if (idx !== -1) column.children[idx] = finalTask;
      }
      syncBoardTreeToBoards(state);
    },

    syncFromWebSocket: (
      state,
      action: PayloadAction<{
        boards: BoardTree[];
        activeBoardId: string | null;
        currentUser: string;
      }>
    ) => {
      const { boards, activeBoardId, currentUser } = action.payload;
      if (!boards || boards.length === 0) return;

      state.boards = boards;
      state.activeBoardId = activeBoardId;
      state.currentUser = currentUser;

      const active = boards.find((b) => b.id === activeBoardId);
      if (active) {
        state.boardTree = active;
      } else if (boards.length > 0) {
        state.boardTree = boards[0];
        state.activeBoardId = boards[0].id;
      }
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(addTaskAsync.pending, (state) => {
        state.error = null;
      })
      .addCase(addTaskAsync.fulfilled, (_state, _action) => {
        // Task already confirmed via confirmTask dispatch within thunk
      })
      .addCase(addTaskAsync.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(initBoardAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initBoardAsync.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload && action.payload.boards && action.payload.boards.length > 0) {
          state.boards = action.payload.boards;
          state.activeBoardId = action.payload.activeBoardId ?? action.payload.boards[0].id;
          state.currentUser = action.payload.currentUser ?? state.currentUser;
          const active = state.boards.find((b) => b.id === state.activeBoardId);
          state.boardTree = active ?? state.boards[0];
        } else {
          state.boards = [];
          state.activeBoardId = null;
        }
      })
      .addCase(initBoardAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setLoading,
  setError,
  clearError,
  clearBoardError,
  addColumn,
  removeColumn,
  addTask,
  editTask,
  editSubtitle,
  removeTask,
  moveTask,
  reorderTask,
  setCurrentUser,
  toggleFavorite,
  lockTask,
  unlockTask,
  forceUnlockTask,
  addBoard,
  setActiveBoard,
  renameBoard,
  toggleBoardCollapsed,
  deleteBoard,
  reorderBoards,
  syncFromWebSocket,
  addOptimisticTask,
  rollbackTask,
  confirmTask,
} = boardSlice.actions;

export default boardSlice.reducer;

// ================================
// LISTENER MIDDLEWARE
// ================================
export const boardListenerMiddleware = createListenerMiddleware();

boardListenerMiddleware.startListening({
  predicate: (action) => {
    if (typeof action.type !== 'string') return false;
    if (!action.type.startsWith('board/')) return false;

    const ignoredSuffixes = [
      '/pending',
      '/rejected',
      'initBoard',
      'clearBoardError',
      'setCurrentUser',
      'syncFromWebSocket',
      'rollbackTask',
      'confirmTask',
      'addOptimisticTask',
    ];
    return !ignoredSuffixes.some((suffix) => action.type.includes(suffix));
  },
  effect: async (action, listenerApi) => {
    const state = listenerApi.getState() as RootState;
    const userId = state.auth?.user?.email;

    if (!userId) return;

    if (state.board.boardTree) {
      saveState(
        {
          boards: state.board.boards,
          activeBoardId: state.board.activeBoardId,
          boardTree: state.board.boardTree,
          currentUser: state.board.currentUser,
        },
        userId
      );
    }

    if (typeof window === 'undefined') return;

    const actionType = action.type as string;
    let wsEvent: import('@/utils/websocket').WebSocketEventType = 'board-updated';

    if (actionType.includes('addTask')) wsEvent = 'task-added';
    else if (actionType.includes('moveTask') || actionType.includes('reorderTask')) wsEvent = 'task-moved';
    else if (actionType.includes('removeTask')) wsEvent = 'task-deleted';
    else if (actionType.includes('addBoard')) wsEvent = 'board-added';
    else if (actionType.includes('deleteBoard')) wsEvent = 'board-deleted';
    else if (actionType.includes('editTask') || actionType.includes('editSubtitle')) wsEvent = 'task-updated';
    else if (actionType.includes('toggleFavorite')) wsEvent = 'task-updated';
    else if (actionType.includes('addColumn') || actionType.includes('removeColumn')) wsEvent = 'board-updated';
    else if (actionType.includes('renameBoard') || actionType.includes('toggleBoardCollapsed')) wsEvent = 'board-updated';

    console.log(`[WS] Disparando evento: ${wsEvent} por acción: ${actionType}`);

    await triggerWebSocketEvent({
      event: wsEvent,
      userId,
      sessionId: getSessionId(),
      boardId: state.board.activeBoardId ?? undefined,
      boardState: {
        boards: state.board.boards,
        activeBoardId: state.board.activeBoardId,
        currentUser: state.board.currentUser,
      },
    });
  },
});
