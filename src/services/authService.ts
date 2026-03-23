export function randomDelay(min = 500, max = 2000): Promise<void> {
  return new Promise((resolve) => {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    setTimeout(resolve, delay);
  });
}

export async function login(
  email: string,
  password: string,
  nonce: string
): Promise<{ encryptedToken: string; email: string }> {
  await randomDelay(500, 2000);

  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-nonce': nonce,
    },
    body: JSON.stringify({ email, password, nonce }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Login fallido');
  }

  const data = await response.json();
  return { encryptedToken: data.encryptedToken, email: data.email };
}

export function getTokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('authToken');
}

export function removeTokenFromStorage(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('authToken');
}

export function getEmailFromStorage(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('userEmail');
}

export function storeEmailInStorage(email: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('userEmail', email);
}
