# Next.js 16 App Router with Redux Toolkit and ReqRes Authentication

This project implements a scalable architecture for Next.js 16 using App Router, TypeScript, and Redux Toolkit with a feature-based structure. It includes authentication using the ReqRes API with advanced security features.

## Architecture Overview

### Folder Structure
```
src/
├── app/                    # Next.js App Router
├── features/               # Feature-based modules
│   ├── auth/               # Authentication feature
│   │   ├── authSlice.ts    # Redux slice for auth
│   │   └── ...             # Auth components, hooks, etc.
│   ├── tasks/              # Tasks feature
│   │   ├── tasksSlice.ts   # Redux slice for tasks
│   │   └── ...             # Task components, hooks, etc.
│   └── store/              # Redux store configuration
│       └── store.ts        # Store setup
├── hooks/                  # Custom React hooks
├── services/               # API service layers
├── utils/                  # Utility functions
└── components/             # Shared UI components
```

## Authentication Features

The authentication system implements all requested features using the ReqRes API:

1. **ReqRes API Integration**: Uses `https://reqres.in/api/login` for authentication
2. **Session Persistence**: Maintains login state even after page refresh/close using encrypted localStorage
3. **Automatic Redirection**: Redirects to tasks screen after successful authentication
4. **Dynamic Key Validation**: 
   - Frontend generates a random nonce (key) for each login request
   - Simulated backend validation checks for the nonce in request headers
5. **Token Encryption**: 
   - Authentication token is encrypted before storing in localStorage
   - Uses XOR cipher with base64 encoding (for demo purposes)
6. **Latency Simulation**: 
   - Random delay (500-2000ms) added to API responses
   - Helps detect code that depends on fixed timing
7. **Protected Routes**: 
   - Tasks page redirects to login if not authenticated
   - Home page redirects based on auth status

## Redux Toolkit Implementation

### Tasks Slice (`src/features/tasks/tasksSlice.ts`)
- Manages tasks state using a Record-based model
- Tasks stored as `Record<string, Task>` for O(1) lookup
- Columns stored as `Record<string, string[]>` mapping column IDs to task ID arrays
- Supports CRUD operations, task movement between columns, favorite toggling, and task locking
- Implements optimistic locking with version numbers to prevent race conditions
- Includes duplicate prevention mechanisms

### Auth Slice (`src/features/auth/authSlice.ts`)
- Handles authentication state using ReqRes API
- Implements session persistence using encrypted localStorage
- Provides automatic redirection to tasks screen after authentication
- Includes dynamic key validation (nonce) for frontend-backend simulation
- Implements token encryption before storage in localStorage
- Adds random response delay to simulate latency and detect timing-dependent code
- Manages user data, authentication status, loading states, and errors
- Provides actions for login, logout, and session initialization

### Store Configuration (`src/features/store/store.ts`)
- Configures Redux store with auth and tasks reducers
- Exports typed hooks for use in components:
  - `AppDispatch` type for dispatch
  - `RootState` type for state access
  - Pre-configured `useAppDispatch` and `useAppSelector` hooks

## Detailed Authentication Flow

### Login Process
1. User submits email/password on login form
2. Frontend generates a random nonce (dynamic key)
3. Request sent to ReqRes API with nonce in `X-Nonce` header
4. Random delay (500-2000ms) simulates network latency
5. On success:
   - ReqRes returns a token
   - Token is encrypted using XOR cipher + base64
   - Encrypted token stored in localStorage as `authToken`
   - User email stored in localStorage as `userEmail` (not sensitive)
   - Redux state updated with user info and auth status
   - User redirected to tasks page

### Session Initialization (on app load)
1. App checks for encrypted token in localStorage
2. If found, attempts to decrypt it
3. If decryption succeeds:
   - Auth state initialized with user info
   - User considered authenticated
4. If decryption fails:
   - Invalid/expired token cleared from storage
   - User treated as not authenticated

### Logout Process
1. Clear encrypted token and email from localStorage
2. Reset auth state in Redux
3. User redirected to login page

## Security Considerations

### Encryption (Demo Implementation)
```
encrypted = XOR(plainText, SECRET_KEY) → base64
decrypted = XOR(base64Decode(encryptedText), SECRET_KEY)
```
*Note: This is for demonstration only. In production, use industry-standard libraries like crypto-js or Web Crypto API with proper key management.*

### Dynamic Key Validation
- Frontend generates unique nonce per request
- Backend (simulated) validates nonce presence
- Prevents replay attacks in a real implementation

### Latency Simulation
- Random delays prevent assumptions about response timing
- Helps identify race conditions and timing-dependent bugs

## Protected Routes Implementation

### Tasks Page (`/app/tasks/page.tsx`)
```tsx
'use client';
import { useAppSelector } from '@/hooks/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function TasksPage() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return null; // Prevent flashing during redirect
  }

  return (
    <main>
      <h1>Tasks Board</h1>
      <TaskBoard />
    </main>
  );
}
```

### Home Page (`/app/page.tsx`)
```tsx
'use client';
import { useAppSelector } from '@/hooks/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/tasks');
    } else {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  return null; // Prevent flashing during redirect
}
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

4. Use test credentials from ReqRes:
   - Email: eve.holt@reqres.in
   - Password: cityslicka

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Redux Toolkit Documentation](https://redux-toolkit.js.org)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [ReqRes API Documentation](https://reqres.in/)