import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";

/**
 * Verifies same-origin `Origin` header and `application/json` content type
 * on state-changing API routes (docs/api-contract.md, docs/security-privacy.md).
 */
export function assertSameOriginJsonRequest(request: Request): void {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Requests must use application/json.",
    );
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return;
  }

  let allowedOrigin: string;
  try {
    allowedOrigin = new URL(getServerEnv().APP_URL).origin;
  } catch {
    throw new AppError("INTERNAL", "Invalid server origin configuration.");
  }

  let requestOrigin: string;
  try {
    requestOrigin = new URL(origin).origin;
  } catch {
    throw new AppError("FORBIDDEN", "Invalid request origin.");
  }

  if (requestOrigin !== allowedOrigin) {
    throw new AppError("FORBIDDEN", "Cross-origin requests are not allowed.");
  }
}
