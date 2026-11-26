/** Fetch a URL and return readable text (HTML stripped, truncated). */
export async function browse(url: string): Promise<string> {
  if (!/^https?:\/\//i.test(url)) throw new Error("URL must start with http(s)://");
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (OPERANT AI)" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Fetch failed (${res.status})`);
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    return (await res.text()).slice(0, 15_000);
  }
  let html = await res.text();
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `Content from ${url}:\n${html.slice(0, 15_000)}`;
}

/** Generic HTTP request tool. */
export async function httpRequest(
  url: string,
  method = "GET",
  body?: string,
  headers?: Record<string, string>
): Promise<string> {
  const res = await fetch(url, {
    method: method.toUpperCase(),
    headers: { "User-Agent": "OPERANT-AI", ...(headers || {}) },
    body: body && method.toUpperCase() !== "GET" ? body : undefined,
  });
  const text = await res.text();
  return `HTTP ${res.status} ${res.statusText}\n${text.slice(0, 15_000)}`;
}