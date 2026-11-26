"use client";
import React, { useEffect, useState } from "react";
import { get, post } from "@/lib/client";

export default function Settings() {
  const [s, setS] = useState<any>(null);
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [tavily, setTavily] = useState("");
  const [msg, setMsg] = useState("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    get("/api/settings").then((d) => {
      setS(d);
      setBaseUrl(d.baseUrl);
      setModel(d.model);
    });
  }, []);

  const save = async () => {
    setMsg("");
    try {
      await post("/api/settings", { baseUrl, model, apiKey, tavily });
      setApiKey("");
      setMsg("Saved.");
      setS(await get("/api/settings"));
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const test = async () => {
    setTesting(true);
    setMsg("");
    try {
      const r = await post("/api/settings/test", {});
      setMsg(`Connection OK — model replied: "${r.sample}"`);
    } catch (e: any) {
      setMsg("Failed: " + e.message);
    } finally {
      setTesting(false);
    }
  };

  if (!s) return <div className="text-muted">Loading…</div>;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card p-6">
        <h2 className="mb-1 text-lg font-semibold">AI configuration</h2>
        <p className="mb-4 text-sm text-muted">
          Any OpenAI-compatible endpoint works: OpenAI, Groq, Together, OpenRouter, Ollama,
          LM Studio, vLLM. The key is stored server-side and never sent to the browser in full.
        </p>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-muted">Base URL</label>
            <input className="input" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-muted">Model</label>
            <input className="input" value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-muted">
              API key {s.hasKey && <span className="text-good">(set: {s.apiKey})</span>}
            </label>
            <input
              className="input"
              type="password"
              placeholder={s.hasKey ? "Leave blank to keep existing" : "sk-…"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-muted">
              Tavily API key (optional web search) {s.tavily && <span className="text-good">(set)</span>}
            </label>
            <input
              className="input"
              type="password"
              placeholder="tvly-… (blank = DuckDuckGo fallback)"
              value={tavily}
              onChange={(e) => setTavily(e.target.value)}
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button className="btn-primary" onClick={save}>Save</button>
            <button className="btn" onClick={test} disabled={testing}>
              {testing ? "Testing…" : "Test connection"}
            </button>
          </div>
          {msg && <div className="text-sm text-accent">{msg}</div>}
        </div>
      </div>
    </div>
  );
}