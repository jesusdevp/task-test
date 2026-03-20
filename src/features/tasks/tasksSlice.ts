import { createSlice, PayloadAction } from '@reduxjs/toolkit';

// Define the Task interface
export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  favorite: boolean;
  version: number; // For optimistic locking
  locked?: boolean; // Optional lock status
}

// Define the state structure using Record
interface TasksState {
  tasks: Record<string, Task>; // Map of taskId to task object
  columns: Record<string, string[]>; // Map of columnId to array of taskIds
}

// Initial state
const initialState: TasksState = {
  tasks: {},
  columns: {
    todo: [],
    in_progress: [],
    done: [],
  },
};

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    // Add a new task with optimistic locking version starting at 0
    addTask: (
      state,
      action: PayloadAction<Omit<Task, 'id' | 'version'>>
    ) => {
      const id = Math.random().toString(36).substr(2, 9);
      const task: Task = {
        ...action.payload,
        id,
        version: 0,
      };
      
      // Avoid duplicate task IDs (though our ID generation makes this unlikely)
      if (state.tasks[id]) {
        console.warn(`Task with ID ${id} already exists`);
        return;
      }
      
      state.tasks[id] = task;
      state.columns[task.status].push(id);
    },
    
    // Update an existing task with optimistic locking
    updateTask: (
      state,
      action: PayloadAction<Task>
    ) => {
      const { id, version, ...updates } = action.payload;
      
      // Check if task exists
      if (!state.tasks[id]) {
        console.warn(`Task with ID ${id} not found`);
        return;
      }
      
      // Optimistic locking: check if version matches
      if (state.tasks[id].version !== version) {
        console.warn(`Version mismatch for task ${id}. Expected ${state.tasks[id].version}, got ${version}`);
        // In a real app, you might want to show a conflict resolution UI
        return;
      }
      
      // Check if status is being updated (which requires moving between columns)
      const oldStatus = state.tasks[id].status;
      const newStatus = updates.status ?? oldStatus;
      
      // Update the task
      state.tasks[id] = {
        ...state.tasks[id],
        ...updates,
        version: state.tasks[id].version + 1, // Increment version for next update
      };
      
      // If status changed, move task between columns
      if (oldStatus !== newStatus) {
        // Remove from old column
        state.columns[oldStatus] = state.columns[oldStatus].filter(
          (taskId) => taskId !== id
        );
        // Add to new column
        state.columns[newStatus].push(id);
      }
    },
    
    // Delete a task
    deleteTask: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      if (state.tasks[id]) {
        const status = state.tasks[id].status;
        delete state.tasks[id];
        state.columns[status] = state.columns[status].filter(
          (taskId) => taskId !== id
        );
      }
    },
    
    // Move task between columns (optimistic locking version)
    moveTask: (
      state,
      action: PayloadAction<{
        taskId: string;
        source: string;
        destination: string;
        version: number;
      }>
    ) => {
      const { taskId, source, destination, version } = action.payload;
      
      // Check if task exists
      if (!state.tasks[taskId]) {
        console.warn(`Task with ID ${taskId} not found`);
        return;
      }
      
      // Optimistic locking: check if version matches
      if (state.tasks[taskId].version !== version) {
        console.warn(`Version mismatch for task ${taskId}. Expected ${state.tasks[taskId].version}, got ${version}`);
        return;
      }
      
      // Check if source column contains the task
      if (!state.columns[source]?.includes(taskId)) {
        console.warn(`Task ${taskId} not found in column ${source}`);
        return;
      }
      
      // Remove from source column
      state.columns[source] = state.columns[source].filter(
        (id) => id !== taskId
      );
      
      // Add to destination column
      if (!state.columns[destination]) {
        state.columns[destination] = [];
      }
      state.columns[destination].push(taskId);
      
      // Update task status and increment version
      state.tasks[taskId] = {
        ...state.tasks[taskId],
        status: destination as 'todo' | 'in_progress' | 'done',
        version: state.tasks[taskId].version + 1,
      };
    },
    
    // Toggle favorite status
    toggleFavorite: (
      state,
      action: PayloadAction<{ taskId: string; version: number }>
    ) => {
      const { taskId, version } = action.payload;
      
      if (!state.tasks[taskId]) {
        console.warn(`Task with ID ${taskId} not found`);
        return;
      }
      
      if (state.tasks[taskId].version !== version) {
        console.warn(`Version mismatch for task ${taskId}. Expected ${state.tasks[taskId].version}, got ${version}`);
        return;
      }
      
      state.tasks[taskId] = {
        ...state.tasks[taskId],
        favorite: !state.tasks[taskId].favorite,
        version: state.tasks[taskId].version + 1,
      };
    },
    
    // Lock task (set locked status) - for demonstration
    lockTask: (
      state,
      action: PayloadAction<{ taskId: string; version: number; locked: boolean }>
    ) => {
      const { taskId, version, locked } = action.payload;
      
      if (!state.tasks[taskId]) {
        console.warn(`Task with ID ${taskId} not found`);
        return;
      }
      
      if (state.tasks[taskId].version !== version) {
        console.warn(`Version mismatch for task ${taskId}. Expected ${state.tasks[taskId].version}, got ${version}`);
        return;
      }
      
      state.tasks[taskId] = {
        ...state.tasks[taskId],
        locked,
        version: state.tasks[taskId].version + 1,
      };
    },
  },
});

export const {
  addTask,
  updateTask,
  deleteTask,
  moveTask,
  toggleFavorite,
  lockTask,
} = tasksSlice.actions;
export default tasksSlice.reducer;