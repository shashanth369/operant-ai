import { NextResponse } from "next/server";
import { db, now } from "@/lib/db";
import { runObjective, clearCancel } from "@/lib/workflow";
import { z } from "zod";

// Start a new objective run for an agent. Returns immediately; runs in background.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { objective } = z
      .object({ objective: z.string().min(3).max(4000) })
      .parse(await req.json());
    const agent = db.prepare("SELECT * FROM agents WHERE id=?").get(params.id) as any;
    if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });

    const taskId = "tsk_" + Math.random().toString(36).slice(2, 10);
    const t = now();
    db.prepare(
      "INSERT INTO tasks (id,agent_id,objective,status,plan,summary,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)"
    ).run(taskId, params.id, objective, "pending", "[]", null, t, t);

    // fire and forget; engine updates DB + logs which the UI polls/streams
    void runObjective(params.id, taskId, objective);
    clearCancel(taskId);

    return NextResponse.json({ taskId });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}