import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Draggable } from '@hello-pangea/dnd';
import type { TaskNode } from '@/store/slices/boardSlice';
import { forceUnlockTask } from '@/store/slices/boardSlice';
import { useAppDispatch } from '@/hooks/store';

interface TaskCardProps {
  task: TaskNode;
  index: number;
  currentUserId: string;
  onEdit: (taskId: string, newText: string, version: number) => void;
  onEditSubtitle: (taskId: string, subtitle: string, version: number) => void;
  onDelete: () => void;
  onLock: (taskId: string, version: number) => void;
  onUnlock: (taskId: string, version: number) => void;
  onToggleFavorite: (taskId: string, version: number) => void;
}

const formatDate = (iso: string): string => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('es-ES', { month: 'long', day: 'numeric' });
  } catch {
    return '';
  }
};

const TaskCard = ({
  task,
  index,
  currentUserId,
  onEdit,
  onEditSubtitle,
  onDelete,
  onLock,
  onUnlock,
  onToggleFavorite,
}: TaskCardProps) => {
  const dispatch = useAppDispatch();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingSubtitle, setIsEditingSubtitle] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const [editSubtitle, setEditSubtitle] = useState(task.subtitle);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (isEditingTitle || isEditingSubtitle) {
        dispatch(forceUnlockTask({ taskId: task.id }));
      }
    };
  }, [isEditingTitle, isEditingSubtitle, task.id, dispatch]);

  const handleStartEditTitle = () => {
    onLock(task.id, task.version);
    setEditText(task.text);
    setIsEditingTitle(true);
    setDropdownOpen(false);
  };

  const handleSaveTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (editText.trim()) {
      onEdit(task.id, editText.trim(), task.version);
      onUnlock(task.id, task.version + 1);
      setIsEditingTitle(false);
    }
  };

  const handleCancelTitle = () => {
    onUnlock(task.id, task.version);
    setEditText(task.text);
    setIsEditingTitle(false);
  };

  const handleStartEditSubtitle = () => {
    setEditSubtitle(task.subtitle);
    setIsEditingSubtitle(true);
    setDropdownOpen(false);
  };

  const handleSaveSubtitle = (e: React.FormEvent) => {
    e.preventDefault();
    onEditSubtitle(task.id, editSubtitle.trim(), task.version);
    setIsEditingSubtitle(false);
  };

  const handleCancelSubtitle = () => {
    setEditSubtitle(task.subtitle);
    setIsEditingSubtitle(false);
  };

  const isLocked = !!task.lockedBy && task.lockedBy !== currentUserId;

  return (
    <Draggable draggableId={`task-${task.id}`} index={index}>
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          $isDragging={snapshot.isDragging}
          $isLocked={isLocked}
          $isOptimistic={!!task.optimistic}
        >
          <CardTop>
            <DragIndicator>
              <svg width="12" height="16" viewBox="0 0 12 16" fill="none">
                <circle cx="3" cy="3" r="1.5" fill="#d1d5db" />
                <circle cx="9" cy="3" r="1.5" fill="#d1d5db" />
                <circle cx="3" cy="8" r="1.5" fill="#d1d5db" />
                <circle cx="9" cy="8" r="1.5" fill="#d1d5db" />
                <circle cx="3" cy="13" r="1.5" fill="#d1d5db" />
                <circle cx="9" cy="13" r="1.5" fill="#d1d5db" />
              </svg>
            </DragIndicator>

            <CardBody>
              {isEditingTitle ? (
                <EditForm onSubmit={handleSaveTitle}>
                  <EditInput
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    autoFocus
                  />
                  <EditActions>
                    <SaveBtn type="submit" disabled={!editText.trim()}>Guardar</SaveBtn>
                    <CancelEditBtn type="button" onClick={handleCancelTitle}>Cancelar</CancelEditBtn>
                  </EditActions>
                </EditForm>
              ) : (
                <CardTitle>{task.text}</CardTitle>
              )}

              {isEditingSubtitle ? (
                <EditForm onSubmit={handleSaveSubtitle}>
                  <EditInput
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    placeholder="Descripcion..."
                    autoFocus
                  />
                  <EditActions>
                    <SaveBtn type="submit">Guardar</SaveBtn>
                    <CancelEditBtn type="button" onClick={handleCancelSubtitle}>Cancelar</CancelEditBtn>
                  </EditActions>
                </EditForm>
              ) : (
                <CardSubtitle
                  onClick={handleStartEditSubtitle}
                  $empty={!task.subtitle}
                >
                  {task.subtitle || 'Añadir descripcion...'}
                </CardSubtitle>
              )}
            </CardBody>

            <MenuWrapper>
              <MenuBtn
                onClick={(e) => { e.stopPropagation(); setDropdownOpen((p) => !p); }}
                aria-label="Opciones"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="2" r="1.2" fill="#9ca3af" />
                  <circle cx="7" cy="7" r="1.2" fill="#9ca3af" />
                  <circle cx="7" cy="12" r="1.2" fill="#9ca3af" />
                </svg>
              </MenuBtn>
              {dropdownOpen && (
                <DropdownMenu>
                  <MenuItem onClick={handleStartEditTitle}>Cambiar nombre</MenuItem>
                  <MenuItem onClick={handleStartEditSubtitle}>Editar descripcion</MenuItem>
                  <MenuItem
                    $danger
                    onClick={() => {
                      setDropdownOpen(false);
                      onDelete();
                    }}
                  >
                    Eliminar
                  </MenuItem>
                </DropdownMenu>
              )}
            </MenuWrapper>
          </CardTop>

          {isLocked && (
            <LockedBadge>Editando: {task.lockedBy}</LockedBadge>
          )}

          {task.optimistic && (
            <OptimisticBadge>Guardando...</OptimisticBadge>
          )}

          <CardFooter>
            <Avatars>
              {task.assignees && task.assignees.length > 0 ? (
                task.assignees.slice(0, 3).map((a, i) => (
                  <AvatarCircle key={i} $offset={i} $url={a.url}>
                    {!a.url && (a.initials || '?')}
                  </AvatarCircle>
                ))
              ) : (
                <>
                  <AvatarCircle $offset={0} $color="#c7d2fe">JR</AvatarCircle>
                  <AvatarCircle $offset={1} $color="#fde68a">AM</AvatarCircle>
                </>
              )}
            </Avatars>

            <CardActions>
              <FavoriteBtn
                onClick={(e) => { e.stopPropagation(); onToggleFavorite(task.id, task.version); }}
                $active={!!task.favorite}
                aria-label="Favorito"
              >
                {task.favorite ? '★' : '☆'}
              </FavoriteBtn>

              {task.createdAt && (
                <DateBadge>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <rect x="1" y="2" width="10" height="9" rx="1.5" stroke="#9ca3af" strokeWidth="1.2" />
                    <path d="M4 1v2M8 1v2" stroke="#9ca3af" strokeWidth="1.2" strokeLinecap="round" />
                    <path d="M1 5h10" stroke="#9ca3af" strokeWidth="1.2" />
                  </svg>
                  {formatDate(task.createdAt)}
                </DateBadge>
              )}
            </CardActions>
          </CardFooter>
        </Card>
      )}
    </Draggable>
  );
};

