"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

interface CodeSummary {
  code: string;
  cardType: "ATTENDING" | "COMPLETION";
  sessionTitle: string;
  speaker: string;
  venue: string;
  organizationName: string;
  dateLabel: string;
}

interface CodeEntryFormProps {
  initialCode?: string;
}

function cleanDisplayCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

export function CodeEntryForm({ initialCode = "" }: CodeEntryFormProps) {
  const [rawCode, setRawCode] = useState(() => cleanDisplayCode(initialCode));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{
    code?: string;
    message: string;
  } | null>(null);
  const [summary, setSummary] = useState<CodeSummary | null>(null);

  const slots = useMemo(
    () => Array.from({ length: 8 }, (_, index) => rawCode[index] ?? ""),
    [rawCode],
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (rawCode.length === 0) {
      setError({ message: "Enter your 8-character code." });
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/codes/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: rawCode }),
      });
      const payload = (await response.json()) as {
        summary?: CodeSummary;
        error?: { code?: string; message?: string };
      };

      if (!response.ok || !payload.summary) {
        setError({
          code: payload.error?.code,
          message:
            payload.error?.message ??
            "That code didn't work. Check it with the speaker.",
        });
        return;
      }

      setSummary(payload.summary);
    } catch {
      setError({
        message: "Couldn't reach the server. Check your connection and retry.",
      });
    } finally {
      setLoading(false);
    }
  }

  if (summary) {
    return (
      <div
        aria-live="polite"
        className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-6 text-left sm:p-8"
      >
        <span className="inline-block rounded-[var(--radius-control)] bg-highlight px-3 py-1 text-sm font-semibold text-[#161a2b]">
          {summary.cardType === "COMPLETION"
            ? "Completion certificate"
            : "Attending card"}
        </span>

        <h2 className="mt-4 text-[25px] font-semibold leading-tight text-ink">
          {summary.sessionTitle}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {summary.organizationName} · {summary.dateLabel}
        </p>

        <dl className="mt-4 grid grid-cols-1 gap-2 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Speaker</dt>
            <dd className="font-medium text-ink">{summary.speaker}</dd>
          </div>
          <div>
            <dt className="text-muted">Venue</dt>
            <dd className="font-medium text-ink">{summary.venue}</dd>
          </div>
        </dl>

        <p className="mt-4 rounded-[var(--radius-control)] bg-bg px-3 py-2 text-sm text-success">
          Code {summary.code} verified. Your ticket is saved for 30 minutes.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/sign-in?next=/"
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-base font-medium text-on-primary hover:opacity-90"
          >
            Continue with LinkedIn
          </Link>
          <button
            type="button"
            onClick={() => {
              setSummary(null);
              setError(null);
            }}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90"
          >
            Use another code
          </button>
        </div>

        <p className="mt-3 text-xs text-muted">
          Card preview and claiming continue in Phase 5.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-6 sm:p-8"
      noValidate
    >
      <label
        htmlFor="access-code-input"
        className="block text-sm font-medium text-muted"
      >
        Enter the 8-character code from your speaker
      </label>

      <div className="relative mt-4">
        <div
          aria-hidden="true"
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[var(--radius-panel)] border border-control-border bg-bg p-3"
        >
          <div className="grid grid-cols-4 gap-1.5">
            {slots.slice(0, 4).map((char, idx) => (
              <span
                key={`left-${idx}`}
                className="flex h-12 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface font-mono text-xl font-semibold text-ink"
              >
                {char}
              </span>
            ))}
          </div>

          <span className="h-10 border-l-2 border-dashed border-highlight" />

          <div className="grid grid-cols-4 gap-1.5">
            {slots.slice(4, 8).map((char, idx) => (
              <span
                key={`right-${idx}`}
                className="flex h-12 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface font-mono text-xl font-semibold text-ink"
              >
                {char}
              </span>
            ))}
          </div>
        </div>

        {/* One real accessible input covering the visual ticket stub for keyboard, paste, and screen readers. */}
        <input
          id="access-code-input"
          name="code"
          type="text"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          value={rawCode}
          onChange={(event) => {
            setRawCode(cleanDisplayCode(event.target.value));
            if (error) setError(null);
          }}
          onPaste={(event) => {
            event.preventDefault();
            const pasted = event.clipboardData.getData("text");
            setRawCode(cleanDisplayCode(pasted));
            if (error) setError(null);
          }}
          aria-describedby={error ? "access-code-error" : "access-code-hint"}
          aria-invalid={error ? "true" : "false"}
          className="absolute inset-0 h-full w-full cursor-text rounded-[var(--radius-panel)] bg-transparent text-transparent caret-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </div>

      <p id="access-code-hint" className="mt-2 text-xs text-muted">
        Format: XXXX-XXXX (spaces and hyphens are ignored).
      </p>

      <div aria-live="polite" className="mt-4 min-h-[24px]">
        {error && (
          <div
            id="access-code-error"
            role="alert"
            className="rounded-[var(--radius-control)] border border-danger bg-bg px-3 py-2 text-sm text-danger"
          >
            <p>{error.message}</p>
            {error.code === "RATE_LIMITED" && (
              <Link
                href="/sign-in?next=/"
                className="mt-2 inline-block font-medium text-primary underline"
              >
                Sign in with LinkedIn
              </Link>
            )}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 py-3 text-base font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
      >
        {loading ? "Checking code..." : "Continue"}
      </button>
    </form>
  );
}
