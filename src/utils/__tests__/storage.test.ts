import { saveState, loadState, clearState } from '../storage';
import type { BoardTree } from '@/store/slices/boardSlice';

const mockBoard: BoardTree = {
  id: 'b1',
  type: 'board',
  title: 'Test Board',
  children: [{
    id: 'c1',
    type: 'column',
    title: 'Por hacer',
    children: [{
      id: 't1',
      type: 'task',
      text: 'Tarea con favorito',
      subtitle: 'Descripción',
      createdAt: new Date().toISOString(),
      favorite: true,
      version: 0,
      lockedBy: null,
      assignees: [],
    }],
  }],
};

const mockState = {
  boards: [mockBoard],
  activeBoardId: 'b1',
  boardTree: mockBoard,
  currentUser: 'test@test.com',
};

describe('storage — serialización y compresión', () => {
  beforeEach(() => localStorage.clear());

  it('guarda el estado cifrado — no es texto plano', () => {
    saveState(mockState, 'test@test.com');
    const raw = localStorage.getItem('taskBoardState_test@test.com');
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('Tarea con favorito');
    expect(raw).not.toContain('"type":"board"');
  });

  it('carga y desencripta correctamente el estado', () => {
    saveState(mockState, 'test@test.com');
    const loaded = loadState('test@test.com');
    expect(loaded?.boards[0].title).toBe('Test Board');
    expect(loaded?.boards[0].children[0].children[0].text).toBe('Tarea con favorito');
  });

  it('preserva el estado de favoritos tras serialización', () => {
    saveState(mockState, 'test@test.com');
    const loaded = loadState('test@test.com');
    expect(loaded?.boards[0].children[0].children[0].favorite).toBe(true);
  });

  it('aísla datos entre usuarios diferentes', () => {
    const mockState2 = { ...mockState, currentUser: 'user2@test.com' };
    saveState(mockState, 'user1@test.com');
    saveState(mockState2, 'user2@test.com');
    const u1 = loadState('user1@test.com');
    const u2 = loadState('user2@test.com');
    expect(u1?.currentUser).toBe('test@test.com');
    expect(u2?.currentUser).toBe('user2@test.com');
  });

  it('clearState elimina datos del usuario', () => {
    saveState(mockState, 'test@test.com');
    clearState('test@test.com');
    const loaded = loadState('test@test.com');
    expect(loaded).toBeUndefined();
  });

  it('retorna undefined si no hay estado guardado', () => {
    const loaded = loadState('noexiste@test.com');
    expect(loaded).toBeUndefined();
  });
});

describe('storage — flujo de compresión', () => {
  beforeEach(() => localStorage.clear());

  it('el valor almacenado es más pequeño que el JSON original en datos grandes', () => {
    const bigBoard: BoardTree = {
      id: 'big',
      type: 'board',
      title: 'Big Board',
      children: Array.from({ length: 3 }, (_, j) => ({
        id: `col-${j}`,
        type: 'column' as const,
        title: `Columna ${j}`,
        children: Array.from({ length: 10 }, (_, k) => ({
          id: `task-${j}-${k}`,
          type: 'task' as const,
          text: `Tarea número ${k} de la columna ${j} con texto largo`,
          subtitle: 'Descripción larga para probar que la compresión funciona correctamente',
          createdAt: new Date().toISOString(),
          favorite: false,
          version: 0,
          lockedBy: null,
          assignees: [],
        })),
      })),
    };

    const bigState = {
      boards: Array.from({ length: 5 }, (_, i) => ({ ...bigBoard, id: `b${i}`, title: `Tablero ${i}` })),
      activeBoardId: 'b0',
      boardTree: bigBoard,
      currentUser: 'compress@test.com',
    };

    saveState(bigState, 'compress@test.com');
    const stored = localStorage.getItem('taskBoardState_compress@test.com');
    const originalSize = JSON.stringify(bigState).length;
    const storedSize = stored?.length ?? 0;
    expect(storedSize).toBeGreaterThan(0);
    expect(storedSize).toBeLessThan(originalSize);
  });
});
