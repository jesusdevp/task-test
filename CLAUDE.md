# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run lint     # Run ESLint
npm test         # Run Jest tests (no test files exist yet)
```

No single-test command is configured; use `npx jest <path>` to run a specific file.

## Architecture

Next.js 16 task management app using the App Router with Redux Toolkit for state and `@hello-pangea/dnd` for drag-and-drop.

**Path alias**: `@/*` → `./src/*`

### State Management

Two Redux slices in `src/features/`:

- **`auth/authSlice`** — login/logout thunks, encrypted token persistence, session hydration via `setAuth` on mount. Auth is initialized synchronously from localStorage in `AuthInitializer.tsx` before rendering.
- **`tasks/tasksSlice`** — CRUD + move + favorite + lock on tasks. Uses `Record<string, Task>` for O(1) lookups and optimistic locking via `version` numbers. Columns stored as `Record<string, string[]>` (columnId → taskId[]).
- **`board/boardSlice`** (`src/features/board/`) — alternative tree-based board state (`board → columns → tasks`). Persists to localStorage via LZ-string compression. Validates task names with regex and via `/api/tasks/validate`.

The canonical store is `src/features/store/store.ts` (registers `auth` + `tasks`). There is a legacy duplicate in `src/store/` (registers only `boardReducer`) — treat it as dead code.

Typed hooks are in `src/hooks/store.ts` (`useAppDispatch`, `useAppSelector`).

### Auth Flow

1. Login page dispatches `loginAsync({ email, password })`.
2. Thunk generates a nonce and POSTs to internal `/api/auth/login`.
3. Route proxies to ReqRes (`https://reqres.in/api/login`) with a mock fallback (`eve.holt@reqres.in` / `cityslicka`).
4. Server encrypts the token (XOR + base64, key from `NEXT_PUBLIC_ENCRYPTION_SECRET`) and returns `{ encryptedToken, email }`.
5. Frontend stores both in localStorage; Redux state set; redirect to `/tasks`.
6. On next load, `AuthInitializer` reads localStorage and dispatches `setAuth` synchronously; `AppInitializer` blocks render until `initialized === true`.

### Routing

| Route | Behavior |
|---|---|
| `/` | Redirects → `/tasks` if authenticated, otherwise to `/login` |
| `/login` | Public; redirects to `/tasks` if already authenticated |
| `/tasks` | Protected; redirects to `/login` if not authenticated |

Route guards are implemented inline in each page component (no middleware).

### Key Utilities

- `src/utils/crypto.ts` — `encrypt` / `decrypt` (XOR + base64)
- `src/utils/storage.ts` — `loadState` / `saveState` with LZ-string compression for localStorage
- `src/services/authService.ts` — token/email localStorage helpers

### React Compiler

`next.config.ts` enables the React Compiler (`reactCompiler: true`). Avoid manual `useMemo`/`useCallback` optimizations unless the compiler cannot infer them.
