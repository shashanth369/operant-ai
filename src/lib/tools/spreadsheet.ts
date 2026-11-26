import { safePath, relPath } from "../workspace";
import * as XLSX from "xlsx";
import fs from "fs";
import path from "path";

/** Create an xlsx or csv from a 2D array (first row = headers). */
export async function createSpreadsheet(
  file: string,
  rows: (string | number)[][],
  sheetName = "Sheet1"
): Promise<string> {
  const abs = safePath(file);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || "Sheet1");
  if (file.toLowerCase().endsWith(".csv")) {
    XLSX.writeFile(wb, abs, { bookType: "csv" });
  } else {
    XLSX.writeFile(wb, abs.endsWith(".xlsx") ? abs : abs + ".xlsx");
  }
  return `Created spreadsheet ${relPath(abs)} with ${rows.length} rows`;
}

/** Summarize a numeric column: count, sum, mean, min, max. */
export async function analyzeData(
  values: number[]
): Promise<Record<string, number>> {
  const nums = values.map(Number).filter((n) => Number.isFinite(n));
  if (!nums.length) return { count: 0 };
  const sum = nums.reduce((a, b) => a + b, 0);
  return {
    count: nums.length,
    sum,
    mean: sum / nums.length,
    min: Math.min(...nums),
    max: Math.max(...nums),
  };
}