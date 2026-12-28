import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors/app-error";
import type { TemplateLayout } from "@/lib/validation/template-layout";
import { getOptionalClaimTicket } from "@/server/auth/claim-ticket";
import { getOptionalUser } from "@/server/auth/session";
import { getClaimContext } from "@/server/services/claim-service";
import { ClaimStudio } from "@/features/claim/ClaimStudio";

export const instant = false;

function ClaimLoadingFallback() {
  return (
    <div className="rounded-[var(--radius-panel)] border border-border bg-surface p-8 text-center">
      <p className="text-sm text-muted">Loading your card studio...</p>
    </div>
  );
}

async function ClaimContent() {
  const ticket = await getOptionalClaimTicket();
  if (!ticket) {
    return (
      <div className="mx-auto w-full max-w-md rounded-[var(--radius-panel)] border border-border bg-surface p-8 text-center">
        <h1 className="text-[25px] font-semibold text-ink">
          Enter your code first
        </h1>
        <p className="mt-2 text-sm text-muted">
          Your claim ticket expired or isn&apos;t set. Enter the code from your
          speaker to continue.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary"
        >
          Enter code
        </Link>
      </div>
    );
  }

  const user = await getOptionalUser();
  if (!user) {
    redirect("/sign-in?next=/claim");
  }

  let context;
  try {
    context = await getClaimContext({
      userId: user.id,
      fallbackName: user.fullName,
      sessionCardId: ticket.sessionCardId,
    });
  } catch (error) {
    if (error instanceof AppError && error.code === "TICKET_EXPIRED") {
      redirect("/");
    }
    throw error;
  }

  return (
    <ClaimStudio
      card={{
        id: context.card.id,
        type: context.card.type,
        layout: context.card.layout as TemplateLayout,
      }}
      session={context.session}
      defaults={context.defaults}
      existingClaim={context.existingClaim}
    />
  );
}

export default function ClaimPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="text-sm font-medium text-primary underline">
          ← Change code
        </Link>
        <Link
          href="/my-cards"
          className="text-sm font-medium text-primary underline"
        >
          My cards
        </Link>
      </div>

      <Suspense fallback={<ClaimLoadingFallback />}>
        <ClaimContent />
      </Suspense>
    </main>
  );
}
