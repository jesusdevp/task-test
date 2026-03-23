# Taskly

Aplicación web de gestión de tareas colaborativa con autenticación segura, tablero estilo Trello y persistencia cifrada por usuario.

**Producción:** https://task-test-deploy-neon.vercel.app/login

**Credenciales de prueba:**
```
Email:    eve.holt@reqres.in
Password: cityslicka
```

---

## Stack

| Tecnología | Versión | Uso |
|---|---|---|
| Next.js | 16 | Framework — App Router |
| TypeScript | 5 | Tipado estático |
| Redux Toolkit | 2 | Estado global |
| Styled Components | 6 | Estilos |
| @hello-pangea/dnd | 18 | Drag and drop |
| crypto-js | 4 | Cifrado AES-256 |
| lz-string | 1.5 | Compresión |
| Jest + RTL | 30 | Pruebas |

---

## Instalación
```bash
git clone https://github.com/jesusdevp/task-test.git
cd task-test
npm install
npm run dev
```

Abre http://localhost:3000

## Scripts
```bash
npm run dev           # Desarrollo
npm run build         # Build de producción
npm run lint          # ESLint — zero warnings
npm run type-check    # Verificación TypeScript
npm test              # Pruebas unitarias
npm run test:coverage # Cobertura (mínimo 50%)
```

## Variables de entorno
```env
ENCRYPTION_SECRET=clave-de-32-caracteres-minimo
```

---

## Arquitectura
```
src/
├── app/
│   ├── api/
│   │   ├── auth/login/route.ts      # Proxy ReqRes + nonce + AES-256-CBC
│   │   ├── tasks/validate/route.ts  # Validación de caracteres en backend
│   │   └── sse/route.ts             # Server-Sent Events
│   ├── login/page.tsx
│   ├── tasks/page.tsx
│   ├── AppInitializer.tsx           # Splash screen + restauración de sesión
│   ├── provider.tsx
│   └── layout.tsx
├── features/
│   ├── auth/authSlice.ts
│   ├── board/
│   │   ├── boardSlice.ts            # Estado del tablero + listener middleware
│   │   └── boardTypes.ts            # TaskNode, ColumnNode, BoardTree
│   └── store/store.ts
├── components/
│   ├── Board.tsx
│   ├── BoardSection.tsx
│   ├── Column.tsx
│   ├── TaskCard.tsx
│   ├── Header.tsx
│   ├── Modal.tsx
│   ├── NewBoardModal.tsx
│   ├── SearchBar.tsx
│   ├── SplashScreen.tsx
│   └── shared/buttons.ts
├── hooks/
│   ├── store.ts
│   ├── useSSE.ts
│   ├── useBoardCache.ts
│   └── useSplash.ts
└── utils/
    ├── crypto.ts
    ├── storage.ts
    └── cache.ts
```

---

## Estructura de datos

Las tareas se almacenan en un árbol de tres niveles en lugar de arrays simples:
```
BoardTree (tablero)
  └── ColumnNode[] (columnas — representan estados)
        └── TaskNode[] (tareas)
```

Esto refleja la jerarquía real del dominio, facilita operaciones como mover tareas entre columnas y escala hacia sub-tareas sin cambiar la forma del estado.
```typescript
interface TaskNode {
  id: string;           // fecha-usuario-hash8chars
  type: 'task';
  text: string;
  subtitle: string;
  createdAt: string;
  favorite?: boolean;
  version: number;      // control de concurrencia
  lockedBy: string | null;
  assignees?: Array<{ url?: string; initials?: string }>;
}
```

---

## Identificadores únicos
```typescript
const generateTaskId = (userId: string): string => {
  const date = new Date().toISOString();
  const hash = CryptoJS.SHA256(date + userId).toString(CryptoJS.enc.Hex);
  return `${date}-${userId}-${hash.substring(0, 8)}`;
};
```

El ID combina timestamp ISO (unicidad temporal), email del usuario (unicidad por usuario) y un hash SHA-256 de ambos (8 caracteres hexadecimales).

---

## Persistencia

El flujo de escritura en localStorage:
```
estado Redux
  → JSON.stringify()
  → lz-string.compressToUTF16()
  → CryptoJS.AES.encrypt()
  → localStorage.setItem(`taskBoardState_${userId}`)
```

Los datos se comprimen antes de cifrar porque el texto cifrado es prácticamente incompresible. Esto reduce el tamaño almacenado un 60-70% en datos reales.

