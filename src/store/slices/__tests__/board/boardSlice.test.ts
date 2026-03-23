import boardReducer, {
  addColumn,
  removeColumn,
  addTask,
  editTask,
  editSubtitle,
  removeTask,
  moveTask,
  reorderTask,
  toggleFavorite,
  lockTask,
  unlockTask,
  addBoard,
  setActiveBoard,
  deleteBoard,
  renameBoard,
  clearBoardError,
  initBoardAsync,
  createDefaultBoard,
} from '../../boardSlice';
import type { BoardState } from '../../boardSlice';

const initialState: BoardState = {
  boards: [],
  activeBoardId: null,
  boardTree: {
    id: 'board',
    type: 'board',
    title: 'Test Board',
    children: [
      { id: 'col-1', type: 'column', title: 'Por hacer', children: [] },
    ],
  },
  currentUser: 'test@test.com',
  loading: false,
  error: null,
};

describe('boardSlice', () => {
  it('agrega una columna', () => {
    const state = boardReducer(initialState, addColumn({ title: 'Nueva' }));
    expect(state.boardTree.children).toHaveLength(2);
    expect(state.boardTree.children[1].title).toBe('Nueva');
  });

  it('elimina una columna', () => {
    const state = boardReducer(initialState, removeColumn({ columnId: 'col-1' }));
    expect(state.boardTree.children).toHaveLength(0);
  });

  it('agrega una tarea', () => {
    const state = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    expect(state.boardTree.children[0].children).toHaveLength(1);
    expect(state.boardTree.children[0].children[0].text).toBe('Tarea 1');
  });

  it('no agrega tarea duplicada en la misma columna y pone error', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const dup = boardReducer(withTask, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    expect(dup.error).toBeTruthy();
    expect(dup.boardTree.children[0].children).toHaveLength(1);
  });

  it('edita una tarea', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, editTask({ taskId, newText: 'Editada', userId: 'test@test.com', version: 0 }));
    expect(state.boardTree.children[0].children[0].text).toBe('Editada');
  });

  it('elimina una tarea', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, removeTask({ taskId }));
    expect(state.boardTree.children[0].children).toHaveLength(0);
  });

  it('mueve una tarea entre columnas', () => {
    const withCol2 = boardReducer(initialState, addColumn({ title: 'En progreso' }));
    const col2Id = withCol2.boardTree.children[1].id;
    const withTask = boardReducer(withCol2, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, moveTask({ taskId, sourceColumnId: 'col-1', targetColumnId: col2Id, sourceIndex: 0, targetIndex: 0 }));
    expect(state.boardTree.children[0].children).toHaveLength(0);
    expect(state.boardTree.children[1].children).toHaveLength(1);
  });

  it('reordena tareas dentro de la misma columna', () => {
    const s1 = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea A' }));
    const s2 = boardReducer(s1, addTask({ columnId: 'col-1', taskName: 'Tarea B' }));
    const state = boardReducer(s2, reorderTask({ columnId: 'col-1', sourceIndex: 0, targetIndex: 1 }));
    expect(state.boardTree.children[0].children[0].text).toBe('Tarea B');
    expect(state.boardTree.children[0].children[1].text).toBe('Tarea A');
  });

  it('marca y desmarca una tarea como favorita', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const favorited = boardReducer(withTask, toggleFavorite({ taskId }));
    expect(favorited.boardTree.children[0].children[0].favorite).toBe(true);
    const unfavorited = boardReducer(favorited, toggleFavorite({ taskId }));
    expect(unfavorited.boardTree.children[0].children[0].favorite).toBe(false);
  });

  it('bloquea una tarea correctamente', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, lockTask({ taskId, userId: 'user@test.com', version: 0 }));
    expect(state.boardTree.children[0].children[0].lockedBy).toBe('user@test.com');
  });

  it('no bloquea si la versión no coincide', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, lockTask({ taskId, userId: 'user@test.com', version: 99 }));
    expect(state.boardTree.children[0].children[0].lockedBy).toBeNull();
  });

  it('desbloquea una tarea correctamente', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea 1' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const locked = boardReducer(withTask, lockTask({ taskId, userId: 'user@test.com', version: 0 }));
    const state = boardReducer(locked, unlockTask({ taskId, userId: 'user@test.com', version: 1 }));
    expect(state.boardTree.children[0].children[0].lockedBy).toBeNull();
  });

  // ================================
  // BOARD MANAGEMENT TESTS
  // ================================

  it('addBoard crea un tablero con 3 columnas por defecto', () => {
    const state = boardReducer(initialState, addBoard({ title: 'Nuevo tablero' }));
    expect(state.boards).toHaveLength(1);
    expect(state.boards[0].title).toBe('Nuevo tablero');
    expect(state.boards[0].children).toHaveLength(3);
    expect(state.boards[0].children[0].title).toBe('Por hacer');
    expect(state.boards[0].children[1].title).toBe('En progreso');
    expect(state.boards[0].children[2].title).toBe('Completadas');
  });

  it('addBoard actualiza boardTree al nuevo tablero', () => {
    const state = boardReducer(initialState, addBoard({ title: 'Tablero 2' }));
    expect(state.boardTree.title).toBe('Tablero 2');
    expect(state.activeBoardId).toBe(state.boards[0].id);
  });

  it('setActiveBoard cambia el boardTree al tablero seleccionado', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Tablero A' }));
    const s2 = boardReducer(s1, addBoard({ title: 'Tablero B' }));
    const boardAId = s2.boards[0].id;
    const state = boardReducer(s2, setActiveBoard(boardAId));
    expect(state.boardTree.title).toBe('Tablero A');
    expect(state.activeBoardId).toBe(boardAId);
  });

  it('initBoardAsync con payload null deja boards vacío', () => {
    const action = { type: initBoardAsync.fulfilled.type, payload: null };
    const state = boardReducer(initialState, action);
    expect(state.boards).toHaveLength(0);
    expect(state.activeBoardId).toBeNull();
  });

  it('initBoardAsync restaura tableros de sesión previa', () => {
    const savedBoard = createDefaultBoard('Tablero guardado');
    const action = {
      type: initBoardAsync.fulfilled.type,
      payload: {
        boards: [savedBoard],
        activeBoardId: savedBoard.id,
        currentUser: 'user@test.com',
      },
    };
    const state = boardReducer(initialState, action);
    expect(state.boards[0].title).toBe('Tablero guardado');
    expect(state.boardTree.id).toBe(savedBoard.id);
  });

  // ================================
  // PHASE 10 TESTS
  // ================================

  it('addTask guarda subtitle y createdAt', () => {
    const state = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea X', subtitle: 'Mi subtítulo' }));
    const task = state.boardTree.children[0].children[0];
    expect(task.subtitle).toBe('Mi subtítulo');
    expect(task.createdAt).toBeTruthy();
    expect(new Date(task.createdAt).getFullYear()).toBeGreaterThanOrEqual(2024);
  });

  it('editSubtitle actualiza el subtítulo de la tarea', () => {
    const withTask = boardReducer(initialState, addTask({ columnId: 'col-1', taskName: 'Tarea S' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, editSubtitle({ taskId, subtitle: 'Nuevo sub', version: 0 }));
    expect(state.boardTree.children[0].children[0].subtitle).toBe('Nuevo sub');
    expect(state.boardTree.children[0].children[0].version).toBe(1);
  });

  it('addTask sincroniza boards[] tras agregar tarea', () => {
    const withBoard = boardReducer(initialState, addBoard({ title: 'Sync Test' }));
    const colId = withBoard.boardTree.children[0].id;
    const state = boardReducer(withBoard, addTask({ columnId: colId, taskName: 'Sync Task' }));
    const activeIdx = state.boards.findIndex((b) => b.id === state.activeBoardId);
    expect(state.boards[activeIdx].children[0].children[0].text).toBe('Sync Task');
  });

  it('removeColumn elimina las tareas asociadas de boards[]', () => {
    const withBoard = boardReducer(initialState, addBoard({ title: 'Del Col Test' }));
    const colId = withBoard.boardTree.children[0].id;
    const withTask = boardReducer(withBoard, addTask({ columnId: colId, taskName: 'Tarea en col' }));
    const state = boardReducer(withTask, removeColumn({ columnId: colId }));
    const activeIdx = state.boards.findIndex((b) => b.id === state.activeBoardId);
    expect(state.boards[activeIdx].children.find((c) => c.id === colId)).toBeUndefined();
  });

  it('toggleFavorite sincroniza boards[]', () => {
    const withBoard = boardReducer(initialState, addBoard({ title: 'Fav Sync' }));
    const colId = withBoard.boardTree.children[0].id;
    const withTask = boardReducer(withBoard, addTask({ columnId: colId, taskName: 'Fav Task' }));
    const taskId = withTask.boardTree.children[0].children[0].id;
    const state = boardReducer(withTask, toggleFavorite({ taskId }));
    const activeIdx = state.boards.findIndex((b) => b.id === state.activeBoardId);
    expect(state.boards[activeIdx].children[0].children[0].favorite).toBe(true);
  });

  it('deleteBoard elimina el tablero y cambia activeBoardId', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Tablero A' }));
    const s2 = boardReducer(s1, addBoard({ title: 'Tablero B' }));
    const idA = s2.boards[0].id;
    const idB = s2.boards[1].id;
    const s3 = boardReducer(s2, setActiveBoard(idA));
    const state = boardReducer(s3, deleteBoard(idA));
    expect(state.boards.find((b) => b.id === idA)).toBeUndefined();
    expect(state.activeBoardId).toBe(idB);
  });

  // ================================
  // PHASE 11 TESTS
  // ================================

  it('addTask no crea tarea duplicada y pone error en el estado', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T' }));
    const colId = s1.boards[0].children[0].id;
    const s2 = boardReducer(s1, addTask({ columnId: colId, taskName: 'Duplicada' }));
    const s3 = boardReducer(s2, addTask({ columnId: colId, taskName: 'Duplicada' }));
    expect(s3.error).toContain('Duplicada');
    expect(s3.boardTree.children[0].children).toHaveLength(1);
  });

  it('clearBoardError limpia el error', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T' }));
    const colId = s1.boards[0].children[0].id;
    const s2 = boardReducer(s1, addTask({ columnId: colId, taskName: 'Dup' }));
    const s3 = boardReducer(s2, addTask({ columnId: colId, taskName: 'Dup' }));
    const s4 = boardReducer(s3, clearBoardError());
    expect(s4.error).toBeNull();
  });

  it('moveTask con boardId opera en el tablero correcto sin importar activeBoardId', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Tablero 1' }));
    const s2 = boardReducer(s1, addBoard({ title: 'Tablero 2' }));
    const board1 = s2.boards[0];
    const col1Id = board1.children[0].id;
    const col2Id = board1.children[1].id;
    // Switch back to board1 to add task there, then switch to board2
    const s3 = boardReducer(s2, setActiveBoard(board1.id));
    const s4 = boardReducer(s3, addTask({ columnId: col1Id, taskName: 'Mover esta' }));
    const taskId = s4.boardTree.children[0].children[0].id;
    const s5 = boardReducer(s4, setActiveBoard(s4.boards[1].id));
    const s6 = boardReducer(s5, moveTask({
      boardId: board1.id,
      taskId,
      sourceColumnId: col1Id,
      targetColumnId: col2Id,
      sourceIndex: 0,
      targetIndex: 0,
    }));
    expect(s6.boards[0].children[0].children).toHaveLength(0);
    expect(s6.boards[0].children[1].children).toHaveLength(1);
  });

  it('reorderTask con boardId funciona en tablero no activo', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T1' }));
    const s2 = boardReducer(s1, addBoard({ title: 'T2' }));
    const board1Id = s2.boards[0].id;
    // Switch to T1, add tasks, then switch to T2
    const s3 = boardReducer(s2, setActiveBoard(board1Id));
    const colId = s3.boardTree.children[0].id;
    const s4 = boardReducer(s3, addTask({ columnId: colId, taskName: 'A' }));
    const s5 = boardReducer(s4, addTask({ columnId: colId, taskName: 'B' }));
    const s6 = boardReducer(s5, setActiveBoard(s5.boards[1].id));
    const s7 = boardReducer(s6, reorderTask({
      boardId: board1Id,
      columnId: colId,
      sourceIndex: 0,
      targetIndex: 1,
    }));
    expect(s7.boards[0].children[0].children[0].text).toBe('B');
    expect(s7.boards[0].children[0].children[1].text).toBe('A');
  });

  it('initBoardAsync con payload null deja boards vacío (alias)', () => {
    const action = { type: initBoardAsync.fulfilled.type, payload: null };
    const state = boardReducer(initialState, action);
    expect(state.boards).toHaveLength(0);
    expect(state.activeBoardId).toBeNull();
  });

  // ================================
  // PHASE 14 TESTS
  // ================================

  it('addBoard no permite nombres duplicados', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Mi tablero' }));
    const s2 = boardReducer(s1, addBoard({ title: 'Mi tablero' }));
    expect(s2.error).toContain('Mi tablero');
    expect(s2.boards).toHaveLength(1);
  });

  it('addBoard es insensible a mayúsculas para duplicados', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Ventas' }));
    const s2 = boardReducer(s1, addBoard({ title: 'VENTAS' }));
    expect(s2.error).toBeTruthy();
    expect(s2.boards).toHaveLength(1);
  });

  it('renameBoard no permite nombre duplicado de otro tablero', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Tablero A' }));
    const s2 = boardReducer(s1, addBoard({ title: 'Tablero B' }));
    const idA = s2.boards[0].id;
    const s3 = boardReducer(s2, renameBoard({ boardId: idA, title: 'Tablero B' }));
    expect(s3.error).toContain('Tablero B');
    expect(s3.boards[0].title).toBe('Tablero A');
  });

  it('renameBoard permite el mismo nombre en el mismo tablero', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'Mi tablero' }));
    const boardId = s1.boards[0].id;
    const s2 = boardReducer(s1, renameBoard({ boardId, title: 'Mi tablero' }));
    expect(s2.error).toBeNull();
    expect(s2.boards[0].title).toBe('Mi tablero');
  });

  it('generateTaskId incluye fecha, usuario y hash de 8 chars', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T' }));
    const colId = s1.boards[0].children[0].id;
    const s2 = boardReducer(s1, addTask({ columnId: colId, taskName: 'Test ID' }));
    const task = s2.boardTree.children[0].children[0];
    const parts = task.id.split('-');
    expect(parts.length).toBeGreaterThanOrEqual(4);
    const hashPart = parts[parts.length - 1];
    expect(hashPart.length).toBe(8);
    expect(/^[a-f0-9]+$/.test(hashPart)).toBe(true);
  });

  it('addTask no permite duplicados case-insensitive', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T' }));
    const colId = s1.boards[0].children[0].id;
    const s2 = boardReducer(s1, addTask({ columnId: colId, taskName: 'Mi Tarea' }));
    const s3 = boardReducer(s2, addTask({ columnId: colId, taskName: 'mi tarea' }));
    expect(s3.boardTree.children[0].children).toHaveLength(1);
    expect(s3.error).toContain('Mi Tarea');
  });

  it('las tareas se almacenan como TaskNode dentro de ColumnNode dentro de BoardTree', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T' }));
    const colId = s1.boards[0].children[0].id;
    const s2 = boardReducer(s1, addTask({ columnId: colId, taskName: 'Nodo test' }));
    const board = s2.boardTree;
    expect(board.type).toBe('board');
    expect(board.children[0].type).toBe('column');
    expect(board.children[0].children[0].type).toBe('task');
  });

  it('drag and drop — moveTask mueve tarea entre columnas', () => {
    const s1 = boardReducer(initialState, addBoard({ title: 'T' }));
    const boardId = s1.boards[0].id;
    const col1Id = s1.boards[0].children[0].id;
    const col2Id = s1.boards[0].children[1].id;
    const s2 = boardReducer(s1, addTask({ columnId: col1Id, taskName: 'Drag me' }));
    const taskId = s2.boardTree.children[0].children[0].id;
    const s3 = boardReducer(s2, moveTask({
      boardId,
      taskId,
      sourceColumnId: col1Id,
      targetColumnId: col2Id,
      sourceIndex: 0,
      targetIndex: 0,
    }));
    expect(s3.boardTree.children[0].children).toHaveLength(0);
    expect(s3.boardTree.children[1].children[0].text).toBe('Drag me');
  });

  it('persistencia — saveState y loadState mantienen el árbol de nodos', () => {
    const mockState = {
      boards: [{
        id: 'b1', type: 'board' as const, title: 'Test',
        children: [{
          id: 'c1', type: 'column' as const, title: 'Col',
          children: [{
            id: 't1', type: 'task' as const, text: 'Tarea',
            subtitle: '', createdAt: new Date().toISOString(),
            favorite: false, version: 0, lockedBy: null, assignees: [],
          }],
        }],
      }],
      activeBoardId: 'b1',
      boardTree: {} as any,
      currentUser: 'user@test.com',
    };
    const { saveState, loadState } = require('../../../../utils/storage');
    saveState(mockState, 'user@test.com');
    const loaded = loadState('user@test.com');
    expect(loaded?.boards[0].children[0].children[0].text).toBe('Tarea');
    expect(loaded?.boards[0].type).toBe('board');
  });
});
