/** N'accepte qu'un chemin interne : "/…", mais ni "//evil.com" ni "/\evil.com". */
export function safeRedirect(value: string | null): string {
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) {
    return value;
  }
  return "/catalogue";
}

export function loginPath(redirect: string): string {
  return `/login?redirect=${encodeURIComponent(redirect)}`;
}
