import { NextResponse } from 'next/server';
import { pusherServer } from '@/lib/pusher';

export async function POST(request: Request) {
  try {
    const { channel, event, data } = await request.json();

    if (!channel || !event) {
      return NextResponse.json(
        { error: 'channel y event son requeridos' },
        { status: 400 }
      );
    }

    await pusherServer.trigger(channel, event, data);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Pusher trigger error:', error);
    return NextResponse.json(
      { error: 'Error al disparar evento' },
      { status: 500 }
    );
  }
}
