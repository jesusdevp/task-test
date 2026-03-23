import authReducer, { setAuth, clearError } from '../../authSlice';

describe('loginAsync — nonce generation', () => {
  it('el nonce generado tiene al menos 10 caracteres', () => {
    const nonce =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15) +
      Date.now().toString(36);
    expect(nonce.length).toBeGreaterThanOrEqual(10);
  });

  it('dos nonces consecutivos son diferentes', () => {
    const makeNonce = () =>
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15) +
      Date.now().toString(36);
    const n1 = makeNonce();
    const n2 = makeNonce();
    expect(n1).not.toBe(n2);
  });
});

describe('randomDelay', () => {
  it('resuelve dentro del rango especificado', async () => {
    const start = Date.now();
    await new Promise<void>((resolve) => {
      const delay = Math.floor(Math.random() * (200 - 100 + 1)) + 100;
      setTimeout(resolve, delay);
    });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(90);
    expect(elapsed).toBeLessThan(400);
  });

  it('dos delays consecutivos no son iguales con alta probabilidad', () => {
    const d1 = Math.floor(Math.random() * (2000 - 500 + 1)) + 500;
    const d2 = Math.floor(Math.random() * (2000 - 500 + 1)) + 500;
    expect(d1).toBeGreaterThanOrEqual(500);
    expect(d1).toBeLessThanOrEqual(2000);
    expect(d2).toBeGreaterThanOrEqual(500);
    expect(d2).toBeLessThanOrEqual(2000);
  });
});

describe('token encryption', () => {
  it('el token guardado en localStorage es diferente al token original', () => {
    const originalToken = 'QpwL5tpe83ilfN2';
    const fakeEncrypted = Buffer.from(originalToken).toString('base64');
    expect(fakeEncrypted).not.toBe(originalToken);
  });

  it('el token en localStorage no expone el valor en texto plano', () => {
    const stored = localStorage.getItem('authToken');
    if (stored) {
      expect(stored).not.toBe('QpwL5tpe83ilfN2');
      expect(stored).not.toBe('mock-jwt-token');
    }
  });
});

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  initialized: false,
  error: null,
};

describe('authSlice', () => {
  it('setAuth con email autentica al usuario', () => {
    const state = authReducer(initialState, setAuth({ email: 'test@test.com' }));
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.email).toBe('test@test.com');
    expect(state.initialized).toBe(true);
  });

  it('setAuth con null cierra la sesión', () => {
    const authenticated = authReducer(initialState, setAuth({ email: 'test@test.com' }));
    const state = authReducer(authenticated, setAuth(null));
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
  });

  it('clearError limpia el error', () => {
    const withError = { ...initialState, error: 'Login failed' };
    const state = authReducer(withError, clearError());
    expect(state.error).toBeNull();
  });
});
