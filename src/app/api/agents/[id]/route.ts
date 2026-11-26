import { NextResponse } from "next/server";
import { db, now } from "@/lib/db";
import { z } from "zod";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const patch = z
      .object({
        name: z.string().min(1).max(60).optional(),
        role: z.string().max(120).optional(),
        model: z.string().max(120).nullable().optional(),
        maxParallel: z.number().int().min(1).max(6).optional(),
      })
      .parse(await req.json());
    const cur = db.prepare("SELECT * FROM agents WHERE id=?").get(params.id) as any;
    if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
    db.prepare(
      "UPDATE agents SET name=?, role=?, model=?, max_parallel=?, updated_at=? WHERE id=?"
    ).run(
      patch.name ?? cur.name,
      patch.role ?? cur.role,
      patch.model !== undefined ? patch.model : cur.model,
      patch.maxParallel ?? cur.max_parallel,
      now(),
      params.id
    );
    return NextResponse.json(db.prepare("SELECT * FROM agents WHERE id=?").get(params.id));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  db.prepare("DELETE FROM agents WHERE id=?").run(params.id);
  db.prepare("DELETE FROM tasks WHERE agent_id=?").run(params.id);
  db.prepare("DELETE FROM logs WHERE agent_id=?").run(params.id);
  db.prepare("DELETE FROM memory WHERE agent_id=?").run(params.id);
  return NextResponse.json({ ok: true });
}