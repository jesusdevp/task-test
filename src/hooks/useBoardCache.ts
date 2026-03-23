import { useMemo } from 'react';
import { useAppSelector } from '@/hooks/store';
import { boardCache } from '@/utils/cache';
import type { TaskNode, BoardTree } from '@/store/slices/boardSlice';

const CACHE_TTL = 3000;

export function useBoardCache() {
  const boards = useAppSelector((state) => state.board.boards);
  const user = useAppSelector((state) => state.auth.user);
  const userId = user?.email ?? 'anonymous';

  const favoriteTasks = useMemo((): TaskNode[] => {
    const key = `favorites_${userId}`;
    const cached = boardCache.get<TaskNode[]>(key);
    if (cached) return cached;

    const result = boards
      .flatMap((b) => b.children)
      .flatMap((col) => col.children)
      .filter((t) => t.favorite === true);

    boardCache.set(key, result, CACHE_TTL);
    return result;
  }, [boards, userId]);

  const allStatuses = useMemo((): string[] => {
    const key = `statuses_${userId}`;
    const cached = boardCache.get<string[]>(key);
    if (cached) return cached;

    const seen = new Set<string>();
    const result: string[] = [];
    boards.forEach((b) => {
      b.children.forEach((col) => {
        if (!seen.has(col.title)) {
          seen.add(col.title);
          result.push(col.title);
        }
      });
    });

    boardCache.set(key, result, CACHE_TTL);
    return result;
  }, [boards, userId]);

  const filterBoards = useMemo(() => {
    return (
      searchQuery: string,
      showFavoritesOnly: boolean,
      selectedStatus: string | null
    ): BoardTree[] => {
      const cacheKey = `filter_${userId}_${searchQuery}_${showFavoritesOnly}_${selectedStatus}`;
      const cached = boardCache.get<BoardTree[]>(cacheKey);
      if (cached) return cached;

      const hasFilter = searchQuery || showFavoritesOnly || selectedStatus !== null;

      const result = boards
        .map((board) => ({
          ...board,
          children: board.children
            .filter((col) => selectedStatus ? col.title === selectedStatus : true)
            .map((col) => ({
              ...col,
              children: col.children.filter((task) => {
                const matchesSearch = searchQuery
                  ? task.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    (task.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
                  : true;
                const matchesFav = showFavoritesOnly ? task.favorite === true : true;
                return matchesSearch && matchesFav;
              }),
            }))
            .filter((col) => !hasFilter || col.children.length > 0),
        }))
        .filter((board) => !hasFilter || board.children.length > 0);

      boardCache.set(cacheKey, result, CACHE_TTL);
      return result;
    };
  }, [boards, userId]);

  return { favoriteTasks, allStatuses, filterBoards };
}
