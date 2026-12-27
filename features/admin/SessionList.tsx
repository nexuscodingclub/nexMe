"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface SessionListItem {
  id: string;
  title: string;
  speaker: string;
  venue: string;
  startsAtLabel: string;
  endsAtLabel: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  totalClaims: number;
  codeCount: number;
}

interface SessionListProps {
  initialSessions: SessionListItem[];
  timezone: string;
}

const STATUS_LABELS: Record<SessionListItem["status"], string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
};

export function SessionList({ initialSessions, timezone }: SessionListProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, speaker, venue, startsAt, endsAt }),
      });
      const payload = (await response.json()) as {
        session?: { id: string };
        error?: { message?: string };
      };
      if (!response.ok || !payload.session) {
        setError(payload.error?.message ?? "Couldn't create session.");
        return;
      }
      router.push(`/admin/sessions/${payload.session.id}`);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">Create session</h2>
        <p className="mt-1 text-sm text-muted">
          Times are entered in {timezone} and stored in UTC.
        </p>

        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="session-title"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Title
            </label>
            <input
              id="session-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="session-speaker"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Speaker
            </label>
            <input
              id="session-speaker"
              required
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="session-venue"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Venue
            </label>
            <input
              id="session-venue"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="session-start"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Starts ({timezone})
            </label>
            <input
              id="session-start"
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="session-end"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Ends ({timezone})
            </label>
            <input
              id="session-end"
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            {error && (
              <p role="alert" className="mb-3 text-sm text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create session"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">All sessions</h2>

        {initialSessions.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No sessions yet. Create your first session above to generate codes.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {initialSessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/sessions/${session.id}`}
                      className="font-semibold text-ink hover:underline"
                    >
                      {session.title}
                    </Link>
                    <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2 py-0.5 text-xs font-medium text-muted">
                      {STATUS_LABELS[session.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {session.speaker} · {session.venue} · {session.startsAtLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {session.codeCount} code{session.codeCount === 1 ? "" : "s"}{" "}
                    · {session.totalClaims} claim
                    {session.totalClaims === 1 ? "" : "s"}
                  </p>
                </div>

                <Link
                  href={`/admin/sessions/${session.id}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90"
                >
                  Manage
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