// ================================
// STYLES
// ================================

const Card = styled.div<{ $isDragging: boolean; $isLocked: boolean; $isOptimistic?: boolean }>`
  background: ${({ $isOptimistic }) => $isOptimistic ? '#fafbff' : '#ffffff'};
  border-radius: 10px;
  padding: 12px 14px;
  border: 1px solid ${({ $isLocked, $isOptimistic }) =>
    $isLocked ? '#fde68a' : $isOptimistic ? '#c7d2fe' : '#eaecf0'};
  cursor: ${({ $isOptimistic }) => $isOptimistic ? 'default' : 'grab'};
  transition: box-shadow 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
  position: relative;
  user-select: none;
  overflow: visible;
  margin-bottom: 10px;
  opacity: ${({ $isOptimistic }) => $isOptimistic ? 0.85 : 1};

  ${({ $isDragging }) => $isDragging && `
    box-shadow: 0 12px 32px rgba(79,70,229,0.15);
    border-color: #c7d2fe;
    transform: rotate(1deg) scale(1.02);
    opacity: 0.95;
  `}

  &:hover {
    box-shadow: ${({ $isOptimistic }) =>
      $isOptimistic ? 'none' : '0 2px 12px rgba(0,0,0,0.07)'};
    border-color: ${({ $isOptimistic }) => $isOptimistic ? '#c7d2fe' : '#d1d5db'};
  }
  &:active { cursor: ${({ $isOptimistic }) => $isOptimistic ? 'default' : 'grabbing'}; }

  @media (min-width: 768px) {
    padding: 14px 16px;
    border-radius: 12px;
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
`;

