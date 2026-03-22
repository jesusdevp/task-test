import React, { useState } from 'react';
import styled from 'styled-components';
import { Draggable } from '@hello-pangea/dnd';

interface Task {
  id: string;
  text: string;
  subtitle?: string;
  date?: string;
  assignees?: Array<{ url?: string; initials?: string }>;
}

interface TaskCardProps {
  task: Task;
  onEdit: (taskId: string, newText: string) => void;
  onDelete: (taskId: string) => void;
  index: number;
}

const TaskCard = ({ task, onEdit, onDelete, index }: TaskCardProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editText.trim()) {
      onEdit(task.id, editText);
      setIsEditing(false);
    }
  };

  return (
    <Draggable draggableId={`task-${task.id}`} index={index}>
      {(provided, snapshot) => (
        <TaskCardStyled
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          $isDragging={snapshot.isDragging}
          $isEditing={isEditing}
        >
          {isEditing ? (
            <TaskEditForm onSubmit={handleSave}>
              <input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                autoFocus
              />
              <button type="submit">Guardar</button>
              <button type="button" onClick={() => setIsEditing(false)}>
                Cancelar
              </button>
            </TaskEditForm>
          ) : (
            <>
              <div className="task-content">
                <div className="drag-handle">⋮⋮</div>

                <div className="task-title">{task.text}</div>

                <div
                  className="task-menu"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                >
                  ⋮
                </div>
              </div>

              <div className="task-subtitle">
                {task.subtitle || 'En Flujos semanales'}
              </div>

              <div className="task-footer">
                <div className="avatars">
                  {task.assignees && task.assignees.length > 0 ? (
                    task.assignees.map((a, i) => (
                      <Avatar key={i} url={a.url} initials={a.initials} />
                    ))
                  ) : (
                    <>
                      <span>👤</span>
                      <span>👤</span>
                    </>
                  )}
                </div>

                <div className="date-badge">
                  📅 {task.date || 'Julio 12'}
                </div>
              </div>
            </>
          )}

          {/* Dropdown */}
          {dropdownOpen && (
            <DropdownMenu>
              <MenuItem
                onClick={() => {
                  setDropdownOpen(false);
                  setIsEditing(true);
                }}
              >
                Cambiar nombre
              </MenuItem>

              <MenuItem
                onClick={() => {
                  setDropdownOpen(false);
                  onDelete(task.id);
                }}
              >
                Eliminar
              </MenuItem>
            </DropdownMenu>
          )}
        </TaskCardStyled>
      )}
    </Draggable>
  );
};

// ================================
// STYLES
// ================================

const TaskCardStyled = styled.div<{
  $isDragging: boolean;
  $isEditing: boolean;
}>`
  background: #ffffff;
  border-radius: 12px;
  padding: 16px;
  position: relative;
  cursor: grab;
  transition: all 0.2s ease;
  border: 1px solid #f3f4f6;

  &:hover {
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
    transform: translateY(-2px);
  }

  ${({ $isDragging }) =>
    $isDragging &&
    `
    opacity: 0.6;
    border: 2px dashed #3b82f6;
    transform: rotate(1deg);
  `}

  ${({ $isEditing }) =>
    $isEditing &&
    `
    border: 2px solid #3b82f6;
  `}

  .task-content {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .drag-handle {
    cursor: grab;
    color: #9ca3af;
    font-size: 14px;
  }

  .task-title {
    flex: 1;
    font-weight: 600;
    font-size: 14px;
    color: #111827;
    word-break: break-word;
  }

  .task-menu {
    cursor: pointer;
    color: #9ca3af;
    padding: 4px;
    border-radius: 4px;

    &:hover {
      background: #f3f4f6;
      color: #6b7280;
    }
  }

  .task-subtitle {
    font-size: 12px;
    color: #6b7280;
    margin-bottom: 8px;
  }

  .task-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .avatars {
    display: flex;
    gap: -4px;

    span {
      width: 24px;
      height: 24px;
      background: #e5e7eb;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      border: 2px solid white;
    }
  }

  .date-badge {
    font-size: 12px;
    background: #f3f4f6;
    padding: 4px 8px;
    border-radius: 6px;
    color: #374151;
  }
`;

const DropdownMenu = styled.div`
  position: absolute;
  top: 40px;
  right: 8px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 6px 16px rgba(0,0,0,0.1);
  overflow: hidden;
  z-index: 20;
`;

const MenuItem = styled.button`
  width: 100%;
  padding: 10px 14px;
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
  font-size: 14px;

  &:hover {
    background: #f3f4f6;
  }
`;

const TaskEditForm = styled.form`
  display: flex;
  gap: 6px;

  input {
    flex: 1;
    padding: 6px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
  }

  button {
    padding: 6px 10px;
    border-radius: 6px;
    border: none;
    cursor: pointer;
  }
`;

const Avatar = styled.div<{ url?: string; initials?: string }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #ddd;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;

  ${({ url }) =>
    url &&
    `
    background-image: url(${url});
    background-size: cover;
    background-position: center;
  `}
`;

export default TaskCard;