import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";
import { cancelTask } from "@/lib/workflow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Control a running task: pause / resume / cancel
export async function POST(req: Request) {
  const { taskId, action } = await req.json();
  await initDb();
  const task = (await sql`SELECT * FROM tasks WHERE id=${taskId}`).rows[0] as any;
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (action === "cancel") {
    cancelTask(taskId); // in-memory fast path
    await sql`UPDATE tasks SET status='cancelled' WHERE id=${taskId}`; // DB path (cross-instance)
    return NextResponse.json({ ok: true, note: "Cancellation requested" });
  }
  if (action === "pause") {
    await sql`UPDATE agents SET status='paused' WHERE id=${task.agent_id}`;
    return NextResponse.json({ ok: true, note: "Agent paused (current step will finish)" });
  }
  if (action === "resume") {
    await sql`UPDATE agents SET status='running' WHERE id=${task.agent_id}`;
    return NextResponse.json({ ok: true, note: "Agent resumed" });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}