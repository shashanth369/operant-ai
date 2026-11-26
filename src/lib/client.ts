export async function api<T = any>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export const get = <T = any>(u: string) => api<T>(u);
export const post = <T = any>(u: string, body: any) =>
  api<T>(u, { method: "POST", body: JSON.stringify(body) });
export const patch = <T = any>(u: string, body: any) =>
  api<T>(u, { method: "PATCH", body: JSON.stringify(body) });
export const del = <T = any>(u: string) => api<T>(u, { method: "DELETE" });