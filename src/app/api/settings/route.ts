import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getLLMConfig } from "@/lib/llm";
import { z } from "zod";

function setSetting(key: string, value: string) {
  db.prepare(
    "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
  ).run(key, value);
}

export async function GET() {
  const cfg = getLLMConfig();
  const tavily =
    (db.prepare("SELECT value FROM settings WHERE key='tavily'").get("tavily") as any)?.value ||
    process.env.TAVILY_API_KEY || "";
  return NextResponse.json({
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    hasKey: !!cfg.apiKey,
    apiKey: cfg.apiKey ? cfg.apiKey.slice(0, 3) + "…" + cfg.apiKey.slice(-2) : "",
    tavily: !!tavily,
    configured:
      !!cfg.apiKey || /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(cfg.baseUrl),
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
    const b = saveSchema.parse(await req.json());
    if (b.baseUrl) setSetting("baseUrl", b.baseUrl);
    if (b.model) setSetting("model", b.model);
    if (b.apiKey) setSetting("apiKey", b.apiKey);
    if (b.tavily !== undefined) setSetting("tavily", b.tavily);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}