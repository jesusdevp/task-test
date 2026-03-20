# Next.js 16 App Router with Redux Toolkit

This project implements a scalable architecture for Next.js 16 using App Router, TypeScript, and Redux Toolkit with a feature-based structure.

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

### Responsibilities

#### Features (`src/features/`)
- Each feature contains its own Redux slice, components, hooks, and styles
- Promotes encapsulation and independence between features
- Easy to scale by adding new feature folders

#### Store (`src/features/store/`)
- Centralized Redux store configuration
- Combines reducers from all features
- Provides type-safe hooks (`useAppDispatch`, `useAppSelector`)

#### Hooks (`src/hooks/`)
- Custom React hooks shared across features
- Examples: authentication hooks, data fetching hooks

#### Services (`src/services/`)
- API service layers for backend communication
- Abstracts HTTP requests from components
- Handles authentication, error handling, and request/response transformation

#### Utils (`src/utils/`)
- Utility functions used across the application
- Formatting, validation, constants, etc.

#### Components (`src/components/`)
- Reusable UI components shared across features
- Presentational components with clear interfaces

## Redux Toolkit Implementation

### Tasks Slice (`src/features/tasks/tasksSlice.ts`)
- Manages tasks state using a Record-based model
- Tasks stored as `Record<string, Task>` for O(1) lookup
- Columns stored as `Record<string, string[]>` mapping column IDs to task ID arrays
- Supports CRUD operations, task movement between columns, favorite toggling, and task locking
- Implements optimistic locking with version numbers to prevent race conditions
- Includes duplicate prevention mechanisms

### Auth Slice (`src/features/auth/authSlice.ts`)
- Handles authentication state
- Manages user data, authentication status, loading states, and errors
- Provides actions for login, registration, and logout

### Store Configuration (`src/features/store/store.ts`)
- Configures Redux store with auth and tasks reducers
- Exports typed hooks for use in components:
  - `AppDispatch` type for dispatch
  - `RootState` type for state access
  - Pre-configured `useAppDispatch` and `useAppSelector` hooks

## Best Practices Implemented

1. **Feature-Based Organization**: Code organized by feature rather than type for better scalability
2. **TypeScript**: Full type safety throughout the application
3. **Redux Toolkit**: Modern Redux implementation with minimal boilerplate
4. **Record-Based State Management**: Efficient lookups and updates for tasks and columns
5. **Separation of Concerns**: Clear division between UI, state management, and data fetching
6. **Modular Slices**: Each feature manages its own slice of state
7. **Typed Hooks**: Custom hooks with proper TypeScript typings
8. **Immutable State Updates**: Using Immer via Redux Toolkit for safe state mutations
9. **Normalized Data Structure**: Using IDs and lookup objects to avoid duplication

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

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Redux Toolkit Documentation](https://redux-toolkit.js.org)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)