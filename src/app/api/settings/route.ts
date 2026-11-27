import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";
import { getLLMConfig } from "@/lib/llm";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function setSetting(key: string, value: string) {
  await sql`INSERT INTO settings (key,value) VALUES (${key},${value})
            ON CONFLICT(key) DO UPDATE SET value = excluded.value`;
}
async function getSetting(key: string): Promise<string> {
  const r = await sql`SELECT value FROM settings WHERE key=${key}`;
  return (r.rows[0]?.value as string) || "";
}

export async function GET() {
  await initDb();
  const cfg = await getLLMConfig();
  const tavily = (await getSetting("tavily")) || process.env.TAVILY_API_KEY || "";
  return NextResponse.json({
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    hasKey: !!cfg.apiKey,
    apiKey: cfg.apiKey ? cfg.apiKey.slice(0, 3) + "…" + cfg.apiKey.slice(-2) : "",
    tavily: !!tavily,
    configured: !!cfg.apiKey || /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(cfg.baseUrl),
  });
}

const saveSchema = z.object({
  baseUrl: z.string().url().optional(),
  model: z.string().min(1).optional(),
  apiKey: z.string().optional(),
  tavily: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    await initDb();
    const b = saveSchema.parse(await req.json());
    if (b.baseUrl) await setSetting("baseUrl", b.baseUrl);
    if (b.model) await setSetting("model", b.model);
    if (b.apiKey) await setSetting("apiKey", b.apiKey);
    if (b.tavily !== undefined) await setSetting("tavily", b.tavily);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}