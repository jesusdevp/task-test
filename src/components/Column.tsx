import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import TaskCard from './TaskCard';
import { Droppable } from '@hello-pangea/dnd';
import { useAppDispatch, useAppSelector } from '@/hooks/store';
import { clearBoardError, addTaskAsync } from '@/store/slices/boardSlice';

const STATUS_ICONS = [
  <svg key="pending" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="6.5" stroke="#9ca3af" strokeWidth="1.5" />
  </svg>,
  <svg key="progress" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M8 2a6 6 0 100 12A6 6 0 008 2z" stroke="#f59e0b" strokeWidth="1.5" />
    <path d="M8 2a6 6 0 010 12" fill="#f59e0b" />
  </svg>,
  <svg key="done" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="6.5" fill="#10b981" stroke="#10b981" strokeWidth="1.5" />
    <path d="M5 8l2.5 2.5L11 5.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>,
];

interface ColumnProps {
  column: {
    id: string;
    title: string;
    children: Array<{
      id: string;
      text: string;
      subtitle: string;
      createdAt: string;
      favorite?: boolean;
      version: number;
      lockedBy: string | null;
      [key: string]: any;
    }>;
  };
  columnIndex: number;
  currentUserId: string;
  onAddTask: (columnId: string, taskName: string, subtitle?: string) => void;
  onEditTask: (columnId: string, taskId: string, newText: string, version: number) => void;
  onEditSubtitle: (taskId: string, subtitle: string, version: number) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteColumn: (columnId: string) => void;
  onLock: (taskId: string, version: number) => void;
  onUnlock: (taskId: string, version: number) => void;
  onToggleFavorite: (taskId: string, version: number) => void;
}

const Column = ({
  column,
  columnIndex,
  currentUserId,
  onAddTask,
  onEditTask,
  onEditSubtitle,
  onDeleteTask,
  onDeleteColumn,
  onLock,
  onUnlock,
  onToggleFavorite,
}: ColumnProps) => {
  const dispatch = useAppDispatch();
  const boardError = useAppSelector((state) => state.board.error);

  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskSubtitle, setNewTaskSubtitle] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const statusIcon = STATUS_ICONS[columnIndex % STATUS_ICONS.length];

  useEffect(() => {
    if (boardError && isAdding) {
      setLocalError(boardError);
      dispatch(clearBoardError());
    }
  }, [boardError, isAdding, dispatch]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    dispatch(clearBoardError());

    const result = await dispatch(
      addTaskAsync({
        columnId: column.id,
        taskName: newTaskText.trim(),
        subtitle: newTaskSubtitle.trim() || undefined,
      })
    );

    if (addTaskAsync.fulfilled.match(result)) {
      setNewTaskText('');
      setNewTaskSubtitle('');
      setIsAdding(false);
      setLocalError(null);
    }
  };

  const handleCancelAddTask = () => {
    setNewTaskText('');
    setNewTaskSubtitle('');
    setLocalError(null);
    setIsAdding(false);
  };

  return (
    <ColumnContainer>
      <ColumnHeader>
        <HeaderLeft>
          {statusIcon}
          <ColumnTitle>{column.title}</ColumnTitle>
          <TaskBadge>{column.children.length}</TaskBadge>
        </HeaderLeft>
        <DeleteColumnBtn
          onClick={() => setShowDeleteConfirm(true)}
          aria-label="Eliminar columna"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M2 2l10 10M12 2L2 12" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </DeleteColumnBtn>
      </ColumnHeader>

      <Droppable droppableId={column.id}>
        {(provided) => (
          <TasksList
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {column.children.length > 0 ? (
              column.children.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task as any}
                  index={index}
                  currentUserId={currentUserId}
                  onEdit={(taskId, newText, version) =>
                    onEditTask(column.id, taskId, newText, version)
                  }
                  onEditSubtitle={onEditSubtitle}
                  onDelete={() => onDeleteTask(task.id)}
                  onLock={onLock}
                  onUnlock={onUnlock}
                  onToggleFavorite={onToggleFavorite}
                />
              ))
            ) : (
              <EmptyTasks>Sin tareas</EmptyTasks>
            )}
            {provided.placeholder}
          </TasksList>
        )}
      </Droppable>

      {isAdding ? (
        <AddTaskForm onSubmit={handleAddTask}>
          <AddTaskInput
            type="text"
            value={newTaskText}
            onChange={(e) => { setNewTaskText(e.target.value); setLocalError(null); }}
            placeholder="Nombre de la tarea"
            autoFocus
          />
          {localError && <ErrorMsg>{localError}</ErrorMsg>}
          <AddTaskInput
            type="text"
            value={newTaskSubtitle}
            onChange={(e) => setNewTaskSubtitle(e.target.value)}
            placeholder="Subtítulo (opcional)"
          />
          <FormActions>
            <SubmitBtn type="submit" disabled={!newTaskText.trim()}>
              Añadir
            </SubmitBtn>
            <CancelBtn type="button" onClick={handleCancelAddTask}>
              Cancelar
            </CancelBtn>
          </FormActions>
        </AddTaskForm>
      ) : (
        <NewTaskBtn onClick={() => setIsAdding(true)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1v12M1 7h12" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Nueva tarea
        </NewTaskBtn>
      )}

      {showDeleteConfirm && (
        <DeleteBackdrop onClick={() => setShowDeleteConfirm(false)}>
          <DeleteBox onClick={(e) => e.stopPropagation()}>
            <DeleteTitle>Eliminar columna</DeleteTitle>
            <DeleteMsg>
              ¿Eliminar <strong>&ldquo;{column.title}&rdquo;</strong> y todas sus tareas? Esta acción no se puede deshacer.
            </DeleteMsg>
            <DeleteActions>
              <CancelDeleteBtn onClick={() => setShowDeleteConfirm(false)}>Cancelar</CancelDeleteBtn>
              <ConfirmDeleteBtn
                onClick={() => {
                  onDeleteColumn(column.id);
                  setShowDeleteConfirm(false);
                }}
              >
                Eliminar
              </ConfirmDeleteBtn>
            </DeleteActions>
          </DeleteBox>
        </DeleteBackdrop>
      )}
    </ColumnContainer>
  );
};

