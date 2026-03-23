import { encrypt, decrypt } from '../crypto';

describe('crypto utils', () => {
  it('encripta y desencripta correctamente', () => {
    const original = 'test-token-12345';
    const encrypted = encrypt(original);
    expect(encrypted).not.toBe(original);
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(original);
  });

  it('textos diferentes producen encriptados diferentes', () => {
    expect(encrypt('token-a')).not.toBe(encrypt('token-b'));
  });
});
