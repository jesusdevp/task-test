'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DragDropContext, DropResult } from '@hello-pangea/dnd';
import Column from './Column';
import Header from './Header';
import Modal from './Modal';
import { useAppSelector, useAppDispatch } from '@/hooks/store';
import { 
  initBoard, 
  addColumn, 
  addTask, 
  editTask, 
  removeTask, 
  moveTask, 
  reorderTask, 
  removeColumn 
} from '@/store/boardSlice';
import styled from 'styled-components';

// ================================
// TYPES
// ================================
interface Task {
  id: string;
  text: string;
}

interface ColumnType {
  id: string;
  title: string;
  children: Task[];
}

interface BoardTree {
  children: ColumnType[];
}

interface BoardState {
  boardTree: BoardTree | null;
  loading: boolean;
  error: string | null;
}

// ================================
// COMPONENT
// ================================
const Board: React.FC = () => {
  const dispatch = useAppDispatch();
  const { boardTree, loading, error } = useAppSelector(
    (state: { board: BoardState }) => state.board
  );

  // UI State
  const [isAddingColumn, setIsAddingColumn] = useState<boolean>(false);
  const [newColumnTitle, setNewColumnTitle] = useState<string>('');
  const [deleteColumnId, setDeleteColumnId] = useState<string | null>(null);
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);

  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
    dispatch({ type: 'board/initBoard' });
  }, [dispatch]);

  if (!isMounted) return null;

  // ================================
  // DRAG & DROP
  // ================================
  const handleDragEnd = (result: DropResult): void => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) return;

    const sourceColumnId = source.droppableId;
    const destColumnId = destination.droppableId;

    if (draggableId.startsWith('task-')) {
      const taskId = draggableId.replace('task-', '');

      if (sourceColumnId === destColumnId) {
        dispatch({
          type: 'board/reorderTask',
          payload: {
            columnId: sourceColumnId,
            sourceIndex: source.index,
            targetIndex: destination.index
          }
        });
      } else {
        dispatch({
          type: 'board/moveTask',
          payload: {
            taskId,
            sourceColumnId,
            targetColumnId: destColumnId,
            sourceIndex: source.index,
            targetIndex: destination.index
          }
        });
      }
    }
  };

  // ================================
  // ACTIONS
  // ================================
  const handleAddColumn = (e?: React.FormEvent<HTMLFormElement>): void => {
    e?.preventDefault();

    if (!newColumnTitle.trim()) return;

    dispatch({
      type: 'board/addColumn',
      payload: { title: newColumnTitle }
    });

    setNewColumnTitle('');
    setIsAddingColumn(false);
  };

  const handleAddTask = (columnId: string, taskName: string): void => {
    dispatch({
      type: 'board/addTask',
      payload: { columnId, taskName }
    });
  };

    const handleEditTask = (columnId: string, taskId: string, newText: string): void => {
      dispatch({
        type: 'board/editTask',
        payload: { columnId, taskId, newText }
      });
    };

  const confirmDeleteTask = (): void => {
    if (!deleteTaskId) return;

    dispatch({
      type: 'board/removeTask',
      payload: { taskId: deleteTaskId }
    });

    setDeleteTaskId(null);
  };

  const confirmDeleteColumn = (): void => {
    if (!deleteColumnId) return;

    dispatch({
      type: 'board/removeColumn',
      payload: { columnId: deleteColumnId }
    });

    setDeleteColumnId(null);
  };

  // ================================
  // STATES
  // ================================
  if (loading) return <LoadingState />;
  if (error)
    return (
      <ErrorState
        message={error}
        onRetry={() => dispatch({ type: 'board/initBoard' })}
      />
    );

  if (!boardTree?.children?.length) {
    return (
      <EmptyState
        onCreateSampleBoard={() => dispatch({ type: 'board/initBoard' })}
      />
    );
  }

  // ================================
  // RENDER
  // ================================
  return (
    <BoardContainer>
      <Header
        boardTitle="Tareas UX/UI"
        onAddColumn={() => setIsAddingColumn(true)}
      />

      {isAddingColumn && (
        <AddColumnForm onSubmit={handleAddColumn}>
          <input
            type="text"
            value={newColumnTitle}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setNewColumnTitle(e.target.value)
            }
            placeholder="Nombre de la columna"
            autoFocus
          />
          <button type="submit">Añadir</button>
          <button
            type="button"
            onClick={() => {
              setIsAddingColumn(false);
              setNewColumnTitle('');
            }}
          >
            Cancelar
          </button>
        </AddColumnForm>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <BoardColumns>
          {boardTree.children.map((column: ColumnType) => (
            <Column
              key={column.id}
              column={column}
              onAddTask={handleAddTask}
              onEditTask={handleEditTask}
              onDeleteTask={setDeleteTaskId}
              onDeleteColumn={setDeleteColumnId}
            />
          ))}
        </BoardColumns>
      </DragDropContext>

      {deleteColumnId && (
        <Modal
          title="Eliminar Columna"
          message="¿Eliminar columna y tareas?"
          onConfirm={confirmDeleteColumn}
          onCancel={() => setDeleteColumnId(null)}
          confirmText="Sí"
          cancelText="Cancelar"
        />
      )}

      {deleteTaskId && (
        <Modal
          title="Eliminar Tarea"
          message="¿Eliminar tarea?"
          onConfirm={confirmDeleteTask}
          onCancel={() => setDeleteTaskId(null)}
          confirmText="Sí"
          cancelText="Cancelar"
        />
      )}
    </BoardContainer>
  );
};

// ================================
// SUB COMPONENTS
// ================================
interface ErrorProps {
  message: string;
  onRetry: () => void;
}

const LoadingState: React.FC = () => (
  <Center>
    <p>Cargando...</p>
  </Center>
);

const ErrorState: React.FC<ErrorProps> = ({ message, onRetry }) => (
  <Center>
    <p>{message}</p>
    <button onClick={onRetry}>Reintentar</button>
  </Center>
);

interface EmptyProps {
  onCreateSampleBoard: () => void;
}

const EmptyState: React.FC<EmptyProps> = ({ onCreateSampleBoard }) => (
  <Center>
    <h2>Tablero vacío</h2>
    <button onClick={onCreateSampleBoard}>Crear ejemplo</button>
  </Center>
);

// ================================
// STYLES
// ================================
const BoardContainer = styled.div`
  max-width: 1400px;
  margin: auto;
  padding: 2rem;
  background: #f5f7fa;
  min-height: 100vh;
`;

const BoardColumns = styled.div`
  display: flex;
  gap: 1.5rem;
  overflow-x: auto;
  padding-bottom: 2rem;
`;

const AddColumnForm = styled.form`
  display: flex;
  gap: 0.5rem;
  margin: 1rem 0;

  input {
    flex: 1;
    padding: 0.5rem;
  }
`;

const Center = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
`;

export default Board;