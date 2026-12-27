import Link from "next/link";
import { redirect } from "next/navigation";
import type { TemplateLayout } from "@/lib/validation/template-layout";
import { getOptionalUser } from "@/server/auth/session";
import { listMyClaims } from "@/server/services/claim-service";
import { MyCardsList } from "@/features/claim/MyCardsList";

export const instant = false;

export default async function MyCardsPage() {
  const user = await getOptionalUser();
  if (!user) {
    redirect("/sign-in?next=/my-cards");
  }

  const claims = await listMyClaims(user.id);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[31px] font-semibold leading-tight text-ink">
            My cards
          </h1>
          <p className="mt-1 text-sm text-muted">
            Re-download your cards anytime, even after a code closes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/privacy"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
          >
            Privacy
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
          >
            Enter another code
          </Link>
        </div>
      </div>

      <MyCardsList
        initialCards={claims.map((claim) => ({
          ...claim,
          layout: claim.layout as TemplateLayout,
        }))}
      />
    </main>
  );
}
