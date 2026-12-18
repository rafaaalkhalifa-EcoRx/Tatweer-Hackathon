const UNSAFE = /[\u0000-\u001f\u007f\\]/;

/** Only same-site paths are allowed as a post-sign-in destination. */
export function safeNext(v: string | null | undefined, fallback = "/account") {
  if (!v) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(v);
  } catch {
    return fallback;
  }
  for (const c of [v, decoded]) {
    if (!c.startsWith("/") || c.startsWith("//") || UNSAFE.test(c) || c.includes("://")) return fallback;
  }
  return v;
}
