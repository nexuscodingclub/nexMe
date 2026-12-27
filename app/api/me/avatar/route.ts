import { APP_CONFIG } from "@/lib/config/constants";
import { AppError } from "@/lib/errors/app-error";
import { handle } from "@/lib/errors/handle";
import { isAllowedAvatarUrl } from "@/lib/security/avatar-url";
import { requireUser } from "@/server/auth/session";

export const GET = handle(async () => {
  const user = await requireUser();
  if (!user.avatarUrl || !isAllowedAvatarUrl(user.avatarUrl)) {
    throw new AppError("NOT_FOUND", "No LinkedIn photo available.");
  }

  let upstream: Response;
  try {
    upstream = await fetch(user.avatarUrl, {
      redirect: "manual",
      headers: { Accept: "image/*" },
    });
  } catch {
    throw new AppError("NOT_FOUND", "Could not load photo.");
  }

  // Never follow redirects to arbitrary hosts.
  if (upstream.status >= 300 && upstream.status < 400) {
    throw new AppError("NOT_FOUND", "Could not load photo.");
  }

  if (!upstream.ok) {
    throw new AppError("NOT_FOUND", "Could not load photo.");
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("image/")) {
    throw new AppError("NOT_FOUND", "Could not load photo.");
  }

  const declaredLength = Number(upstream.headers.get("content-length") ?? "0");
  if (declaredLength > APP_CONFIG.maxAvatarBytes) {
    throw new AppError("NOT_FOUND", "Photo is too large.");
  }

  const buffer = await upstream.arrayBuffer();
  if (buffer.byteLength > APP_CONFIG.maxAvatarBytes) {
    throw new AppError("NOT_FOUND", "Photo is too large.");
  }

  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType.split(";")[0] ?? "image/jpeg",
      "Cache-Control": "private, max-age=300",
    },
  });
});
