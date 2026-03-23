import { NextResponse } from 'next/server';

const clients = new Set<ReadableStreamDefaultController>();

export async function GET() {
  const stream = new ReadableStream({
    start(controller) {
      clients.add(controller);
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode('data: {"type":"connected"}\n\n'));

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode('data: {"type":"ping"}\n\n'));
        } catch {
          clearInterval(keepAlive);
          clients.delete(controller);
        }
      }, 30000);

      return () => {
        clearInterval(keepAlive);
        clients.delete(controller);
      };
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const encoder = new TextEncoder();
  const message = encoder.encode(`data: ${JSON.stringify(body)}\n\n`);

  clients.forEach((controller) => {
    try {
      controller.enqueue(message);
    } catch {
      clients.delete(controller);
    }
  });

  return NextResponse.json({ ok: true });
}
