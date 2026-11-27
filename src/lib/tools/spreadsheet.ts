import * as XLSX from "xlsx";
import { putFile, putFileBuffer } from "../storage";

/** Create an xlsx or csv from a 2D array (first row = headers). */
export async function createSpreadsheet(
  file: string,
  rows: (string | number)[][],
  sheetName = "Sheet1"
): Promise<string> {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || "Sheet1");

  const isCsv = file.toLowerCase().endsWith(".csv");
  const target = isCsv ? file : file.endsWith(".xlsx") ? file : file + ".xlsx";

  if (isCsv) {
    const csv = XLSX.utils.sheet_to_csv(ws);
    await putFile(target, csv);
  } else {
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    await putFileBuffer(target, buf);
  }
  return `Created spreadsheet ${target} with ${rows.length} rows`;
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