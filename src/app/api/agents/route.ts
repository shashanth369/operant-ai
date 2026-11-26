import { NextResponse } from "next/server";
import { db, now } from "@/lib/db";
import { z } from "zod";

export async function GET() {
  const agents = db.prepare("SELECT * FROM agents ORDER BY created_at ASC").all();
  return NextResponse.json(agents);
}

const createSchema = z.object({
  name: z.string().min(1).max(60),
  role: z.string().max(120).default("Generalist"),
  model: z.string().max(120).optional(),
  maxParallel: z.number().int().min(1).max(6).default(3),
});

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const id = "agt_" + Math.random().toString(36).slice(2, 10);
    const t = now();
    db.prepare(
      "INSERT INTO agents (id,name,role,objective,status,model,max_parallel,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)"
    ).run(id, body.name, body.role, null, "idle", body.model || null, body.maxParallel, t, t);
    return NextResponse.json(db.prepare("SELECT * FROM agents WHERE id=?").get(id));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}