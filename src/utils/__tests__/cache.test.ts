import { boardCache } from '../cache';

describe('MemoryCache', () => {
  beforeEach(() => boardCache.clear());

  it('guarda y recupera un valor', () => {
    boardCache.set('key1', { data: 'test' });
    expect(boardCache.get('key1')).toEqual({ data: 'test' });
  });

  it('retorna null para clave inexistente', () => {
    expect(boardCache.get('no-existe')).toBeNull();
  });

  it('expira entradas después del TTL', async () => {
    boardCache.set('key-ttl', 'valor', 50);
    await new Promise((r) => setTimeout(r, 100));
    expect(boardCache.get('key-ttl')).toBeNull();
  });

  it('invalida una clave específica', () => {
    boardCache.set('key2', 'valor');
    boardCache.invalidate('key2');
    expect(boardCache.get('key2')).toBeNull();
  });

  it('invalida por prefijo', () => {
    boardCache.set('user_1', 'a');
    boardCache.set('user_2', 'b');
    boardCache.set('other', 'c');
    boardCache.invalidatePrefix('user_');
    expect(boardCache.get('user_1')).toBeNull();
    expect(boardCache.get('user_2')).toBeNull();
    expect(boardCache.get('other')).toBe('c');
  });

  it('reporta el tamaño correcto', () => {
    boardCache.set('a', 1);
    boardCache.set('b', 2);
    expect(boardCache.size()).toBe(2);
  });

  it('stats reporta hit rate correcto', () => {
    boardCache.clear();
    boardCache.set('k1', 'v1', 5000);
    boardCache.get('k1');
    boardCache.get('k1');
    boardCache.get('no-existe');
    const stats = boardCache.stats();
    expect(stats.hits).toBe(2);
    expect(stats.misses).toBe(1);
    expect(stats.hitRate).toBe('66.7%');
  });

  it('evita recalcular cuando la caché es válida', () => {
    boardCache.clear();
    let computations = 0;
    const compute = () => {
      const key = 'expensive-computation';
      const cached = boardCache.get<number[]>(key);
      if (cached) return cached;
      computations++;
      const result = [1, 2, 3, 4, 5];
      boardCache.set(key, result, 5000);
      return result;
    };
    compute();
    compute();
    compute();
    expect(computations).toBe(1);
  });
});
