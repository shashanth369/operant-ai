import { webSearch } from "./search";
import { browse, httpRequest } from "./browse";
import { writeFile, readFile, editFile, listFiles } from "./file";
import { runCode } from "./code";
import { createSpreadsheet, analyzeData } from "./spreadsheet";
import { scheduleTask } from "./schedule";

export const TOOL_CATALOG = [
  { name: "web_search", desc: "Search the web. Args: {query}" },
  { name: "browse", desc: "Fetch a URL as readable text. Args: {url}" },
  { name: "write_file", desc: "Create/overwrite a file in the project. Args: {path, content}" },
  { name: "read_file", desc: "Read a project file. Args: {path}" },
  { name: "edit_file", desc: "Replace text in a file. Args: {path, old_string, new_string}" },
  { name: "list_files", desc: "List project files. Args: {dir?}" },
  { name: "run_code", desc: "Run code in a sandbox. Args: {language: python|javascript|bash, code}" },
  { name: "create_spreadsheet", desc: "Write xlsx/csv. Args: {path, rows: number[][], sheet_name?}" },
  { name: "analyze_data", desc: "Stats over numbers. Args: {values: number[]}" },
  { name: "http_request", desc: "HTTP call. Args: {url, method?, body?, headers?}" },
  { name: "schedule", desc: "Schedule a follow-up. Args: {when, note}" },
] as const;

export interface ToolResult {
  ok: boolean;
  output: string;
}

export async function dispatchTool(
  name: string,
  args: Record<string, any>,
  ctx: { agentId: string; taskId: string }
): Promise<ToolResult> {
  try {
    let output: string;
    switch (name) {
      case "web_search":
        output = await webSearch(String(args.query || ""));
        break;
      case "browse":
        output = await browse(String(args.url || ""));
        break;
      case "write_file":
        output = await writeFile(String(args.path), String(args.content ?? ""));
        break;
      case "read_file":
        output = await readFile(String(args.path));
        break;
      case "edit_file":
        output = await editFile(String(args.path), String(args.old_string), String(args.new_string));
        break;
      case "list_files":
        output = await listFiles(String(args.dir || "."));
        break;
      case "run_code":
        output = await runCode(String(args.language || "python"), String(args.code || ""));
        break;
      case "create_spreadsheet":
        output = await createSpreadsheet(
          String(args.path),
          (args.rows || []) as (string | number)[][],
          String(args.sheet_name || "Sheet1")
        );
        break;
      case "analyze_data":
        output = JSON.stringify(await analyzeData((args.values || []) as number[]));
        break;
      case "http_request":
        output = await httpRequest(
          String(args.url),
          String(args.method || "GET"),
          args.body,
          args.headers
        );
        break;
      case "schedule":
        output = await scheduleTask(ctx.agentId, ctx.taskId, String(args.when || "later"), String(args.note || ""));
        break;
      default:
        return { ok: false, output: `Unknown tool: ${name}` };
    }
    return { ok: true, output: output.slice(0, 20_000) };
  } catch (e: any) {
    return { ok: false, output: `Tool error: ${e?.message || String(e)}` };
  }
}