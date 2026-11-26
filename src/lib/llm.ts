import { db, now } from "./db";

export interface LLMConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export function getLLMConfig(overrides?: Partial<LLMConfig>): LLMConfig {
  const row = (key: string) =>
    (db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
      | { value: string }
      | undefined)?.value;

  return {
    baseUrl:
      overrides?.baseUrl ||
      row("baseUrl") ||
      process.env.LLM_BASE_URL ||
      "https://api.openai.com/v1",
    apiKey: overrides?.apiKey || row("apiKey") || process.env.LLM_API_KEY || "",
    model: overrides?.model || row("model") || process.env.LLM_MODEL || "gpt-4o-mini",
  };
}

export function isConfigured(cfg = getLLMConfig()): boolean {
  // Local servers (ollama/lmstudio/vllm) don't need a key.
  if (/localhost|127\.0\.0\.1|0\.0\.0\.0/.test(cfg.baseUrl)) return true;
  return !!cfg.apiKey;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function chat(
  messages: ChatMessage[],
  opts: { temperature?: number; json?: boolean; config?: LLMConfig } = {}
): Promise<string> {
  const cfg = opts.config || getLLMConfig();
  if (!isConfigured(cfg)) {
    throw new Error(
      "No LLM configured. Open Settings and add an OpenAI-compatible base URL + API key."
    );
  }
  const url = cfg.baseUrl.replace(/\/$/, "") + "/chat/completions";
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: opts.temperature ?? 0.3,
      messages,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`LLM request failed (${res.status}): ${text.slice(0, 400)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("LLM returned no content");
  return content;
}

/** Ask the model for strict JSON. Strips code fences and repairs common issues. */
export async function chatJSON<T = unknown>(
  messages: ChatMessage[],
  opts: { temperature?: number; config?: LLMConfig } = {}
): Promise<T> {
  const raw = await chat(messages, { ...opts, json: true });
  return parseJSON<T>(raw);
}

export function parseJSON<T = unknown>(raw: string): T {
  let s = raw.trim();
  // strip ```json fences
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/,"").trim();
  try {
    return JSON.parse(s) as T;
  } catch {
    // grab the first {...} or [...] block
    const m = s.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (m) return JSON.parse(m[1]) as T;
    throw new Error("Failed to parse JSON from model: " + s.slice(0, 200));
  }
}