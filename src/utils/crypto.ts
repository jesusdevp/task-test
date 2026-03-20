/**
 * Simple encryption utilities for demo purposes.
 * In production, use a well-vetted library like crypto-js or Web Crypto API with proper key management.
 */

// In a real app, this should be stored in environment variables and never exposed to the client.
// For demo purposes, we use a static secret.
const SECRET_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_SECRET || 'default-secret-key-change-in-production';

/**
 * Encrypts text using a simple XOR cipher and base64 encoding.
 * @param text Plain text to encrypt
 * @returns Encrypted string (base64)
 */
export function encrypt(text: string): string {
  const textBytes = new TextEncoder().encode(text);
  const keyBytes = new TextEncoder().encode(SECRET_KEY);
  const encryptedBytes = new Uint8Array(textBytes.length);

  for (let i = 0; i < textBytes.length; i++) {
    encryptedBytes[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
  }

  // Convert to base64
  return btoa(String.fromCharCode(...encryptedBytes));
}

/**
 * Decrypts text that was encrypted with the encrypt function.
 * @param encryptedText Base64 encoded encrypted text
 * @returns Original plain text
 */
export function decrypt(encryptedText: string): string {
  // Convert from base64
  const encryptedBytes = new Uint8Array(
    atob(encryptedText)
      .split('')
      .map(c => c.charCodeAt(0))
  );
  const keyBytes = new TextEncoder().encode(SECRET_KEY);
  const decryptedBytes = new Uint8Array(encryptedBytes.length);

  for (let i = 0; i < encryptedBytes.length; i++) {
    decryptedBytes[i] = encryptedBytes[i] ^ keyBytes[i % keyBytes.length];
  }

  return new TextDecoder().decode(decryptedBytes);
}