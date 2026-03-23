'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import styled from 'styled-components';
import BoardSection from './BoardSection';
import Header from './Header';
import type { StatusItem } from './Header';
import Modal from './Modal';
import NewBoardModal from './NewBoardModal';
import { useAppSelector, useAppDispatch } from '@/hooks/store';
import {
  initBoardAsync,
  addBoard,
  setActiveBoard,
  addColumn,
  addTaskAsync,
  editTask,
  editSubtitle,
  removeTask,
  moveTask,
  reorderTask,
  removeColumn,
  toggleBoardCollapsed,
  renameBoard,
  deleteBoard,
  lockTask,
  unlockTask,
  toggleFavorite,
} from '@/store/slices/boardSlice';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useBoardCache } from '@/hooks/useBoardCache';
import { boardCache } from '@/utils/cache';
import { DropResult } from '@hello-pangea/dnd';

function getColumnColor(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('progreso') || t.includes('progress')) return '#7c3aed';
  if (t.includes('complet') || t.includes('hecho') || t.includes('done')) return '#16a34a';
  if (t.includes('bloqueado') || t.includes('blocked')) return '#dc2626';
  if (t.includes('pendiente') || t.includes('hacer') || t.includes('todo')) return '#6b7280';
  if (t.includes('revision') || t.includes('revisión') || t.includes('review')) return '#d97706';
  if (t.includes('testing') || t.includes('prueba') || t.includes('qa')) return '#0891b2';
  return '#6b7280';
}

