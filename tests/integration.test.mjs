// Integration test against a running server (npm run dev or start).
// Usage: BASE_URL=http://localhost:3000 node tests/integration.test.mjs
import { test } from "node:test";
import assert from "node:assert";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const j = async (u, o) => {
  const r = await fetch(BASE + u, {
    ...o,
    headers: { "Content-Type": "application/json", ...(o?.headers || {}) },
  });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

test("dashboard responds", async () => {
  const r = await j("/api/dashboard");
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body.agents));
});

test("create + list + delete agent", async () => {
  const c = await j("/api/agents", {
    method: "POST",
    body: JSON.stringify({ name: "Test Agent", role: "QA" }),
  });
  assert.equal(c.status, 200);
  const id = c.body.id;
  const list = await j("/api/agents");
  assert.ok(list.body.find((a) => a.id === id));
  const d = await j(`/api/agents/${id}`, { method: "DELETE" });
  assert.equal(d.status, 200);
});

test("validation rejects bad agent", async () => {
  const r = await j("/api/agents", { method: "POST", body: JSON.stringify({ name: "" }) });
  assert.equal(r.status, 400);
});

test("settings returns config shape", async () => {
  const r = await j("/api/settings");
  assert.equal(r.status, 200);
  assert.equal(typeof r.body.configured, "boolean");
});

test("files list works", async () => {
  const r = await j("/api/files");
  assert.equal(r.status, 200);
  assert.equal(typeof r.body.files, "string");
});