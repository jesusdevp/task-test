import { NextResponse } from 'next/server';
import { createCipheriv, randomBytes } from 'crypto';

function encryptAES(text: string): string {
  const secret = process.env.ENCRYPTION_SECRET || 'taskly-secret-key-change-in-prod';
  const key = Buffer.from(secret.padEnd(32, '0').slice(0, 32));
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-cbc', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, nonce } = body;

    if (!nonce || typeof nonce !== 'string' || nonce.length < 10) {
      return NextResponse.json(
        { error: 'Nonce inválido o ausente' },
        { status: 400 }
      );
    }

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Email inválido' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string' || password.length < 4) {
      return NextResponse.json(
        { error: 'Contraseña inválida' },
        { status: 400 }
      );
    }

    let token: string | null = null;

    try {
      const reqResResponse = await fetch('https://reqres.in/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-nonce': nonce,
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await reqResResponse.json();

      if (reqResResponse.ok && data.token) {
        token = data.token;
      }
    } catch (err) {
      console.warn('ReqRes no disponible:', err);
    }

    if (!token) {
      const mockCredentials: Record<string, string> = {
        'eve.holt@reqres.in': 'cityslicka',
        'charles.morris@reqres.in': 'pistol',
        'emma.wong@reqres.in': 'kittens',
        'george.bluth@reqres.in': 'cityslicka',
        'janet.weaver@reqres.in': 'cityslicka',
        'tracey.ramos@reqres.in': 'cityslicka',
      };

      if (mockCredentials[email] && mockCredentials[email] === password) {
        token = `mock-token-${Date.now()}`;
      } else {
        return NextResponse.json(
          { error: 'Credenciales incorrectas' },
          { status: 401 }
        );
      }
    }

    const encryptedToken = encryptAES(token);

    return NextResponse.json({
      encryptedToken,
      email,
      nonceValidated: true,
    });

  } catch (error) {
    console.error('Error en login:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
