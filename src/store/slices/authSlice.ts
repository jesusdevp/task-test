import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  login as loginService,
  removeTokenFromStorage,
  getTokenFromStorage,
} from '@/services/authService';

// Types
interface User {
  email: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  initialized: boolean;
  error: string | null;
}

// Initial state
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  initialized: false,
  error: null,
};

/**
 * 🔐 LOGIN
 */
export const loginAsync = createAsyncThunk(
  'auth/login',
  async (credentials: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const nonce =
        Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15) +
        Date.now().toString(36);

      const { encryptedToken, email } = await loginService(
        credentials.email,
        credentials.password,
        nonce
      );

      if (typeof window !== 'undefined') {
        localStorage.setItem('authToken', encryptedToken);
        localStorage.setItem('userEmail', email);
      }

      return { email };
    } catch (err: any) {
      return rejectWithValue(err.message || 'Login failed');
    }
  }
);

/**
 * 🔄 INIT AUTH (hydration)
 */
export const initAuth = createAsyncThunk(
  'auth/initAuth',
  async (_, { rejectWithValue }) => {
    if (typeof window === 'undefined') {
      return rejectWithValue('Server environment');
    }

    const token = getTokenFromStorage();
    const email = localStorage.getItem('userEmail');

    if (!token || !email) {
      return rejectWithValue('No session');
    }

    return { email };
  }
);

/**
 * 🚪 LOGOUT
 */
export const logoutAsync = createAsyncThunk('auth/logout', async () => {
  if (typeof window !== 'undefined') {
    removeTokenFromStorage();
    localStorage.removeItem('userEmail');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setAuth: (state, action) => {
      state.initialized = true;

      if (action.payload) {
        state.isAuthenticated = true;
        state.user = { email: action.payload.email };
      } else {
        state.isAuthenticated = false;
        state.user = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder

      // 🔐 LOGIN
      .addCase(loginAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = { email: action.payload.email };
        state.error = null;
      })
      .addCase(loginAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Login failed';
      })

      // 🔄 INIT AUTH
      .addCase(initAuth.pending, (state) => {
        state.loading = true;
      })
      .addCase(initAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.isAuthenticated = true;
        state.user = { email: action.payload.email };
      })
      .addCase(initAuth.rejected, (state) => {
        state.loading = false;
        state.initialized = true;
        state.isAuthenticated = false;
        state.user = null;
      })

      // 🚪 LOGOUT
      .addCase(logoutAsync.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        state.loading = false;
        state.initialized = true;
        state.error = null;
      });
  },
});

export const { clearError, setAuth } = authSlice.actions;
export default authSlice.reducer;