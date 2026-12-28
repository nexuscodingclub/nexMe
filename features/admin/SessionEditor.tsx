"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface TemplateOption {
  id: string;
  name: string;
  type: "ATTENDING" | "COMPLETION";
  latestVersionId: string;
  version: number;
  width: number;
  height: number;
}

export interface CodeItem {
  id: string;
  code: string;
  formattedCode: string;
  opensAtLocal: string;
  closesAtLocal: string;
  opensAtLabel: string;
  closesAtLabel: string;
  maxClaims: number | null;
  claimCount: number;
  disabled: boolean;
}

export interface CardItem {
  id: string;
  type: "ATTENDING" | "COMPLETION";
  templateVersionId: string;
  templateName: string;
  codes: CodeItem[];
}

export interface SessionDetailData {
  id: string;
  title: string;
  speaker: string;
  venue: string;
  startsAtLocal: string;
  endsAtLocal: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  cards: CardItem[];
}

interface SessionEditorProps {
  initialSession: SessionDetailData;
  templates: TemplateOption[];
  timezone: string;
}

function CardSection({
  sessionId,
  sessionStartsAtLocal,
  sessionEndsAtLocal,
  timezone,
  type,
  card,
  templates,
}: {
  sessionId: string;
  sessionStartsAtLocal: string;
  sessionEndsAtLocal: string;
  timezone: string;
  type: "ATTENDING" | "COMPLETION";
  card?: CardItem;
  templates: TemplateOption[];
}) {
  const router = useRouter();
  const label =
    type === "ATTENDING" ? "Attending card" : "Completion certificate";
  const [templateVersionId, setTemplateVersionId] = useState(
    card?.templateVersionId ?? templates[0]?.latestVersionId ?? "",
  );
  const [opensAt, setOpensAt] = useState(sessionStartsAtLocal);
  const [closesAt, setClosesAt] = useState(sessionEndsAtLocal);
  const [maxClaims, setMaxClaims] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveTemplate(event: React.FormEvent) {
    event.preventDefault();
    if (!templateVersionId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/admin/sessions/${sessionId}/cards/${type.toLowerCase()}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ templateVersionId }),
        },
      );
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Couldn't save template.");
        return;
      }
      setMessage("Template saved.");
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function generateCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const parsedLimit =
        maxClaims.trim() === "" ? null : Number(maxClaims.trim());
      const response = await fetch(
        `/api/admin/sessions/${sessionId}/cards/${type.toLowerCase()}/codes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            opensAt,
            closesAt,
            maxClaims:
              parsedLimit !== null && Number.isFinite(parsedLimit)
                ? parsedLimit
                : null,
          }),
        },
      );
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Couldn't generate code.");
        return;
      }
      setMaxClaims("");
      setMessage("New code generated.");
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleCodeDisabled(code: CodeItem) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/codes/${code.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabled: !code.disabled }),
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Couldn't update code.");
        return;
      }
      setMessage(code.disabled ? "Code enabled." : "Code disabled.");
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
      <h2 className="text-[20px] font-semibold text-ink">{label}</h2>

      <form
        onSubmit={saveTemplate}
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor={`template-${type}`}
            className="mb-1 block text-sm font-medium text-ink"
          >
            Template
          </label>
          <select
            id={`template-${type}`}
            value={templateVersionId}
            onChange={(e) => setTemplateVersionId(e.target.value)}
            className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
          >
            {templates.length === 0 && (
              <option value="">No templates available</option>
            )}
            {templates.map((tpl) => (
              <option key={tpl.latestVersionId} value={tpl.latestVersionId}>
                {tpl.name} (v{tpl.version}, {tpl.width}×{tpl.height})
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={busy || templates.length === 0}
          className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-60"
        >
          {card ? "Update template" : "Enable card"}
        </button>
      </form>

      {card && (
        <>
          <form
            onSubmit={generateCode}
            className="mt-6 grid gap-3 border-t border-border pt-6 sm:grid-cols-3 sm:items-end"
          >
            <div>
              <label
                htmlFor={`opens-${type}`}
                className="mb-1 block text-sm font-medium text-ink"
              >
                Opens ({timezone})
              </label>
              <input
                id={`opens-${type}`}
                type="datetime-local"
                required
                value={opensAt}
                onChange={(e) => setOpensAt(e.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
              />
            </div>

            <div>
              <label
                htmlFor={`closes-${type}`}
                className="mb-1 block text-sm font-medium text-ink"
              >
                Closes ({timezone})
              </label>
              <input
                id={`closes-${type}`}
                type="datetime-local"
                required
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
              />
            </div>

            <div>
              <label
                htmlFor={`limit-${type}`}
                className="mb-1 block text-sm font-medium text-ink"
              >
                Claim limit (optional)
              </label>
              <input
                id={`limit-${type}`}
                type="number"
                min={1}
                placeholder="Unlimited"
                value={maxClaims}
                onChange={(e) => setMaxClaims(e.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
              >
                Generate code
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-ink">Access codes</h3>
            {card.codes.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No codes generated yet for this card.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {card.codes.map((code) => (
                  <li
                    key={code.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-mono text-lg font-semibold text-ink">
                        {code.formattedCode}{" "}
                        {code.disabled && (
                          <span className="ml-2 font-sans text-xs font-medium text-danger">
                            Disabled
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted">
                        {code.opensAtLabel} → {code.closesAtLabel}
                      </p>
                      <p className="text-xs text-muted">
                        Claims: {code.claimCount}
                        {code.maxClaims !== null ? ` / ${code.maxClaims}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/sessions/${sessionId}/screen/${code.id}`}
                        className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-highlight px-4 py-2 text-sm font-semibold text-[#161a2b] hover:opacity-90"
                      >
                        Show on screen
                      </Link>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => toggleCodeDisabled(code)}
                        className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-60"
                      >
                        {code.disabled ? "Enable" : "Disable"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      <div aria-live="polite" className="mt-3 space-y-1">
        {error && <p className="text-sm text-danger">{error}</p>}
        {message && <p className="text-sm text-success">{message}</p>}
      </div>
    </section>
  );
}

export function SessionEditor({
  initialSession,
  templates,
  timezone,
}: SessionEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialSession.title);
  const [speaker, setSpeaker] = useState(initialSession.speaker);
  const [venue, setVenue] = useState(initialSession.venue);
  const [startsAt, setStartsAt] = useState(initialSession.startsAtLocal);
  const [endsAt, setEndsAt] = useState(initialSession.endsAtLocal);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patchSession(body: Record<string, unknown>, okMessage: string) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/sessions/${initialSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Couldn't save session.");
        return;
      }
      setMessage(okMessage);
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setSaving(false);
    }
  }

  const attendingCard = initialSession.cards.find(
    (c) => c.type === "ATTENDING",
  );
  const completionCard = initialSession.cards.find(
    (c) => c.type === "COMPLETION",
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/sessions"
            className="text-sm font-medium text-primary underline"
          >
            ← All sessions
          </Link>
          <h1 className="mt-2 text-[31px] font-semibold leading-tight text-ink">
            {initialSession.title}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Status:{" "}
            <strong className="text-ink">{initialSession.status}</strong> ·
            Timezone: {timezone}
            {initialSession.status !== "PUBLISHED" && (
              <span className="ml-2 text-danger">
                (Publish the session before attendees can use its codes)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/sessions/${initialSession.id}/claims`}
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90"
          >
            View claims
          </Link>
          {initialSession.status !== "PUBLISHED" && (
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                patchSession({ status: "PUBLISHED" }, "Session published.")
              }
              className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              Publish session
            </button>
          )}
          {initialSession.status !== "CLOSED" && (
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                patchSession({ status: "CLOSED" }, "Session closed.")
              }
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-60"
            >
              Close session
            </button>
          )}
        </div>
      </div>

      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">Details</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            patchSession(
              { title, speaker, venue, startsAt, endsAt },
              "Details updated.",
            );
          }}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="edit-title"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Title
            </label>
            <input
              id="edit-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="edit-speaker"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Speaker
            </label>
            <input
              id="edit-speaker"
              required
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="edit-venue"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Venue
            </label>
            <input
              id="edit-venue"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="edit-start"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Starts ({timezone})
            </label>
            <input
              id="edit-start"
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="edit-end"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Ends ({timezone})
            </label>
            <input
              id="edit-end"
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-5 py-2 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-60"
            >
              Save details
            </button>
            <div aria-live="polite" className="mt-2 space-y-1">
              {error && <p className="text-sm text-danger">{error}</p>}
              {message && <p className="text-sm text-success">{message}</p>}
            </div>
          </div>
        </form>
      </section>

      <CardSection
        key={`attending-${initialSession.startsAtLocal}-${initialSession.endsAtLocal}`}
        sessionId={initialSession.id}
        sessionStartsAtLocal={initialSession.startsAtLocal}
        sessionEndsAtLocal={initialSession.endsAtLocal}
        timezone={timezone}
        type="ATTENDING"
        card={attendingCard}
        templates={templates.filter((t) => t.type === "ATTENDING")}
      />

      <CardSection
        key={`completion-${initialSession.startsAtLocal}-${initialSession.endsAtLocal}`}
        sessionId={initialSession.id}
        sessionStartsAtLocal={initialSession.startsAtLocal}
        sessionEndsAtLocal={initialSession.endsAtLocal}
        timezone={timezone}
        type="COMPLETION"
        card={completionCard}
        templates={templates.filter((t) => t.type === "COMPLETION")}
      />
    </div>
  );
}
