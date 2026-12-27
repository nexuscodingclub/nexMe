/**
 * Allows only HTTPS URLs pointing to LinkedIn media hosts (`*.licdn.com`).
 * Used by the server avatar proxy to prevent SSRF (docs/security-privacy.md).
 */
export function isAllowedAvatarUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== "string") {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname === "licdn.com" || hostname.endsWith(".licdn.com")) {
    return true;
  }

  return false;
}
