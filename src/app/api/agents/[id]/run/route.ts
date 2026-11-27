import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { sql, initDb, now } from "@/lib/db";
import { runObjective } from "@/lib/workflow";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Keep the function alive for the background agent run.
// Hobby plan caps at 60s; Pro allows up to 300s.
export const maxDuration = 300;

// Start a new objective run. Returns immediately; work continues via waitUntil.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { objective } = z
      .object({ objective: z.string().min(3).max(4000) })
      .parse(await req.json());
    await initDb();
    const agent = (await sql`SELECT * FROM agents WHERE id=${params.id}`).rows[0];
    if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    const taskId = "tsk_" + Math.random().toString(36).slice(2, 10);
    const t = now();
    await sql`INSERT INTO tasks (id,agent_id,objective,status,plan,summary,created_at,updated_at)
              VALUES (${taskId},${params.id},${objective},'pending','[]',NULL,${t},${t})`;

    // Schedule background execution that outlives this response.
    waitUntil(runObjective(params.id, taskId, objective));

    return NextResponse.json({ taskId });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}