// ================================
// STYLES
// ================================

const ColumnContainer = styled.div`
  background: #ffffff;
  border-radius: 12px;
  padding: 16px;
  width: 100%;
  min-width: 0;
  border: 1px solid #f1f3f5;
  display: flex;
  flex-direction: column;
  min-height: 160px;
  scroll-snap-align: start;

  @media (min-width: 768px) {
    padding: 18px 20px;
    border-radius: 14px;
  }
`;

const ColumnHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ColumnTitle = styled.h2`
  font-size: 14px;
  font-weight: 700;
  color: #111827;
  margin: 0;

  @media (min-width: 768px) {
    font-size: 15px;
  }
`;

const TaskBadge = styled.span`
  background: #f3f4f6;
  color: #6b7280;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
`;

const DeleteColumnBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: #fee2e2;

    svg path {
      stroke: #ef4444;
    }
  }
`;

const TasksList = styled.div`
  flex: 1;
  min-height: 40px;
  overflow-y: auto;
  max-height: 60vh;
  padding-right: 2px;
  margin-bottom: 12px;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #e5e7eb;
    border-radius: 2px;
  }
`;

const EmptyTasks = styled.p`
  font-size: 13px;
  color: #9ca3af;
  text-align: center;
  padding: 16px 0;
  margin: 0;
`;

const AddTaskForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const AddTaskInput = styled.input`
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  box-sizing: border-box;
  color: #111827;
  background: #fafafa;
  transition: border-color 0.15s ease, background 0.15s ease;

  &:focus {
    border-color: #4f46e5;
    background: #ffffff;
    box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.08);
  }

  &::placeholder {
    color: #b0b7c3;
    font-weight: 400;
  }
`;

const ErrorMsg = styled.p`
  font-size: 12px;
  color: #ef4444;
  margin: 0;
  padding: 4px 0;
  font-weight: 500;
`;

const FormActions = styled.div`
  display: flex;
  gap: 6px;
`;

const SubmitBtn = styled.button`
  flex: 1;
  padding: 8px;
  background: #4f46e5;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover:not(:disabled) {
    background: #4338ca;
  }

  &:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }
`;

const CancelBtn = styled.button`
  padding: 8px 12px;
  background: transparent;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 13px;
  color: #6b7280;
  cursor: pointer;

  &:hover {
    background: #f9fafb;
  }
`;

const NewTaskBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: #6366f1;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  padding: 6px 4px;
  border-radius: 6px;
  width: fit-content;
  transition: color 0.15s ease;

  &:hover {
    color: #4f46e5;
  }
`;

const DeleteBackdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
`;

const DeleteBox = styled.div`
  background: white;
  border-radius: 14px;
  padding: 1.5rem;
  max-width: 360px;
  width: 90%;
  box-shadow: 0 16px 32px rgba(0, 0, 0, 0.14);
`;

const DeleteTitle = styled.h3`
  font-size: 16px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 0.5rem;
`;

const DeleteMsg = styled.p`
  font-size: 14px;
  color: #4b5563;
  margin: 0 0 1.25rem;
  line-height: 1.5;
`;

const DeleteActions = styled.div`
  display: flex;
  gap: 8px;
  justify-content: flex-end;
`;

const CancelDeleteBtn = styled.button`
  padding: 8px 16px;
  background: transparent;
  color: #6b7280;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;

  &:hover {
    background: #f9fafb;
  }
`;

const ConfirmDeleteBtn = styled.button`
  padding: 8px 16px;
  background: #ef4444;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: #dc2626;
  }
`;

export default Column;
