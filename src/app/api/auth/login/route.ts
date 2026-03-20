import { NextResponse } from 'next/server';

// Simple encryption function
function encryptServer(text: string): string {
  const secret = process.env.ENCRYPTION_SECRET || 'fallback-secret-change-in-production';
  const textBytes = new TextEncoder().encode(text);
  const keyBytes = new TextEncoder().encode(secret);
  const encryptedBytes = new Uint8Array(textBytes.length);

  for (let i = 0; i < textBytes.length; i++) {
    encryptedBytes[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
  }

  return Buffer.from(encryptedBytes).toString('base64');
}

export async function POST(request: Request) {
  try {
    const { email, password, nonce } = await request.json();

    if (!nonce || typeof nonce !== 'string' || nonce.length < 10) {
      return NextResponse.json({ error: 'Invalid nonce' }, { status: 400 });
    }

    let token: string | null = null;

    try {

      const reqResResponse = await fetch('https://reqres.in/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const text = await reqResResponse.text();

      try {
        const data = JSON.parse(text);

        if (reqResResponse.ok && data.token) {
          token = data.token;
        } else {
          console.warn('⚠️ ReqRes error:', data);
        }

      } catch {
        console.warn('⚠️ Cloudflare bloqueó ReqRes');
      }

    } catch (err) {
      console.warn('⚠️ Error llamando ReqRes:', err);
    }

    if (!token) {
      console.warn('🚀 Using mock login fallback');

      if (email === 'eve.holt@reqres.in' && password === 'cityslicka') {
        token = 'mock-jwt-token';
      } else {
        return NextResponse.json(
          { error: 'Invalid credentials' },
          { status: 401 }
        );
      }
    }

    const encryptedToken = encryptServer(token);

    return NextResponse.json({ encryptedToken, email });

  } catch (error) {
    console.error('💥 Login error:', error);

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}