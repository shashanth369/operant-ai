import { NextResponse } from "next/server";
import { chat } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Connection test for settings.
export async function POST() {
  try {
    const out = await chat([{ role: "user", content: "Reply with the single word: ok" }], {
      temperature: 0,
    });
    return NextResponse.json({ ok: true, sample: out.slice(0, 80) });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
  }
}