import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { safePath, relPath, WORKSPACE_ROOT } from "../workspace";

const TIMEOUT_MS = 20_000;

function run(cmd: string, args: string[], cwd: string): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd });
    let out = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve({ code: -1, out: out + "\n[timeout]" });
    }, TIMEOUT_MS);
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (out += d.toString()));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, out: out.slice(0, 20_000) });
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: -1, out: String(e) });
    });
  });
}

/** Execute code in an isolated temp dir inside the workspace. No network by default is not enforceable here, so we sandbox the filesystem. */
export async function runCode(language: string, code: string): Promise<string> {
  const dir = fs.mkdtempSync(path.join(WORKSPACE_ROOT, ".sandbox-"));
  try {
    if (language === "python") {
      const f = path.join(dir, "main.py");
      fs.writeFileSync(f, code);
      const r = await run("python3", ["-I", f], dir);
      return `exit ${r.code}\n${r.out}`;
    }
    if (language === "javascript" || language === "node") {
      const f = path.join(dir, "main.js");
      fs.writeFileSync(f, code);
      const r = await run("node", [f], dir);
      return `exit ${r.code}\n${r.out}`;
    }
    if (language === "bash" || language === "shell") {
      const f = path.join(dir, "main.sh");
      fs.writeFileSync(f, code);
      const r = await run("bash", [f], dir);
      return `exit ${r.code}\n${r.out}`;
    }
    throw new Error(`Unsupported language: ${language}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}