import { sql, initDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Live log stream via Server-Sent Events (polls Postgres).
export async function GET(req: Request) {
  await initDb();
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId");
  const since = Number(searchParams.get("since") || 0);

  const encoder = new TextEncoder();
  let lastId = since;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: any) => {
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };
      send("open", { ok: true });

      const poll = async () => {
        if (closed) return;
        try {
          const r = agentId
            ? await sql`SELECT * FROM logs WHERE id > ${lastId} AND agent_id=${agentId} ORDER BY id ASC LIMIT 200`
            : await sql`SELECT * FROM logs WHERE id > ${lastId} ORDER BY id ASC LIMIT 200`;
          for (const row of r.rows as any[]) {
            lastId = Number(row.id);
            send("log", row);
          }
        } catch {}
        if (!closed) setTimeout(poll, 1000);
      };
      void poll();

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