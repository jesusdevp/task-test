import { createSlice, nanoid, createAsyncThunk } from '@reduxjs/toolkit';
import { loadState, saveState } from '@/utils/storage';

// Function to validate task name (allows special characters)
const validateTaskName = (name) => {
  // Allow letters, numbers, spaces, and basic special characters
  const pattern = /^[a-zA-Z0-9\s\-_@.!#$%^&*()]+$/;
  return pattern.test(name);
};

// Function to generate a unique ID based on date, user, and hash
const generateTaskId = (user) => {
  // Check if we're in the browser to avoid SSR issues with crypto-js
  if (typeof window !== 'undefined' && typeof require !== 'undefined') {
    const date = new Date().toISOString();
    const hash = require('crypto-js').SHA256(date + user).toString(require('crypto-js').enc.Hex);
    return `${date}-${user}-${hash.substring(0, 8)}`;
  }
  // Fallback for server side (shouldn't be used for actual task creation in SSR)
  return `temp-${Date.now()}-${user}`;
};

// Async thunk for validating task name with backend
export const validateTaskNameAsync = createAsyncThunk(
  'board/validateTaskName',
  async (taskName: string, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/tasks/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ taskName }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        return rejectWithValue(errorData.error || 'Validation failed');
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue('Network error');
    }
  }
);

// Initial state with tree structure
const initialState = {
  // Tree structure: board -> columns -> tasks
  boardTree: {
    id: 'board',
    type: 'board',
    children: [] // Will contain column nodes
  },
  // Current user (in real app, this would come from auth)
  currentUser: 'demo-user',
  // Loading and error states
  loading: false,
  error: null,
  // For persistence, we'll load from localStorage
};

const boardSlice = createSlice({
  name: 'board',
  initialState,
  reducers: {
     // Initialize board from localStorage
    initBoard: (state, action) => {
      // Set loading to true while we check for saved data
      state.loading = true;
      state.error = null;
      
      try {
        // Load state from localStorage with compression
        const savedState = loadState();
        
        if (savedState) {
          state.boardTree = savedState.boardTree;
          state.currentUser = savedState.currentUser || state.currentUser;
        } else {
          // Initialize with default columns for a new board
          // Use a simple counter for column IDs to avoid hydration mismatches
          // In a real app, you might use a proper UUID library or server-generated IDs
          let columnIdCounter = 0;
          const generateColumnId = () => {
            columnIdCounter++;
            return `col-${columnIdCounter}`;
          };
          
          state.boardTree.children = [
            { id: generateColumnId(), type: 'column', title: 'Por hacer', children: [] },
            { id: generateColumnId(), type: 'column', title: 'En progreso', children: [] },
            { id: generateColumnId(), type: 'column', title: 'Completadas', children: [] }
          ];
        }
      } catch (e) {
        console.error('Failed to load board state', e);
        state.error = 'Failed to load saved board data';
        // Fall back to default columns
        state.boardTree.children = [
          { id: `col-${nanoid()}`, type: 'column', title: 'Por hacer', children: [] },
          { id: `col-${nanoid()}`, type: 'column', title: 'En progreso', children: [] },
          { id: `col-${nanoid()}`, type: 'column', title: 'Completadas', children: [] }
        ];
      } finally {
        // Always set loading to false when we're done
        state.loading = false;
      }
    },
    // Set loading state
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    // Set error state
    setError: (state, action) => {
      state.error = action.payload;
    },
    // Clear error state
    clearError: (state) => {
      state.error = null;
    },
    // Add a new column
    addColumn: (state, action) => {
      const { title } = action.payload;
      // Use nanoid for consistent ID generation across server/client
      const columnId = `col-${nanoid()}`;
      const newColumn = {
        id: columnId,
        type: 'column',
        title: title,
        children: [] // tasks will go here
      };
      state.boardTree.children = [...state.boardTree.children, newColumn];
    },
    // Remove a column
    removeColumn: (state, action) => {
      const { columnId } = action.payload;
      state.boardTree.children = state.boardTree.children.filter(col => col.id !== columnId);
    },
    // Add a task to a column
    addTask: (state, action) => {
      const { columnId, taskName } = action.payload;
      
      // Validate task name
      if (!validateTaskName(taskName)) {
        throw new Error('Task name contains invalid characters');
      }
      
      // Check for duplicate task names in the same column
      const column = state.boardTree.children.find(col => col.id === columnId);
      if (column) {
        const duplicate = column.children.some(task => task.text === taskName);
        if (duplicate) {
          throw new Error('Task with this name already exists in this column');
        }
      }
      
      // Generate unique task ID
      const taskId = generateTaskId(state.currentUser);
      const newTask = {
        id: taskId,
        type: 'task',
        text: taskName,
        // Additional task properties can be added here
      };
      
      // Find column and add task
      const targetColumn = state.boardTree.children.find(col => col.id === columnId);
      if (targetColumn) {
        targetColumn.children = [...targetColumn.children, newTask];
      }
    },
    // Edit a task
    editTask: (state, action) => {
      const { taskId, newText } = action.payload;
      
      // Validate new task name
      if (!validateTaskName(newText)) {
        throw new Error('Task name contains invalid characters');
      }
      
      // Find task and update text immutably
      state.boardTree.children = state.boardTree.children.map(column => {
        // Find task index in this column
        const taskIndex = column.children.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
          // Return new column with updated task
          return {
            ...column,
            children: [
              ...column.children.slice(0, taskIndex),
              { ...column.children[taskIndex], text: newText },
              ...column.children.slice(taskIndex + 1)
            ]
          };
        }
        return column;
      });
    },
    // Remove a task
    removeTask: (state, action) => {
      const { taskId } = action.payload;
      state.boardTree.children = state.boardTree.children.map(column => ({
        ...column,
        children: column.children.filter(task => task.id !== taskId)
      }));
    },
    // Move task to different column and/or position
    moveTask: (state, action) => {
      const { taskId, sourceColumnId, targetColumnId, sourceIndex, targetIndex } = action.payload;
      const sourceColumn = state.boardTree.children.find(col => col.id === sourceColumnId);
      const targetColumn = state.boardTree.children.find(col => col.id === targetColumnId);
      if (!sourceColumn || !targetColumn) return;
      
      // Remove task from source column
      const [removedTask] = sourceColumn.children.splice(sourceIndex, 1);
      // Insert into target column
      targetColumn.children.splice(targetIndex, 0, removedTask);
      
      // Update state immutably
      state.boardTree.children = state.boardTree.children.map(col => {
        if (col.id === sourceColumnId) {
          return { ...col, children: sourceColumn.children };
        }
        if (col.id === targetColumnId) {
          return { ...col, children: targetColumn.children };
        }
        return col;
      });
    },
    // Reorder tasks within same column
    reorderTask: (state, action) => {
      const { columnId, sourceIndex, targetIndex } = action.payload;
      const column = state.boardTree.children.find(col => col.id === columnId);
      if (!column) return;
      
      const reorderedChildren = [...column.children];
      const [removed] = reorderedChildren.splice(sourceIndex, 1);
      reorderedChildren.splice(targetIndex, 0, removed);
      
      state.boardTree.children = state.boardTree.children.map(col => {
        if (col.id === columnId) {
          return { ...col, children: reorderedChildren };
        }
        return col;
      });
    },
    // Set current user
    setCurrentUser: (state, action) => {
      state.currentUser = action.payload;
    }
  }
});

export const {
  initBoard,
  addColumn,
  removeColumn,
  addTask,
  editTask,
  removeTask,
  moveTask,
  reorderTask,
  setCurrentUser
} = boardSlice.actions;

export default boardSlice.reducer;