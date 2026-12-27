import Link from "next/link";
import { getOptionalUser } from "@/server/auth/session";
import { DeleteMyDataButton } from "@/features/account/DeleteMyDataButton";

export const instant = false;

export default async function PrivacyPage() {
  const user = await getOptionalUser();

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
      <Link href="/" className="text-sm font-medium text-primary underline">
        ← Back home
      </Link>

      <h1 className="mt-4 text-[31px] font-semibold leading-tight text-ink">
        Privacy and your data
      </h1>

      <div className="mt-6 space-y-6 rounded-[var(--radius-panel)] border border-border bg-surface p-6 text-sm leading-relaxed text-ink">
        <section>
          <h2 className="text-base font-semibold text-ink">What we keep</h2>
          <p className="mt-1 text-muted">
            When you sign in and claim a card, we store your name, email (if
            provided by LinkedIn), branch, college, optional year, optional
            LinkedIn profile URL, and your claimed card records.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">
            What we never store
          </h2>
          <p className="mt-1 text-muted">
            Generated card PNGs and any photo you pick from your device stay in
            your browser and are never uploaded or saved on our servers. We do
            not store LinkedIn access or refresh tokens.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">
            Who sees your details
          </h2>
          <p className="mt-1 text-muted">
            Session organisers in the host organisation can view and export
            claims for their sessions. Public certificate verification pages
            only display your name, session title, organisation, date, and
            whether the certificate is valid or revoked — never your email,
            photo, branch, or LinkedIn link.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-ink">How long we keep it</h2>
          <p className="mt-1 text-muted">
            Attendee data is kept for up to 12 months by default unless you
            delete it sooner.
          </p>
        </section>

        <section className="border-t border-border pt-6">
          <h2 className="text-base font-semibold text-ink">Delete my data</h2>
          <p className="mt-1 text-muted">
            You can remove your profile and all claimed cards at any time. Once
            deleted, your completion certificates will immediately stop
            verifying.
          </p>

          <div className="mt-4">
            {user ? (
              <DeleteMyDataButton />
            ) : (
              <Link
                href="/sign-in?next=/privacy"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
              >
                Sign in to delete your data
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
