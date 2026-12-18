"use client";

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  fields: Record<string, string>;
}

/** JSON fetch that never throws: network failures come back as error "network". */
export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
      headers: opts.body === undefined ? undefined : { "content-type": "application/json" },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
      credentials: "same-origin",
      signal: opts.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, status: res.status, data: null, error: data?.error ?? "server_error", fields: data?.fields ?? {} };
    return { ok: true, status: res.status, data, error: null, fields: {} };
  } catch (e) {
    if ((e as Error).name === "AbortError") return { ok: false, status: 0, data: null, error: "aborted", fields: {} };
    return { ok: false, status: 0, data: null, error: "network", fields: {} };
  }
}
