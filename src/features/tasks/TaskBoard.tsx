import React from 'react';
import { useAppSelector, useAppDispatch } from '@/hooks/store';
import { addTask, deleteTask, moveTask, updateTask, toggleFavorite } from './tasksSlice';
import type { RootState } from '@/store/store';

// Simple example component showing how to use the tasks slice
export const TaskBoard: React.FC = () => {
  const { tasks, columns } = useAppSelector((state: RootState) => state.tasks);
  const dispatch = useAppDispatch();

  // Example: Add a new task
  const handleAddTask = () => {
    dispatch(addTask({
      title: 'New Task',
      description: 'Task description',
      status: 'todo',
      favorite: false,
    }));
  };

  // Example: Update a task (first task if exists)
  const handleUpdateTask = () => {
    const firstTaskId = Object.keys(tasks)[0];
    if (firstTaskId) {
      const currentTask = tasks[firstTaskId];
      if (currentTask) {
        dispatch(updateTask({
          ...currentTask,
          title: 'Updated Task',
          status: 'in_progress',
          version: currentTask.version,
        }));
      }
    }
  };

  // Example: Delete a task (first task if exists)
  const handleDeleteTask = () => {
    const firstTaskId = Object.keys(tasks)[0];
    if (firstTaskId) {
      dispatch(deleteTask(firstTaskId));
    }
  };

  // Example: Move a task from todo to in_progress
  const handleMoveTask = () => {
    const todoTaskIds = columns.todo;
    if (todoTaskIds.length > 0) {
      const taskId = todoTaskIds[0];
      const task = tasks[taskId];
      if (task) {
        dispatch(moveTask({
          taskId,
          source: 'todo',
          destination: 'in_progress',
          version: task.version,
        }));
      }
    }
  };

  // Example: Toggle favorite
  const handleToggleFavorite = () => {
    const firstTaskId = Object.keys(tasks)[0];
    if (firstTaskId) {
      const task = tasks[firstTaskId];
      if (task) {
        dispatch(toggleFavorite({
          taskId: firstTaskId,
          version: task.version,
        }));
      }
    }
  };

  return (
    <div>
      <h2>Task Board</h2>
      <div>
        <button onClick={handleAddTask}>Add Task</button>
        <button onClick={handleUpdateTask}>Update Task</button>
        <button onClick={handleDeleteTask}>Delete Task</button>
        <button onClick={handleMoveTask}>Move Task</button>
        <button onClick={handleToggleFavorite}>Toggle Favorite</button>
      </div>
      
      <div>
        <h3>Tasks ({Object.keys(tasks).length})</h3>
        <pre>{JSON.stringify(tasks, null, 2)}</pre>
      </div>
      
      <div>
        <h3>Columns</h3>
        <pre>{JSON.stringify(columns, null, 2)}</pre>
      </div>
    </div>
  );
};