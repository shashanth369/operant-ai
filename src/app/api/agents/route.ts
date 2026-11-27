import { NextResponse } from "next/server";
import { sql, initDb, now } from "@/lib/db";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await initDb();
  const r = await sql`SELECT * FROM agents ORDER BY created_at ASC`;
  return NextResponse.json(r.rows);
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
    await initDb();
    const id = "agt_" + Math.random().toString(36).slice(2, 10);
    const t = now();
    await sql`INSERT INTO agents (id,name,role,objective,status,model,max_parallel,created_at,updated_at)
              VALUES (${id},${body.name},${body.role},NULL,'idle',${body.model || null},${body.maxParallel},${t},${t})`;
    const r = await sql`SELECT * FROM agents WHERE id=${id}`;
    return NextResponse.json(r.rows[0]);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}