const DEFAULT_ADMIN_REDIRECT = "/admin";

export function getSafeRedirectPath(
  rawPath: string | null | undefined,
  fallback: string = DEFAULT_ADMIN_REDIRECT
): string {
  if (!rawPath) return fallback;

  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/admin")) return fallback;
  if (trimmed.startsWith("//") || trimmed.includes("\\")) return fallback;

  return trimmed;
}