const DragIndicator = styled.div`
  flex-shrink: 0;
  margin-top: 2px;
  opacity: 0.4;
`;

const CardBody = styled.div`
  flex: 1;
  min-width: 0;
`;

const CardTitle = styled.p`
  margin: 0 0 4px;
  font-size: 13px;
  font-weight: 600;
  color: #111827;
  line-height: 1.4;
  word-break: break-word;
`;

const CardSubtitle = styled.p<{ $empty: boolean }>`
  margin: 0;
  font-size: 11px;
  color: ${({ $empty }) => ($empty ? '#d1d5db' : '#9ca3af')};
  cursor: pointer;
  font-style: ${({ $empty }) => ($empty ? 'italic' : 'normal')};

  &:hover {
    color: #6b7280;
  }
`;

const MenuWrapper = styled.div`
  position: relative;
  flex-shrink: 0;
`;

const MenuBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: #f3f4f6;
  }
`;

const DropdownMenu = styled.div`
  position: absolute;
  top: 28px;
  right: 0;
  background: white;
  border: 0.5px solid #e5e7eb;
  border-radius: 10px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
  overflow: visible;
  z-index: 9999;
  min-width: 190px;
`;

const MenuItem = styled.button<{ $danger?: boolean }>`
  width: 100%;
  padding: 9px 14px;
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
  font-size: 13px;
  color: ${({ $danger }) => ($danger ? '#ef4444' : '#374151')};
  transition: background 0.1s ease;

  &:hover {
    background: ${({ $danger }) => ($danger ? '#fef2f2' : '#f3f4f6')};
  }
`;

const LockedBadge = styled.div`
  font-size: 11px;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #f59e0b;
  border-radius: 4px;
  padding: 2px 6px;
  margin-bottom: 8px;
  display: inline-block;
`;

const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Avatars = styled.div`
  display: flex;
  position: relative;
  height: 24px;
  width: 44px;
`;

const AvatarCircle = styled.div<{
  $offset: number;
  $url?: string;
  $color?: string;
}>`
  position: absolute;
  left: ${({ $offset }) => $offset * 16}px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid white;
  background: ${({ $url, $color }) =>
    $url ? `url(${$url}) center/cover` : ($color || '#e5e7eb')};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 8px;
  font-weight: 700;
  color: #374151;
  overflow: hidden;
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.15s ease;
  ${Card}:hover & {
    opacity: 1;
  }
`;

const FavoriteBtn = styled.button<{ $active: boolean }>`
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: ${({ $active }) => ($active ? '#f59e0b' : '#d1d5db')};
  padding: 0;
  line-height: 1;
  transition: color 0.15s ease;

  &:hover {
    color: #f59e0b;
  }
`;

const DateBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #6b7280;
  background: #f9fafb;
  border: 1px solid #f0f0f0;
  padding: 3px 8px;
  border-radius: 6px;
`;

const EditForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 4px;
`;

const EditInput = styled.input`
  padding: 7px 10px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  width: 100%;
  box-sizing: border-box;
  color: #111827;
  background: #fafafa;
  transition: border-color 0.15s ease;
  &::placeholder { color: #b0b7c3; font-weight: 400; }
  &:focus { border-color: #4f46e5; background: #ffffff; }
`;

const EditActions = styled.div`
  display: flex;
  gap: 6px;
`;

const SaveBtn = styled.button`
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  background: #4f46e5;
  color: white;
  transition: background 0.15s ease;

  &:hover:not(:disabled) {
    background: #4338ca;
  }

  &:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }
`;

const CancelEditBtn = styled.button`
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  background: #f3f4f6;
  color: #374151;
  transition: background 0.15s ease;

  &:hover {
    background: #e5e7eb;
  }
`;

const OptimisticBadge = styled.div`
  font-size: 10px;
  color: #6366f1;
  background: #eef2ff;
  border: 1px solid #e0e7ff;
  border-radius: 4px;
  padding: 2px 6px;
  margin-bottom: 4px;
  display: inline-block;
  font-weight: 500;
  animation: pulse 1s ease-in-out infinite;

  @keyframes pulse {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }
`;

export default TaskCard;
