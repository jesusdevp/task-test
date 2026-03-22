import { compressToUTF16, decompressFromUTF16 } from 'lz-string';

const STORAGE_KEY = 'taskBoardState';

export const saveState = (state: { boardTree: any; currentUser: string }) => {
  try {
    const stateString = JSON.stringify(state);
    const compressed = compressToUTF16(stateString);
    localStorage.setItem(STORAGE_KEY, compressed);
  } catch (e) {
    console.error('Failed to save state to localStorage', e);
  }
};

export const loadState = () => {
  try {
    const compressed = localStorage.getItem(STORAGE_KEY);
    if (compressed === null) {
      return undefined;
    }
    const stateString = decompressFromUTF16(compressed);
    return stateString ? JSON.parse(stateString) : undefined;
  } catch (e) {
    console.error('Failed to load state from localStorage', e);
    return undefined;
  }
};