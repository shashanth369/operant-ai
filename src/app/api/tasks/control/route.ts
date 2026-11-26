import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cancelTask } from "@/lib/workflow";

// Control a running task: pause / resume / cancel
export async function POST(req: Request) {
  const { taskId, action } = await req.json();
  const task = db.prepare("SELECT * FROM tasks WHERE id=?").get(taskId) as any;
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (action === "cancel") {
    cancelTask(taskId);
    return NextResponse.json({ ok: true, note: "Cancellation requested" });
  }
  // pause/resume are cooperative: pause sets agent status, resume re-arms.
  if (action === "pause") {
    db.prepare("UPDATE agents SET status='paused' WHERE id=?").run(task.agent_id);
    return NextResponse.json({ ok: true, note: "Agent paused (current step will finish)" });
  }
  if (action === "resume") {
    db.prepare("UPDATE agents SET status='running' WHERE id=?").run(task.agent_id);
    return NextResponse.json({ ok: true, note: "Agent resumed" });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}