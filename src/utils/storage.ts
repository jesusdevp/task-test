import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { encrypt, decrypt } from '@/utils/crypto';
import type { BoardTree } from '@/store/slices/boardSlice';

export interface PersistedState {
  boards: BoardTree[];
  activeBoardId: string | null;
  boardTree: BoardTree;
  currentUser: string;
}

const getStorageKey = (userId: string) => `taskBoardState_${userId}`;

export const saveState = (state: PersistedState, userId: string): void => {
  try {
    const serialized = JSON.stringify(state);
    const compressed = compressToUTF16(serialized);
    const encrypted = encrypt(compressed);
    localStorage.setItem(getStorageKey(userId), encrypted);
  } catch (e) {
    console.error('Error al guardar estado:', e);
  }
};

export const loadState = (userId: string): PersistedState | undefined => {
  try {
    const encrypted = localStorage.getItem(getStorageKey(userId));
    if (!encrypted) return undefined;
    const compressed = decrypt(encrypted);
    if (!compressed) return undefined;
    const serialized = decompressFromUTF16(compressed);
    if (!serialized) return undefined;
    return JSON.parse(serialized) as PersistedState;
  } catch (e) {
    console.error('Error al cargar estado:', e);
    return undefined;
  }
};

export const clearState = (userId: string): void => {
  try {
    localStorage.removeItem(getStorageKey(userId));
  } catch (e) {
    console.error('Error al limpiar estado:', e);
  }
};
