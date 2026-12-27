import { createHmac } from "node:crypto";
import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { headers } from "next/headers";
import Link from "next/link";
import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { verifyCertificate } from "@/server/services/verify-service";

export const metadata: Metadata = {
  title: "Certificate verification — Session Pass Studio",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

async function hashRequestIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const realIp = h.get("x-real-ip");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return createHmac("sha256", getServerEnv().COOKIE_SECRET)
    .update(rawIp)
    .digest("hex")
    .slice(0, 32);
}

async function VerificationResult({
  params,
}: {
  params: Promise<{ verifyId: string }>;
}) {
  await io();
  const { verifyId } = await params;
  const ipKey = await hashRequestIp();

  let result;
  try {
    result = await verifyCertificate({ verifyId, ipKey });
  } catch (error) {
    if (error instanceof AppError && error.code === "RATE_LIMITED") {
      return (
        <div className="w-full rounded-[var(--radius-panel)] border border-danger bg-surface p-8 text-center">
          <h1 className="text-[25px] font-semibold text-ink">
            Too many checks
          </h1>
          <p className="mt-2 text-sm text-muted">{error.message}</p>
        </div>
      );
    }
    throw error;
  }

  if (!result) {
    return (
      <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8 text-center">
        <h1 className="text-[25px] font-semibold text-ink">
          No certificate found
        </h1>
        <p className="mt-2 text-sm text-muted">
          Check the certificate ID or scan the QR code again.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-block rounded-[var(--radius-control)] px-3 py-1 text-sm font-semibold ${
            result.revoked
              ? "border border-danger bg-bg text-danger"
              : "border border-success bg-bg text-success"
          }`}
        >
          {result.revoked ? "Revoked" : "Valid certificate"}
        </span>
        <span className="font-mono text-xs text-muted">{result.verifyId}</span>
      </div>

      <h1 className="mt-4 text-[31px] font-semibold leading-tight text-ink">
        {result.fullName}
      </h1>

      <dl className="mt-6 space-y-3 border-t border-border pt-4 text-sm">
        <div>
          <dt className="text-muted">Session</dt>
          <dd className="font-medium text-ink">{result.sessionTitle}</dd>
        </div>
        <div>
          <dt className="text-muted">Organisation</dt>
          <dd className="font-medium text-ink">{result.organizationName}</dd>
        </div>
        <div>
          <dt className="text-muted">Date</dt>
          <dd className="font-medium text-ink">{result.dateLabel}</dd>
        </div>
      </dl>

      {result.revoked && (
        <p className="mt-4 rounded-[var(--radius-control)] bg-bg px-3 py-2 text-sm text-danger">
          This certificate was revoked by the organiser and is no longer valid.
        </p>
      )}
    </div>
  );
}

export default function VerifyPage({
  params,
}: {
  params: Promise<{ verifyId: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-12">
      <p className="mb-4 text-sm font-medium text-muted">
        Session Pass Studio · Certificate Check
      </p>

      <Suspense
        fallback={
          <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8 text-center">
            <p className="text-sm text-muted">Checking certificate...</p>
          </div>
        }
      >
        <VerificationResult params={params} />
      </Suspense>

      <p className="mt-6 text-sm text-muted">
        <Link href="/" className="font-medium text-primary underline">
          Back to Session Pass Studio
        </Link>
      </p>
    </main>
  );
}
