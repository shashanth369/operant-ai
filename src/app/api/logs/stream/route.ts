import { db } from "@/lib/db";

// Live log stream via Server-Sent Events
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId");
  const since = Number(searchParams.get("since") || 0);

  const encoder = new TextEncoder();
  let lastId = since;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      send("open", { ok: true });

      const poll = () => {
        if (closed) return;
        try {
          const rows = (
            agentId
              ? db
                  .prepare("SELECT * FROM logs WHERE id>? AND agent_id=? ORDER BY id ASC LIMIT 200")
                  .all(lastId, agentId)
              : db.prepare("SELECT * FROM logs WHERE id>? ORDER BY id ASC LIMIT 200").all(lastId)
          ) as any[];
          for (const r of rows) {
            lastId = r.id;
            send("log", r);
          }
        } catch {}
        setTimeout(poll, 1000);
      };
      poll();

      req.signal.addEventListener("abort", () => {
        closed = true;
        try { controller.close(); } catch {}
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