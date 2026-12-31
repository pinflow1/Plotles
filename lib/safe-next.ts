// Where to go after signing in. `next` comes from the address bar, so anyone
// can write it: only a page inside Plotless is followed. Another website, or a
// javascript: link (which the router would run), goes to the dashboard.
export function safeNext(next: string | null, origin: string): string {
  const fallback = "/dashboard";
  if (!next) return fallback;
  try {
    const url = new URL(next, origin);
    const path = url.pathname + url.search + url.hash;
    // A path starting "//" would be read as another website.
    return url.origin === origin && path.startsWith("/") && !path.startsWith("//") ? path : fallback;
  } catch {
    return fallback;
  }
}
