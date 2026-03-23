'use client';

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { DragDropContext, DropResult } from '@hello-pangea/dnd';
import Column from './Column';
import { useAppSelector, useAppDispatch } from '@/hooks/store';
import { clearBoardError } from '@/store/slices/boardSlice';

interface BoardSectionProps {
  board: {
    id: string;
    title: string;
    collapsed?: boolean;
    children: any[];
  };
  isActive: boolean;
  boardIndex: number;
  currentUserId: string;
  onSetActive: (boardId: string) => void;
  onToggleCollapse: (boardId: string) => void;
  onRename: (boardId: string, newTitle: string) => void;
  onDelete: (boardId: string) => void;
  onAddColumn: (boardId: string, title: string) => void;
  onAddTask: (columnId: string, taskName: string, subtitle?: string) => void;
  onEditTask: (columnId: string, taskId: string, newText: string, version: number) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteColumn: (columnId: string) => void;
  onLock: (taskId: string, version: number) => void;
  onUnlock: (taskId: string, version: number) => void;
  onEditSubtitle: (taskId: string, subtitle: string, version: number) => void;
  onToggleFavorite: (taskId: string, version: number) => void;
  onDragEnd: (result: DropResult) => void;
}

const BoardSection = ({
  board,
  isActive,
  currentUserId,
  onSetActive,
  onToggleCollapse,
  onRename,
  onDelete,
  onAddColumn,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onDeleteColumn,
  onLock,
  onUnlock,
  onEditSubtitle,
  onToggleFavorite,
  onDragEnd,
}: BoardSectionProps) => {
  const dispatch = useAppDispatch();
  const boardError = useAppSelector((state) => state.board.error);

  const [isRenamingBoard, setIsRenamingBoard] = useState(false);
  const [renameValue, setRenameValue] = useState(board.title);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (boardError && isRenamingBoard) {
      setRenameError(boardError);
      dispatch(clearBoardError());
    }
  }, [boardError, isRenamingBoard, dispatch]);

  const makeActive = () => {
    if (!isActive) onSetActive(board.id);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (renameValue.trim()) {
      setRenameError(null);
      onRename(board.id, renameValue.trim());
      // Keep rename open until error or success confirmed via useEffect
      // Close immediately if no error expected (optimistic)
      setIsRenamingBoard(false);
    }
  };

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (newColumnTitle.trim()) {
      makeActive();
      onAddColumn(board.id, newColumnTitle.trim());
      setNewColumnTitle('');
      setIsAddingColumn(false);
    }
  };

  return (
    <Section>
      <SectionHeader onClick={() => onToggleCollapse(board.id)}>
        <HeaderLeft onClick={(e) => { if (isRenamingBoard) e.stopPropagation(); }}>
          <CollapseBtn
            $collapsed={!!board.collapsed}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </CollapseBtn>

          {isRenamingBoard ? (
            <RenameWrapper onClick={(e) => e.stopPropagation()}>
              <RenameForm onSubmit={handleRenameSubmit}>
                <RenameInput
                  value={renameValue}
                  onChange={(e) => { setRenameValue(e.target.value); setRenameError(null); }}
                  autoFocus
                  onBlur={() => { setIsRenamingBoard(false); setRenameError(null); }}
                />
              </RenameForm>
              {renameError && <RenameErrorMsg>{renameError}</RenameErrorMsg>}
            </RenameWrapper>
          ) : (
            <SectionTitle>{board.title}</SectionTitle>
          )}

          <BadgeGroup>
            <CountBadge>
              {board.children.length} Columna{board.children.length !== 1 ? 's' : ''}
            </CountBadge>
            <CountBadge>
              {board.children.reduce((acc: number, col: any) => acc + col.children.length, 0)} Tarea{board.children.reduce((acc: number, col: any) => acc + col.children.length, 0) !== 1 ? 's' : ''}
            </CountBadge>
          </BadgeGroup>
        </HeaderLeft>

        <HeaderRight onClick={(e) => { e.stopPropagation(); makeActive(); }}>
          <BoardMenuWrapper>
            <BoardMenuBtn onClick={() => setMenuOpen(!menuOpen)}>⋮</BoardMenuBtn>
            {menuOpen && (
              <BoardDropdown>
                <BoardMenuItem
                  onClick={() => { setRenameValue(board.title); setRenameError(null); setIsRenamingBoard(true); setMenuOpen(false); }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Renombrar
                </BoardMenuItem>
                <BoardMenuItemDanger
                  onClick={() => { setShowDeleteConfirm(true); setMenuOpen(false); }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6" /><path d="M14 11v6" />
                  </svg>
                  Eliminar tablero
                </BoardMenuItemDanger>
              </BoardDropdown>
            )}
          </BoardMenuWrapper>

          {!board.collapsed && (
            <AddColBtn onClick={() => setIsAddingColumn(true)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Nueva columna
            </AddColBtn>
          )}
        </HeaderRight>
      </SectionHeader>

      {!board.collapsed && (
        <SectionBody>
          <ColumnsScrollWrapper>
            <DragDropContext onDragEnd={onDragEnd}>
              <ColumnsRow $columnCount={board.children.length}>
                {board.children.map((column, index) => (
                  <Column
                    key={column.id}
                    column={column}
                    columnIndex={index}
                    currentUserId={currentUserId}
                    onAddTask={(columnId, taskName, subtitle) => {
                      makeActive();
                      onAddTask(columnId, taskName, subtitle);
                    }}
                    onEditTask={(columnId, taskId, newText, version) => {
                      makeActive();
                      onEditTask(columnId, taskId, newText, version);
                    }}
                    onEditSubtitle={onEditSubtitle}
                    onDeleteTask={(taskId) => {
                      makeActive();
                      onDeleteTask(taskId);
                    }}
                    onToggleFavorite={onToggleFavorite}
                    onDeleteColumn={(columnId) => {
                      makeActive();
                      onDeleteColumn(columnId);
                    }}
                    onLock={onLock}
                    onUnlock={onUnlock}
                  />
                ))}

                {isAddingColumn && (
                  <NewColumnForm onSubmit={handleAddColumn}>
                    <NewColumnInput
                      type="text"
                      value={newColumnTitle}
                      onChange={(e) => setNewColumnTitle(e.target.value)}
                      placeholder="Ej. En revisión, Testing..."
                      autoFocus
                    />
                    <NewColumnActions>
                      <SubmitColBtn type="submit" disabled={!newColumnTitle.trim()}>
                        Añadir
                      </SubmitColBtn>
                      <CancelColBtn
                        type="button"
                        onClick={() => { setNewColumnTitle(''); setIsAddingColumn(false); }}
                      >
                        Cancelar
                      </CancelColBtn>
                    </NewColumnActions>
                  </NewColumnForm>
                )}
              </ColumnsRow>
            </DragDropContext>
          </ColumnsScrollWrapper>
        </SectionBody>
      )}

      {showDeleteConfirm && (
        <DeleteConfirmBackdrop onClick={() => setShowDeleteConfirm(false)}>
          <DeleteConfirmBox onClick={(e) => e.stopPropagation()}>
            <DeleteConfirmIcon>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </DeleteConfirmIcon>
            <DeleteConfirmTitle>Eliminar tablero</DeleteConfirmTitle>
            <DeleteConfirmMsg>
              ¿Estás seguro de que deseas eliminar <strong>&ldquo;{board.title}&rdquo;</strong>?
              <br /><br />
              Se eliminarán permanentemente:
              <WarningList>
                <li>Todas las columnas del tablero</li>
                <li>Todas las tareas en cada columna</li>
                <li>Todos los favoritos asociados</li>
              </WarningList>
              Esta acción no se puede deshacer.
            </DeleteConfirmMsg>
            <DeleteConfirmActions>
              <CancelDeleteBtn onClick={() => setShowDeleteConfirm(false)}>
                Cancelar
              </CancelDeleteBtn>
              <ConfirmDeleteBtn
                onClick={() => { onDelete(board.id); setShowDeleteConfirm(false); }}
              >
                Sí, eliminar todo
              </ConfirmDeleteBtn>
            </DeleteConfirmActions>
          </DeleteConfirmBox>
        </DeleteConfirmBackdrop>
      )}
    </Section>
  );
};

// ================================
// STYLES
// ================================

const Section = styled.div`
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #f1f3f5;
  margin-bottom: 1.25rem;
  overflow: hidden;

  @media (min-width: 768px) {
    border-radius: 16px;
    margin-bottom: 1.5rem;
  }
`;

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  cursor: pointer;
  transition: background 0.1s ease;
  &:hover { background: #fafafa; }

  @media (min-width: 768px) {
    padding: 1.25rem 1.5rem;
  }
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const CollapseBtn = styled.button<{ $collapsed: boolean }>`
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: #6b7280;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 6px;
  transform: ${({ $collapsed }) => ($collapsed ? 'rotate(-90deg)' : 'rotate(0deg)')};
  transition: transform 0.2s ease;

  &:hover {
    background: #f3f4f6;
  }
`;

const SectionTitle = styled.h2`
  font-size: 1.1rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 160px;

  @media (min-width: 480px) {
    max-width: 240px;
    font-size: 1.25rem;
  }

  @media (min-width: 768px) {
    font-size: 1.5rem;
    max-width: 400px;
  }
`;

const RenameWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const RenameForm = styled.form``;

const RenameInput = styled.input`
  font-size: 1.75rem;
  font-weight: 700;
  color: #111827;
  border: none;
  border-bottom: 2px solid #4f46e5;
  outline: none;
  background: transparent;
  padding: 0 4px;
  width: 240px;
  &::placeholder { color: #b0b7c3; font-weight: 400; }
`;

const RenameErrorMsg = styled.p`
  font-size: 12px;
  color: #ef4444;
  margin: 0;
  font-weight: 500;
`;

const BadgeGroup = styled.div`
  display: flex;
  gap: 6px;
`;

const CountBadge = styled.span`
  font-size: 12px;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2px 10px;
  border-radius: 9999px;
  font-weight: 500;
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const BoardMenuWrapper = styled.div`
  position: relative;
`;

const BoardMenuBtn = styled.button`
  width: 32px;
  height: 32px;
  background: none;
  border: none;
  color: #9ca3af;
  font-size: 20px;
  cursor: pointer;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: #f3f4f6;
    color: #374151;
  }
`;

const BoardDropdown = styled.div`
  position: absolute;
  top: 36px;
  right: 0;
  background: white;
  border: 0.5px solid #e5e7eb;
  border-radius: 10px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  z-index: 30;
  min-width: 160px;
`;

const BoardMenuItem = styled.button`
  width: 100%;
  padding: 10px 14px;
  background: none;
  border: none;
  text-align: left;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;

  &:hover {
    background: #f3f4f6;
  }
`;

const BoardMenuItemDanger = styled(BoardMenuItem)`
  color: #ef4444;

  &:hover {
    background: #fee2e2;
  }
`;

const AddColBtn = styled.button`
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  height: 32px;
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #495057;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.1s ease, border-color 0.1s ease;
  &:hover { background: #e9ecef; border-color: #dee2e6; }

  @media (min-width: 640px) {
    display: flex;
  }
`;

const SectionBody = styled.div`
  padding: 0 1rem 1rem;
  border-top: 1px solid #f8f9fa;

  @media (min-width: 768px) {
    padding: 0 1.5rem 1.5rem;
  }
`;

const ColumnsScrollWrapper = styled.div`
  overflow-x: auto;
  overflow-y: visible;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 4px;

  &::-webkit-scrollbar { height: 4px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb { background: #dee2e6; border-radius: 2px; }
`;

const ColumnsRow = styled.div<{ $columnCount: number }>`
  display: ${({ $columnCount }) => $columnCount > 3 ? 'flex' : 'grid'};
  grid-template-columns: repeat(auto-fill, minmax(272px, 1fr));
  flex-direction: row;
  gap: 1rem;
  padding-top: 1rem;
  padding-bottom: 0.5rem;
  width: ${({ $columnCount }) => $columnCount > 3 ? 'max-content' : '100%'};
  min-width: ${({ $columnCount }) => $columnCount > 3 ? '100%' : 'unset'};

  & > * {
    width: ${({ $columnCount }) => $columnCount > 3 ? '280px' : 'unset'};
    flex-shrink: 0;
  }

  @media (min-width: 768px) {
    display: ${({ $columnCount }) => $columnCount > 4 ? 'flex' : 'grid'};
    grid-template-columns: repeat(auto-fill, minmax(292px, 1fr));
    gap: 1.25rem;
    padding-top: 1.25rem;
    width: ${({ $columnCount }) => $columnCount > 4 ? 'max-content' : '100%'};
    min-width: ${({ $columnCount }) => $columnCount > 4 ? '100%' : 'unset'};

    & > * {
      width: ${({ $columnCount }) => $columnCount > 4 ? '300px' : 'unset'};
    }
  }
`;

const NewColumnForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 260px;
  width: 272px;
  padding-top: 4px;
  scroll-snap-align: start;
  align-self: start;

  @media (min-width: 768px) {
    width: 292px;
  }
`;

const NewColumnInput = styled.input`
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  color: #111827;
  background: #fafafa;
  transition: border-color 0.15s ease;
  &::placeholder { color: #b0b7c3; font-weight: 400; }
  &:focus { border-color: #4f46e5; background: #ffffff; }
`;

const NewColumnActions = styled.div`
  display: flex;
  gap: 6px;
`;

const SubmitColBtn = styled.button`
  padding: 6px 14px;
  background: #4f46e5;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background: #4338ca;
  }
`;

const CancelColBtn = styled.button`
  padding: 6px 14px;
  background: transparent;
  color: #6b7280;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;

  &:hover {
    background: #f9fafb;
  }
`;

const DeleteConfirmBackdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
`;

const DeleteConfirmBox = styled.div`
  background: white;
  border-radius: 16px;
  padding: 2rem;
  max-width: 420px;
  width: 90%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
`;

const DeleteConfirmIcon = styled.div`
  display: flex;
  justify-content: center;
  margin-bottom: 1rem;
`;

const DeleteConfirmTitle = styled.h3`
  font-size: 18px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 0.75rem;
  text-align: center;
`;

const DeleteConfirmMsg = styled.p`
  font-size: 14px;
  color: #4b5563;
  margin: 0 0 1.5rem;
  line-height: 1.6;
  text-align: center;
`;

const WarningList = styled.ul`
  text-align: left;
  margin: 0.75rem auto;
  display: inline-block;
  color: #ef4444;
  font-weight: 500;
  padding-left: 1.25rem;

  li {
    margin-bottom: 4px;
  }
`;

const DeleteConfirmActions = styled.div`
  display: flex;
  justify-content: center;
  gap: 10px;
`;

const CancelDeleteBtn = styled.button`
  padding: 9px 20px;
  background: transparent;
  color: #6b7280;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: #f9fafb;
  }
`;

const ConfirmDeleteBtn = styled.button`
  padding: 9px 20px;
  background: #ef4444;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: #dc2626;
  }
`;

export default BoardSection;
