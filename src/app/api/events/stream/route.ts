import { getSession } from "@/lib/auth/session";
import { broadcastRealtime, subscribeRealtime } from "@/lib/realtime/events";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return new Response("Não autenticado.", { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      send({
        type: "connected",
        at: new Date().toISOString(),
        transport: "sse",
      });

      const unsubscribe = subscribeRealtime((event) => send(event));

      const ping = setInterval(() => {
        send({ type: "ping", at: new Date().toISOString() });
      }, 25000);

      request.signal.addEventListener("abort", () => {
        clearInterval(ping);
        unsubscribe();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

/** Apenas para testes internos em modo desenvolvimento. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Não disponível.", { status: 404 });
  }
  const session = await getSession();
  if (!session) {
    return new Response("Não autenticado.", { status: 401 });
  }
  const body = (await request.json()) as {
    orderId: number;
    orderNumber: string;
    status: string;
  };
  broadcastRealtime({
    type: "order.updated",
    orderId: body.orderId,
    orderNumber: body.orderNumber,
    status: body.status,
    receivedAt: new Date().toISOString(),
  });
  return Response.json({ ok: true });
}