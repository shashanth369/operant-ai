import { put, list } from "@vercel/blob";
import fs from "fs";
import path from "path";

// Persistent file storage.
// - On Vercel (BLOB_READ_WRITE_TOKEN set): uses Vercel Blob → deliverables persist.
// - Locally (no token): uses ./workspace on disk.
// Keys are stored under the "workspace/" prefix in Blob.

const PREFIX = "workspace/";
const LOCAL_ROOT = path.resolve(process.env.WORKSPACE_DIR || path.join(process.cwd(), "workspace"));

function useBlob(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

function safeLocal(rel: string): string {
  if (!rel || typeof rel !== "string") throw new Error("Empty path");
  const abs = path.resolve(LOCAL_ROOT, rel);
  if (abs !== LOCAL_ROOT && !abs.startsWith(LOCAL_ROOT + path.sep))
    throw new Error(`Path escapes workspace: ${rel}`);
  return abs;
}

function normalize(rel: string): string {
  // strip leading slashes / drive, collapse
  return rel.replace(/^\/+/, "").replace(/\\/g, "/");
}

export async function putFile(rel: string, content: string): Promise<string> {
  const key = normalize(rel);
  if (useBlob()) {
    await put(PREFIX + key, content, { access: "public", addRandomSuffix: false });
    return key;
  }
  const abs = safeLocal(key);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, "utf8");
  return key;
}

export async function putFileBuffer(rel: string, buf: Buffer): Promise<string> {
  const key = normalize(rel);
  if (useBlob()) {
    await put(PREFIX + key, buf, { access: "public", addRandomSuffix: false });
    return key;
  }
  const abs = safeLocal(key);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buf);
  return key;
}

export async function readFileText(rel: string): Promise<string> {
  const key = normalize(rel);
  if (useBlob()) {
    const target = PREFIX + key;
    const res = await list({ prefix: target, limit: 10 });
    const blob = res.blobs.find((b) => b.pathname === target);
    if (!blob) throw new Error(`File not found: ${key}`);
    const r = await fetch(blob.url);
    if (!r.ok) throw new Error(`File not found: ${key}`);
    return r.text();
  }
  const abs = safeLocal(key);
  if (!fs.existsSync(abs)) throw new Error(`File not found: ${key}`);
  return fs.readFileSync(abs, "utf8");
}

export async function listFilesAll(dir = "."): Promise<string> {
  const d = normalize(dir);
  if (useBlob()) {
    const res = await list({ prefix: PREFIX + (d === "." ? "" : d + "/"), limit: 1000 });
    const out = res.blobs.map((b) => {
      const k = b.pathname.slice(PREFIX.length);
      return (k.includes("/") ? "      " : "      ") + k;
    });
    return out.join("\n") || "(empty)";
  }
  const abs = d === "." || d === "" ? LOCAL_ROOT : safeLocal(d);
  if (!fs.existsSync(abs)) return "(empty)";
  const out: string[] = [];
  const walk = (dd: string, depth: number) => {
    if (depth > 4) return;
    for (const e of fs.readdirSync(dd, { withFileTypes: true })) {
      const full = path.join(dd, e.name);
      const rel = path.relative(LOCAL_ROOT, full).replace(/\\/g, "/");
      out.push((e.isDirectory() ? "[dir] " : "      ") + rel);
      if (e.isDirectory()) walk(full, depth + 1);
    }
  };
  walk(abs, 0);
  return out.join("\n") || "(empty)";
}

// Scratch dir for code execution / spreadsheet building (always local, ephemeral on Vercel).
export function scratchDir(): string {
  const base = useBlob() ? "/tmp" : LOCAL_ROOT;
  fs.mkdirSync(base, { recursive: true });
  return fs.mkdtempSync(path.join(base, ".sandbox-"));
}

export { useBlob };