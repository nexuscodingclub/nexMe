"use client";

import Link from "next/link";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8">
        <h1 className="text-[25px] font-semibold text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted">
          Please try again. If this keeps happening, ask your event organiser.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
