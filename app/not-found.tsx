import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8">
        <p className="text-sm font-medium text-muted">404</p>
        <h1 className="mt-2 text-[25px] font-semibold text-ink">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-muted">
          The page you asked for isn&apos;t here. Check the link or go back to
          code entry.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
