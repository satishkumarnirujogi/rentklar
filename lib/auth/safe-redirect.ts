/**
 * Returns the path if it is a same-origin relative path, otherwise null.
 * Rejects protocol-relative ("//x"), backslash ("/\x") and control-character tricks
 * that browsers and the URL parser would resolve to another host.
 */
export function safeRelativePath(path: string | null | undefined, origin: string): string | null {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return null;
  if (/[\\\u0000-\u001F\u007F]/.test(path)) return null;
  try {
    const resolved = new URL(path, origin);
    if (resolved.origin !== new URL(origin).origin) return null;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return null;
  }
}
