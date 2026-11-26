import { test } from "node:test";
import assert from "node:assert";

// Pure-logic test of the JSON repair strategy (mirrors src/lib/llm.ts parseJSON).
function parseJSON(raw) {
  let s = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(s);
  } catch {
    const m = s.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (m) return JSON.parse(m[1]);
    throw new Error("bad json");
  }
}

test("parses plain json", () => {
  assert.deepEqual(parseJSON('{"a":1}'), { a: 1 });
});

test("strips code fences", () => {
  assert.deepEqual(parseJSON('```json\n{"a":2}\n```'), { a: 2 });
});

test("extracts json from prose", () => {
  assert.deepEqual(parseJSON('here you go: {"a":3} thanks'), { a: 3 });
});

// analyze_data logic
function analyzeData(values) {
  const nums = values.map(Number).filter((n) => Number.isFinite(n));
  if (!nums.length) return { count: 0 };
  const sum = nums.reduce((a, b) => a + b, 0);
  return { count: nums.length, sum, mean: sum / nums.length, min: Math.min(...nums), max: Math.max(...nums) };
}

test("analyze_data computes stats", () => {
  const r = analyzeData([1, 2, 3, "4", NaN]);
  assert.equal(r.count, 4);
  assert.equal(r.sum, 10);
  assert.equal(r.mean, 2.5);
  assert.equal(r.min, 1);
  assert.equal(r.max, 4);
});

test("analyze_data empty", () => {
  assert.deepEqual(analyzeData([]), { count: 0 });
});

// path traversal guard (mirrors safePath)
import path from "node:path";
const ROOT = path.resolve("/tmp/ws");
function safePath(rel) {
  const abs = path.resolve(ROOT, rel);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) throw new Error("escape");
  return abs;
}
test("safePath blocks traversal", () => {
  assert.throws(() => safePath("../../etc/passwd"));
  assert.doesNotThrow(() => safePath("a/b.txt"));
});