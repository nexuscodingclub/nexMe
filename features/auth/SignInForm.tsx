"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SignInFormProps {
  nextPath: string;
  devLoginEnabled: boolean;
  initialError?: string;
}

export function SignInForm({
  nextPath,
  devLoginEnabled,
  initialError,
}: SignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState<"linkedin" | "dev" | null>(null);
  const [error, setError] = useState<string | null>(initialError ?? null);

  async function handleLinkedInSignIn() {
    setError(null);
    setLoading("linkedin");
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "linkedin_oidc",
        options: {
          scopes: "openid profile email",
          redirectTo,
        },
      });
      if (oauthError) {
        setError("Couldn't start LinkedIn sign-in. Please try again.");
        setLoading(null);
      }
    } catch {
      setError("Couldn't start LinkedIn sign-in. Please try again.");
      setLoading(null);
    }
  }

  async function handleDevSignIn(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading("dev");

    try {
      const response = await fetch("/api/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Sign-in failed.");
        setLoading(null);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-[var(--radius-control)] border border-danger bg-surface px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleLinkedInSignIn}
        disabled={loading !== null}
        className="flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] bg-primary px-4 py-3 text-base font-medium text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {loading === "linkedin"
          ? "Opening LinkedIn..."
          : "Sign in with LinkedIn"}
      </button>

      {devLoginEnabled && (
        <div className="border-t border-border pt-6">
          <p className="mb-3 text-sm font-medium text-muted">
            Development sign-in
          </p>
          <form onSubmit={handleDevSignIn} className="space-y-4">
            <div>
              <label
                htmlFor="dev-email"
                className="mb-1 block text-sm font-medium text-ink"
              >
                Email
              </label>
              <input
                id="dev-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="dev-password"
                className="mb-1 block text-sm font-medium text-ink"
              >
                Password
              </label>
              <input
                id="dev-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={loading !== null}
              className="flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-base font-medium text-ink hover:opacity-90 disabled:opacity-60"
            >
              {loading === "dev" ? "Signing in..." : "Sign in with email"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
