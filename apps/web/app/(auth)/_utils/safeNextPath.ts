/**
 * Where to go after signing in: the `?next=` path the proxy added, if it is a path on this site.
 * Anything else ("https://evil.example", "//evil.example", "/\evil") falls back to "/".
 */
export const safeNextPath = (next: string | null | undefined): string => {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next === "/login" || next.startsWith("/login?") || next.startsWith("/login/")) return "/";
  return next;
};
