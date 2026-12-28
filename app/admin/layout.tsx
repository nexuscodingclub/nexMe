import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors/app-error";
import { requireMember } from "@/server/auth/session";
import { SignOutButton } from "@/features/admin/SignOutButton";

export const instant = false;

function AdminShellFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-bg md:flex-row">
      <aside className="flex w-full flex-col border-b border-border bg-surface p-4 md:w-64 md:border-b-0 md:border-r">
        <div>
          <p className="text-sm font-semibold text-ink">Session Pass Studio</p>
          <p className="mt-1 text-xs text-muted">Checking access...</p>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 md:px-8">
        <p className="text-sm text-muted">Loading organiser area...</p>
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  let member;
  try {
    member = await requireMember();
  } catch (error) {
    if (error instanceof AppError && error.code === "UNAUTHENTICATED") {
      redirect("/sign-in?next=/admin");
    }

    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8">
          <h1 className="text-[25px] font-semibold text-ink">Access denied</h1>
          <p className="mt-3 text-base text-muted">
            Your account is not listed as an organiser for this studio. Ask the
            owner to add your email.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90"
            >
              Back home
            </Link>
            <div className="sm:w-32">
              <SignOutButton />
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg md:flex-row">
      <aside className="flex w-full flex-col border-b border-border bg-surface p-4 md:w-64 md:border-b-0 md:border-r">
        <div>
          <p className="text-sm font-semibold text-ink">Session Pass Studio</p>
          <p className="mt-1 truncate text-xs text-muted">{member.email}</p>
          <p className="mt-0.5 text-xs font-medium text-muted">
            {member.role === "OWNER" ? "Owner" : "Admin"}
          </p>
        </div>

        <nav aria-label="Admin navigation" className="mt-6 flex flex-row gap-2 md:flex-col">
          <Link
            href="/admin"
            className="flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-ink hover:bg-bg"
          >
            Overview
          </Link>
          <Link
            href="/admin/sessions"
            className="flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-ink hover:bg-bg"
          >
            Sessions
          </Link>
          <Link
            href="/admin/templates"
            className="flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-ink hover:bg-bg"
          >
            Templates
          </Link>
          {member.role === "OWNER" && (
            <Link
              href="/admin/team"
              className="flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-ink hover:bg-bg"
            >
              Team
            </Link>
          )}
        </nav>

        <div className="mt-6 md:mt-auto">
          <SignOutButton />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 md:px-8">
        {children}
      </main>
    </div>
  );
}
