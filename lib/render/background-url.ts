/**
 * Resolves a stored template background path (`orgId/file.png`) to its public
 * Supabase Storage URL in the `templates` bucket.
 */
export function resolveTemplateBackgroundUrl(path: string): string {
  if (
    path.startsWith("https://") ||
    path.startsWith("http://") ||
    path.startsWith("/") ||
    path.startsWith("blob:")
  ) {
    return path;
  }

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (!base) {
    return path;
  }
  return `${base}/storage/v1/object/public/templates/${path.replace(/^\/+/, "")}`;
}
