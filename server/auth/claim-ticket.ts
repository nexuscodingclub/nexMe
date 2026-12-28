import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { APP_CONFIG } from "@/lib/config/constants";
import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";

export interface ClaimTicketPayload {
  accessCodeId: string;
  sessionCardId: string;
  sessionId: string;
  cardType: "ATTENDING" | "COMPLETION";
  exp: number; // Unix seconds
}

function sign(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

export function createClaimTicket(
  data: Omit<ClaimTicketPayload, "exp">,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const payload: ClaimTicketPayload = {
    ...data,
    exp: nowSeconds + APP_CONFIG.claimTicketTtlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = sign(encoded, secret);
  return `${encoded}.${signature}`;
}

export function verifyClaimTicket(
  token: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): ClaimTicketPayload {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }

  const [encoded, providedSig] = parts;
  const expectedSig = sign(encoded, secret);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    typeof (parsed as ClaimTicketPayload).accessCodeId !== "string" ||
    typeof (parsed as ClaimTicketPayload).sessionCardId !== "string" ||
    typeof (parsed as ClaimTicketPayload).sessionId !== "string" ||
    ((parsed as ClaimTicketPayload).cardType !== "ATTENDING" &&
      (parsed as ClaimTicketPayload).cardType !== "COMPLETION") ||
    typeof (parsed as ClaimTicketPayload).exp !== "number"
  ) {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }

  const payload = parsed as ClaimTicketPayload;
  if (payload.exp <= nowSeconds) {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }

  return payload;
}

export function buildClaimTicketCookieHeader(token: string): string {
  const isProd = getServerEnv().NODE_ENV === "production";
  const attributes = [
    `${APP_CONFIG.claimTicketCookieName}=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${APP_CONFIG.claimTicketTtlSeconds}`,
  ];
  if (isProd) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}

export function createSignedClaimTicketCookie(
  data: Omit<ClaimTicketPayload, "exp">,
): string {
  const env = getServerEnv();
  const token = createClaimTicket(data, env.COOKIE_SECRET);
  return buildClaimTicketCookieHeader(token);
}

export async function getOptionalClaimTicket(): Promise<ClaimTicketPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(APP_CONFIG.claimTicketCookieName)?.value;
  if (!token) {
    return null;
  }
  await io();
  try {
    return verifyClaimTicket(token, getServerEnv().COOKIE_SECRET);
  } catch {
    return null;
  }
}

export async function requireClaimTicket(): Promise<ClaimTicketPayload> {
  const ticket = await getOptionalClaimTicket();
  if (!ticket) {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }
  return ticket;
}
