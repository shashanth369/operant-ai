import { NextResponse } from "next/server";
import { sql, initDb, now } from "@/lib/db";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    await initDb();
    const cur = (await sql`SELECT * FROM agents WHERE id=${params.id}`).rows[0] as any;
    if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await sql`UPDATE agents SET name=${patch.name ?? cur.name}, role=${patch.role ?? cur.role},
              model=${patch.model !== undefined ? patch.model : cur.model},
              max_parallel=${patch.maxParallel ?? cur.max_parallel}, updated_at=${now()}
              WHERE id=${params.id}`;
    const r = await sql`SELECT * FROM agents WHERE id=${params.id}`;
    return NextResponse.json(r.rows[0]);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  await initDb();
  await sql`DELETE FROM agents WHERE id=${params.id}`;
  await sql`DELETE FROM tasks WHERE agent_id=${params.id}`;
  await sql`DELETE FROM logs WHERE agent_id=${params.id}`;
  await sql`DELETE FROM memory WHERE agent_id=${params.id}`;
  return NextResponse.json({ ok: true });
}