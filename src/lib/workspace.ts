import path from "path";
import fs from "fs";

export const WORKSPACE_ROOT = path.resolve(
  process.env.WORKSPACE_DIR || path.join(process.cwd(), "workspace")
);
fs.mkdirSync(WORKSPACE_ROOT, { recursive: true });

/** Resolve a relative path inside the workspace, blocking traversal outside it. */
export function safePath(rel: string): string {
  if (!rel || typeof rel !== "string") throw new Error("Empty path");
  const abs = path.resolve(WORKSPACE_ROOT, rel);
  if (abs !== WORKSPACE_ROOT && !abs.startsWith(WORKSPACE_ROOT + path.sep)) {
    throw new Error(`Path escapes workspace: ${rel}`);
  }
  return abs;
}

export function relPath(abs: string): string {
  return path.relative(WORKSPACE_ROOT, abs) || ".";
}