import { NextResponse } from "next/server";
import { readFile } from "@/lib/tools/file";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const path = searchParams.get("path");
  if (!path) return NextResponse.json({ error: "path required" }, { status: 400 });
  try {
    return NextResponse.json({ content: await readFile(path) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}