import { redirect } from "next/navigation";
import { getServerEnv } from "@/lib/config/env";
import { isDevLoginAllowed, sanitizeRedirectPath } from "@/lib/validation/auth";
import { getOptionalUser } from "@/server/auth/session";
import { SignInForm } from "@/features/auth/SignInForm";

export const instant = false;

const ERROR_MESSAGES: Record<string, string> = {
  missing_code: "Sign-in was cancelled or incomplete. Please try again.",
  auth_failed: "We couldn't complete sign-in. Please try again.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/admin");
  const user = await getOptionalUser();

  if (user) {
    redirect(nextPath);
  }

  const env = getServerEnv();
  const devLoginEnabled = isDevLoginAllowed(env);
  const initialError = params.error ? ERROR_MESSAGES[params.error] : undefined;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8">
        <p className="text-sm font-medium text-muted">Session Pass Studio</p>
        <h1 className="mt-2 text-[25px] font-semibold leading-tight text-ink">
          Sign in
        </h1>
        <p className="mt-2 text-sm text-muted">
          Use LinkedIn to access your cards or the organiser area.
        </p>

        <div className="mt-6">
          <SignInForm
            nextPath={nextPath}
            devLoginEnabled={devLoginEnabled}
            initialError={initialError}
          />
        </div>
      </div>
    </main>
  );
}