La clave incluye el email del usuario — los datos están completamente aislados entre usuarios en el mismo navegador. La persistencia se activa automáticamente mediante `createListenerMiddleware` sin necesidad de llamadas manuales.

---

## Caché en memoria

Para evitar recalcular listas derivadas (favoritos, resultados de búsqueda, estados disponibles) en cada render se implementó una caché con TTL:
```typescript
class MemoryCache {
  set<T>(key: string, value: T, ttlMs = 5000): void
  get<T>(key: string): T | null  // null si expiró
  invalidatePrefix(prefix: string): void
  stats(): { hits, misses, size, hitRate }
}
```

La caché se invalida automáticamente al cambiar el estado del board. El TTL de 3000ms es suficientemente largo para evitar recálculos en renders rápidos y suficientemente corto para que los cambios se reflejen de inmediato.

---

## Bloqueo optimista

Simula control de concurrencia cuando dos usuarios editan la misma tarea:
```typescript
// Al empezar a editar
dispatch(lockTask({ taskId, userId, version }))

// Al guardar — si version no coincide, el cambio se descarta
dispatch(editTask({ taskId, newText, version }))
dispatch(unlockTask({ taskId, userId, version: version + 1 }))

// Al desmontar el componente (cleanup automático)
dispatch(forceUnlockTask({ taskId }))
```

---

## Autenticación
```
1. Frontend genera nonce aleatorio (timestamp + Math.random en base36)
2. authService.randomDelay(500–2000ms)  ← latencia simulada
3. POST /api/auth/login { email, password, nonce }
4. Route Handler valida nonce → llama ReqRes → cifra token AES-256-CBC
5. Token cifrado → localStorage
6. Sesión restaurada automáticamente al recargar
```

---

## Tiempo real

La sincronización en tiempo real usa WebSockets gestionados mediante Pusher, compatible con el entorno serverless de Vercel donde las conexiones persistentes nativas no están disponibles.

**Flujo de eventos:**
```
Usuario A modifica tarea
  → boardListenerMiddleware detecta acción board/*
  → saveState() persiste en localStorage del usuario
  → POST /api/pusher/trigger { channel, event, data + boardState }
  → Pusher distribuye el evento a todos los clientes conectados
        ↓
Usuario A (otra pestaña) recibe evento via WebSocket
  → useWebSocket hook compara sessionId → diferente pestaña
  → Aplica store.dispatch({ type: 'board/syncFromWebSocket', payload: boardState })
  → Estado actualizado directamente en Redux sin releer localStorage
```

**Comportamiento por sesión:**

El sistema identifica cada pestaña del navegador con un `sessionId` único
generado al cargar el módulo. Esto permite que:

- Dos pestañas del mismo usuario se sincronicen mutuamente
- Una pestaña no procese sus propios eventos (evita loops)
- Usuarios diferentes no reciben eventos ajenos

Cuando llega un evento, el payload incluye el estado completo del board.
La pestaña receptora aplica los cambios directamente al store Redux sin
necesidad de recargar desde localStorage, garantizando sincronización
inmediata incluso en sesiones incógnito.

---

## Seguridad

| Elemento | Implementación |
|---|---|
| Token de sesión | AES-256-CBC con IV aleatorio por request |
| Datos del tablero | AES-256 + lz-string |
| Nonce de login | Validado en backend — mínimo 10 caracteres |
| Caracteres especiales | Validados en `/api/tasks/validate` |
| Separación por usuario | Clave de storage incluye email |
| Concurrencia | Bloqueo optimista con version + lockedBy |
| WebSocket sessionId | ID único por pestaña — previene loops de eventos |
| Validación de email | Regex + verificación de formato en backend |
| Validación de nonce | Mínimo 10 caracteres, tipo string, requerido |
| Validación de password | Mínimo 4 caracteres, tipo string, requerido |

---

## Pruebas
```bash
npm test
npm run test:coverage
```

| Archivo | Cobertura |
|---|---|
| `auth/__tests__/authSlice.test.ts` | setAuth, login, nonce, delay |
| `board/__tests__/boardSlice.test.ts` | CRUD, drag&drop, favoritos, bloqueo, tableros |
| `utils/__tests__/crypto.test.ts` | encrypt/decrypt |
| `utils/__tests__/storage.test.ts` | Serialización, compresión, aislamiento |
| `utils/__tests__/cache.test.ts` | TTL, invalidación, hit rate |

---

## Licencia

MIT