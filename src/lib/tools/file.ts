import { putFile, readFileText, listFilesAll } from "../storage";

export async function writeFile(p: string, content: string): Promise<string> {
  const key = await putFile(p, content);
  return `Wrote ${content.length} bytes to ${key}`;
}

export async function readFile(p: string): Promise<string> {
  const text = await readFileText(p);
  if (text.length > 200_000) return text.slice(0, 200_000) + "\n…(truncated)";
  return text;
}

export async function editFile(p: string, oldStr: string, newStr: string): Promise<string> {
  const src = await readFileText(p);
  if (!src.includes(oldStr)) throw new Error("old_string not found in file");
  await putFile(p, src.replace(oldStr, newStr));
  return `Edited ${p}`;
}

export async function listFiles(dir = "."): Promise<string> {
  return listFilesAll(dir);
}