const Board: React.FC = () => {
  const dispatch = useAppDispatch();

  // ── todos los selectores primero ──────────────────────────────────────────
  const boards        = useAppSelector((state) => state.board.boards);
  const activeBoardId = useAppSelector((state) => state.board.activeBoardId);
  const loading       = useAppSelector((state) => state.board.loading);
  const error         = useAppSelector((state) => state.board.error);
  const currentUserId = useAppSelector((state) => state.auth.user?.email ?? 'anonymous');

  // ── todo el estado local ──────────────────────────────────────────────────
  const [isAddingBoard,     setIsAddingBoard]     = useState(false);
  const [deleteTaskId,      setDeleteTaskId]      = useState<string | null>(null);
  const [searchQuery,       setSearchQuery]       = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedStatus,    setSelectedStatus]    = useState<string | null>(null);
  const [isMounted,         setIsMounted]         = useState(false);

  // ── hooks de efectos ─────────────────────────────────────────────────────
  const { isConnected } = useWebSocket();

  useEffect(() => {
    setIsMounted(true);
    dispatch(initBoardAsync(currentUserId));
  }, [dispatch, currentUserId]);

  useEffect(() => {
    if (!isMounted) return;
    boardCache.invalidatePrefix(`filter_${currentUserId}`);
    boardCache.invalidatePrefix(`favorites_${currentUserId}`);
    boardCache.invalidatePrefix(`statuses_${currentUserId}`);
  }, [boards, currentUserId, isMounted]);

  // ── caché ─────────────────────────────────────────────────────────────────
  const { allStatuses, filterBoards } = useBoardCache();

  // ── datos derivados con useMemo ───────────────────────────────────────────
  const filteredBoards = useMemo(
    () => filterBoards(searchQuery, showFavoritesOnly, selectedStatus),
    [filterBoards, searchQuery, showFavoritesOnly, selectedStatus]
  );

  const activeBoard = useMemo(
    () => boards.find((b) => b.id === activeBoardId),
    [boards, activeBoardId]
  );

  const allStatusItems = useMemo((): StatusItem[] =>
    allStatuses.map((s) => ({ label: s, color: getColumnColor(s) })),
    [allStatuses]
  );

  // ── handlers con useCallback ──────────────────────────────────────────────
  const handleDragEnd = useCallback(
    (boardId: string) => (result: DropResult) => {
      const { destination, source, draggableId } = result;
      if (!destination) return;
      if (
        destination.droppableId === source.droppableId &&
        destination.index === source.index
      ) return;

      if (boardId !== activeBoardId) {
        dispatch(setActiveBoard(boardId));
      }

      const taskId = draggableId.replace('task-', '');

      if (source.droppableId === destination.droppableId) {
        dispatch(reorderTask({
          boardId,
          columnId: source.droppableId,
          sourceIndex: source.index,
          targetIndex: destination.index,
        }));
      } else {
        dispatch(moveTask({
          boardId,
          taskId,
          sourceColumnId: source.droppableId,
          targetColumnId: destination.droppableId,
          sourceIndex: source.index,
          targetIndex: destination.index,
        }));
      }
    },
    [dispatch, activeBoardId]
  );

  const handleAddBoard = useCallback((title: string) => {
    dispatch(addBoard({ title }));
    setIsAddingBoard(false);
  }, [dispatch]);

  const handleAddColumn = useCallback((boardId: string, title: string) => {
    dispatch(addColumn({ boardId, title }));
  }, [dispatch]);

  const handleAddTask = useCallback((columnId: string, taskName: string, subtitle?: string) => {
    dispatch(addTaskAsync({ columnId, taskName, subtitle }));
  }, [dispatch]);

  const handleEditTask = useCallback((
    _columnId: string,
    taskId: string,
    newText: string,
    version: number
  ) => {
    dispatch(editTask({ taskId, newText, userId: currentUserId, version }));
  }, [dispatch, currentUserId]);

  const handleEditSubtitle = useCallback((
    taskId: string,
    subtitle: string,
    version: number
  ) => {
    dispatch(editSubtitle({ taskId, subtitle, version }));
  }, [dispatch]);

  const handleDeleteTask = useCallback(() => {
    if (!deleteTaskId) return;
    dispatch(removeTask({ taskId: deleteTaskId }));
    setDeleteTaskId(null);
  }, [dispatch, deleteTaskId]);

  const handleLockTask = useCallback((taskId: string, version: number) => {
    dispatch(lockTask({ taskId, userId: currentUserId, version }));
  }, [dispatch, currentUserId]);

  const handleUnlockTask = useCallback((taskId: string, version: number) => {
    dispatch(unlockTask({ taskId, userId: currentUserId, version }));
  }, [dispatch, currentUserId]);

  const handleToggleFavorite = useCallback((taskId: string, version: number) => {
    dispatch(toggleFavorite({ taskId, version }));
  }, [dispatch]);

  // ── props comunes del header ───────────────────────────────────────────────
  const filterHeaderProps = {
    searchQuery,
    onSearchChange: setSearchQuery,
    showFavoritesOnly,
    onToggleFavorites: () => setShowFavoritesOnly((prev) => !prev),
    selectedStatus,
    onSelectStatus: setSelectedStatus,
    allStatuses: allStatusItems,
  };

  // ── returns condicionales AL FINAL, después de todos los hooks ────────────
  if (!isMounted) return null;

  if (loading) {
    return (
      <BoardContainer>
        <Header
          activeBoardTitle={activeBoard?.title ?? null}
          totalBoards={0}
          onAddBoard={() => setIsAddingBoard(true)}
          {...filterHeaderProps}
        />
        <Center><p>Cargando tableros...</p></Center>
      </BoardContainer>
    );
  }

  if (error && boards.length === 0) {
    return (
      <BoardContainer>
        <Header
          activeBoardTitle={null}
          totalBoards={0}
          onAddBoard={() => setIsAddingBoard(true)}
          {...filterHeaderProps}
        />
        <Center>
          <p>{error}</p>
          <button onClick={() => dispatch(initBoardAsync(currentUserId))}>
            Reintentar
          </button>
        </Center>
      </BoardContainer>
    );
  }

  if (boards.length === 0) {
    return (
      <BoardContainer>
        <Header
          activeBoardTitle={null}
          totalBoards={0}
          onAddBoard={() => setIsAddingBoard(true)}
          {...filterHeaderProps}
        />
        <EmptyState>
          <EmptyIcon>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
            </svg>
          </EmptyIcon>
          <EmptyTitle>No hay tableros creados</EmptyTitle>
          <EmptySubtitle>
            Crea tu primer tablero para empezar a gestionar tareas
          </EmptySubtitle>
          <CreateBoardBtn onClick={() => setIsAddingBoard(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Crear tablero
          </CreateBoardBtn>
        </EmptyState>
        {isAddingBoard && (
          <NewBoardModal
            onConfirm={handleAddBoard}
            onCancel={() => setIsAddingBoard(false)}
          />
        )}
      </BoardContainer>
    );
  }

  // ── render principal ──────────────────────────────────────────────────────
  return (
    <BoardContainer>
      <Header
        activeBoardTitle={activeBoard?.title ?? null}
        totalBoards={boards.length}
        onAddBoard={() => setIsAddingBoard(true)}
        {...filterHeaderProps}
      />
      <BoardContent>
        {(searchQuery || selectedStatus || showFavoritesOnly) && (() => {
          const total = filteredBoards.reduce(
            (acc, b) => acc + b.children.reduce((a, c) => a + c.children.length, 0), 0
          );
          const parts: string[] = [];
          if (searchQuery) parts.push(`"${searchQuery}"`);
          if (selectedStatus) parts.push(`estado "${selectedStatus}"`);
          const hiddenCount = boards.length - filteredBoards.length;
          return (
            <>
              <SearchSummary>
                {total === 0
                  ? `Sin resultados para ${parts.join(' y ')}`
                  : `${total} tarea${total !== 1 ? 's' : ''} — filtrando por ${parts.join(' y ')}`}
              </SearchSummary>
              {hiddenCount > 0 && (
                <HiddenBoardsNote>
                  {hiddenCount} tablero{hiddenCount !== 1 ? 's' : ''} oculto{hiddenCount !== 1 ? 's' : ''} sin coincidencias
                </HiddenBoardsNote>
              )}
            </>
          );
        })()}

        {filteredBoards.map((board, index) => (
          <BoardSection
            key={board.id}
            board={board}
            isActive={board.id === activeBoardId}
            boardIndex={index}
            currentUserId={currentUserId}
            onSetActive={(id) => dispatch(setActiveBoard(id))}
            onToggleCollapse={(id) => dispatch(toggleBoardCollapsed(id))}
            onRename={(id, title) => dispatch(renameBoard({ boardId: id, title }))}
            onDelete={(id) => dispatch(deleteBoard(id))}
            onAddColumn={handleAddColumn}
            onAddTask={handleAddTask}
            onEditTask={handleEditTask}
            onEditSubtitle={handleEditSubtitle}
            onDeleteTask={setDeleteTaskId}
            onDeleteColumn={(id) => dispatch(removeColumn({ columnId: id }))}
            onLock={handleLockTask}
            onUnlock={handleUnlockTask}
            onToggleFavorite={handleToggleFavorite}
            onDragEnd={handleDragEnd(board.id)}
          />
        ))}
      </BoardContent>

      {process.env.NODE_ENV === 'development' && (
        <ConnectionBadge $connected={isConnected}>
          {isConnected ? '● WS conectado' : '○ WS desconectado'}
        </ConnectionBadge>
      )}

      {deleteTaskId && (
        <Modal
          title="Eliminar tarea"
          message="¿Seguro que deseas eliminar esta tarea? Esta acción no se puede deshacer."
          onConfirm={handleDeleteTask}
          onCancel={() => setDeleteTaskId(null)}
          confirmText="Sí, eliminar"
          cancelText="Cancelar"
        />
      )}
      {isAddingBoard && (
        <NewBoardModal
          onConfirm={handleAddBoard}
          onCancel={() => setIsAddingBoard(false)}
        />
      )}
    </BoardContainer>
  );
};

// ── Styled Components ────────────────────────────────────────────────────────

const BoardContainer = styled.div`
  min-height: 100vh;
  background: #f4f5f7;
  overflow-x: hidden;
  width: 100%;
`;

const BoardContent = styled.div`
  max-width: 1360px;
  margin: 0 auto;
  padding: 1rem 1rem 3rem;

  @media (min-width: 768px) {
    padding: 1.5rem 2rem 3rem;
  }
`;

const SearchSummary = styled.p`
  font-size: 13px;
  color: #9ca3af;
  margin: 0 0 1rem;
  font-style: italic;
`;

const HiddenBoardsNote = styled.p`
  font-size: 12px;
  color: #adb5bd;
  margin: -0.5rem 0 1rem;
  display: flex;
  align-items: center;
  gap: 6px;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
  gap: 12px;
  text-align: center;
  padding: 2rem 1rem;
`;

const EmptyIcon = styled.div`
  margin-bottom: 8px;
  opacity: 0.5;
`;

const EmptyTitle = styled.h2`
  font-size: 1.25rem;
  font-weight: 700;
  color: #374151;
  margin: 0;
`;

const EmptySubtitle = styled.p`
  font-size: 14px;
  color: #9ca3af;
  margin: 0;
  max-width: 320px;
`;

const CreateBoardBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0.6rem 1.5rem;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 8px;
  transition: background 0.15s ease;
  &:hover { background: #1d4ed8; }
`;

const ConnectionBadge = styled.div<{ $connected: boolean }>`
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  font-size: 11px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 9999px;
  background: ${({ $connected }) => $connected ? '#dcfce7' : '#fee2e2'};
  color: ${({ $connected }) => $connected ? '#16a34a' : '#dc2626'};
  border: 1px solid ${({ $connected }) => $connected ? '#bbf7d0' : '#fecaca'};
  z-index: 999;
  pointer-events: none;
`;

const Center = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  gap: 12px;
  color: #6b7280;
`;

export default Board;
