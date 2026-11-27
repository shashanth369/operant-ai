import { sql, initDb } from "../db";

async function tavilyKey(): Promise<string> {
  await initDb();
  const r = await sql`SELECT value FROM settings WHERE key='tavily'`;
  return (r.rows[0]?.value as string) || process.env.TAVILY_API_KEY || "";
}

interface Result {
  title: string;
  url: string;
  snippet: string;
}

function strip(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** DuckDuckGo HTML fallback — no key required. */
async function ddg(query: string): Promise<Result[]> {
  const res = await fetch(
    "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query),
    { headers: { "User-Agent": "Mozilla/5.0 (OPERANT AI)" } }
  );
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const html = await res.text();
  const out: Result[] = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 8) {
    let url = m[1];
    const ddgRedirect = url.match(/uddg=([^&]+)/);
    if (ddgRedirect) url = decodeURIComponent(ddgRedirect[1]);
    out.push({ title: strip(m[2]), url, snippet: "" });
  }
  // snippets
  const snips = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)];
  out.forEach((r, i) => (r.snippet = snips[i] ? strip(snips[i][1]) : ""));
  return out;
}

async function tavily(query: string): Promise<Result[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: await tavilyKey(),
      query,
      max_results: 8,
      include_answer: false,
    }),
  });
  if (!res.ok) throw new Error(`Tavily failed (${res.status})`);
  const data = await res.json();
  return (data.results || []).map((r: any) => ({
    title: r.title,
    url: r.url,
    snippet: r.content,
  }));
}

export async function webSearch(query: string): Promise<string> {
  if (!query?.trim()) throw new Error("Empty query");
  let results: Result[];
  try {
    results = (await tavilyKey()) ? await tavily(query) : await ddg(query);
  } catch (e) {
    results = await ddg(query); // fallback
  }
  if (!results.length) return `No results for "${query}"`;
  return results
    .map(
      (r, i) =>
        `${i + 1}. ${r.title}\n   ${r.url}${r.snippet ? "\n   " + r.snippet : ""}`
    )
    .join("\n");
}