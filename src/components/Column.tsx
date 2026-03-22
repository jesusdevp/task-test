import React, { useState } from 'react';
import styled from 'styled-components';
import TaskCard from './TaskCard';
import { Droppable } from '@hello-pangea/dnd';

interface ColumnProps {
  column: {
    id: string;
    title: string;
    children: Array<{
      id: string;
      text: string;
      [key: string]: any;
    }>;
  };
  onAddTask: (columnId: string, taskName: string) => void;
  onEditTask: (columnId: string, taskId: string, newText: string) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteColumn: (columnId: string) => void;
}

const Column = ({ column, onAddTask, onEditTask, onDeleteTask, onDeleteColumn }: ColumnProps) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isEditingColumn, setIsEditingColumn] = useState(false);
  const [editColumnTitle, setEditColumnTitle] = useState(column.title);
  const [dropdownTaskId, setDropdownTaskId] = useState<string | null>(null);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskText.trim()) {
      onAddTask(column.id, newTaskText);
      setNewTaskText('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAddTask(e);
    }
  };

  const handleCancelAddTask = () => {
    setNewTaskText('');
    setIsAdding(false);
  };

  const handleToggleDropdown = (taskId: string) => {
    setDropdownTaskId(dropdownTaskId === taskId ? null : taskId);
  };

  const handleSaveColumnTitle = () => {
    // This would typically update the column name via Redux or props
    // For now, just exit edit mode
    setIsEditingColumn(false);
  };

  const handleCancelColumnTitle = () => {
    setEditColumnTitle(column.title);
    setIsEditingColumn(false);
  };

  return (
    <ColumnContainer>
      <ColumnHeader>
        <CheckboxWrapper>
          <input type="checkbox" className="column-checkbox" />
        </CheckboxWrapper>
        <div className="column-title-info">
          <h2 className="column-title">{column.title}</h2>
          <span className="task-badge">{column.children.length} tarea{column.children.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="column-actions">
          <button onClick={() => setIsEditingColumn(true)} className="edit-column-btn">
            Editar Nombre
          </button>
          <button onClick={() => onDeleteColumn(column.id)} className="delete-column-btn">
            ×
          </button>
        </div>
      </ColumnHeader>

      {/* Tasks List */}
      <TasksList>
        <Droppable droppableId={column.id}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              style={{ minHeight: '50px' }}
            >
              {column.children.length > 0 ? (
                column.children.map((task, index) => (
                  <TaskCard
                    key={task.id}
                    task={{
                      ...task,
                      subtitle: task.subtitle || 'En Flujos semanales',
                      date: task.date || 'Julio 12',
                      assignees: task.assignees || []
                    }}
                    index={index}
                    onEdit={(newText: string) =>
                      onEditTask(column.id, task.id, newText)
                    }
                    onDelete={() => onDeleteTask(task.id)}
                  />
                ))
              ) : (
                <div className="empty-state">
                  <p>Sin tareas</p>
                </div>
              )}

              {/* 🔥 IMPORTANTE */}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </TasksList>

      <AddTaskButton onClick={() => setIsAdding(true)}>
        <span>+</span> Nueva tarea
      </AddTaskButton>

      {/* Add Task Form - shown when clicking "+ Nueva tarea" */}
      {isAdding && (
        <AddTaskForm onSubmit={handleAddTask}>
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="¿Qué necesita hacerse?"
            onKeyPress={handleKeyPress}
            autoFocus
          />
          <button type="submit" disabled={!newTaskText.trim()}>
            {isAdding ? 'Añadiendo...' : 'Añadir Tarea'}
          </button>
          <button type="button" onClick={handleCancelAddTask}>
            Cancelar
          </button>
        </AddTaskForm>
      )}
    </ColumnContainer>
  );
};

// Styled Components
const ColumnContainer = styled.div`
  background: #f8f9fa;
  border-radius: 16px;
  padding: 20px;
  width: 320px;
  min-width: 300px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const ColumnHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
`;

const CheckboxWrapper = styled.div`
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  
  .column-checkbox {
    width: 100%;
    height: 100%;
    /* accent-color is not widely supported, using alternative */
    background-color: #2563eb;
    border-radius: 4px;
  }
`;

const TasksList = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
  padding-right: 4px;
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #cbd5e0;
    border-radius: 3px;
  }
`;

const AddTaskForm = styled.form`
  display: flex;
  gap: 0.5rem; /* 8px */
  margin-bottom: 1.5rem; /* 24px */
  align-items: stretch;
  
  input {
    flex: 1;
    min-width: 0;
    padding: 0.75rem 1rem; /* 12px 16px */
    border: 1px solid #d1d5db; /* gray-300 */
    border-radius: 0.5rem; /* 8px */
    font-size: 0.875rem; /* 14px */
    transition: all 0.2s ease;
    font-weight: 500;
    
    &:focus {
      outline: none;
      border-color: #3b82f6; /* blue-500 */
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
    }
    
    &::placeholder {
      color: #9ca3af; /* gray-400 */
    }
  }
  
  button[type="submit"] {
    padding: 0.75rem 1rem; /* 12px 16px */
    background: #10b981; /* emerald-500 */
    color: #ffffff;
    border: none;
    border-radius: 0.5rem; /* 8px */
    cursor: pointer;
    font-weight: 600;
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;
    
    &:hover {
      background: #059669; /* emerald-600 */
      transform: translateY(-2px);
      box-shadow: 0 4px 6px -1px rgba(16, 185, 129, 0.3);
    }
    
    &:disabled {
      background: #9ca3af; /* gray-400 */
      cursor: not-allowed;
    }
  }
  
  button[type="button"] {
    padding: 0.75rem 1rem; /* 12px 16px */
    background: transparent;
    color: #6b7280; /* gray-500 */
    border: 1px solid #d1d5db; /* gray-300 */
    border-radius: 0.5rem; /* 8px */
    cursor: pointer;
    transition: all 0.2s ease;
    
    &:hover {
      background: #f3f4f6; /* gray-100 */
    }
  }
  
  @media (max-width: 640px) {
    flex-direction: column;
    gap: 0.75rem; /* 12px */
  }
`;

const AddTaskButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: #2563eb;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  padding: 8px;
  border-radius: 6px;
  
  &:hover {
    color: #1d4ed8;
    text-decoration: underline;
  }
  
  span {
    font-size: 1.25rem;
  }
`;

export default Column;