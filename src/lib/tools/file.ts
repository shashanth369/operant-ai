import fs from "fs";
import path from "path";
import { safePath, relPath } from "./workspace";

export async function writeFile(p: string, content: string): Promise<string> {
  const abs = safePath(p);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, "utf8");
  return `Wrote ${content.length} bytes to ${relPath(abs)}`;
}

export async function readFile(p: string): Promise<string> {
  const abs = safePath(p);
  if (!fs.existsSync(abs)) throw new Error(`File not found: ${relPath(abs)}`);
  const stat = fs.statSync(abs);
  if (stat.size > 200_000) return fs.readFileSync(abs, "utf8").slice(0, 200_000) + "\n…(truncated)";
  return fs.readFileSync(abs, "utf8");
}

export async function editFile(p: string, oldStr: string, newStr: string): Promise<string> {
  const abs = safePath(p);
  if (!fs.existsSync(abs)) throw new Error(`File not found: ${relPath(abs)}`);
  const src = fs.readFileSync(abs, "utf8");
  if (!src.includes(oldStr)) throw new Error("old_string not found in file");
  fs.writeFileSync(abs, src.replace(oldStr, newStr), "utf8");
  return `Edited ${relPath(abs)}`;
}

export async function listFiles(dir = "."): Promise<string> {
  const abs = safePath(dir);
  if (!fs.existsSync(abs)) return "(empty)";
  const out: string[] = [];
  const walk = (d: string, depth: number) => {
    if (depth > 4) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      out.push((e.isDirectory() ? "[dir] " : "      ") + relPath(full));
      if (e.isDirectory()) walk(full, depth + 1);
    }
  };
  walk(abs, 0);
  return out.join("\n") || "(empty)";
}