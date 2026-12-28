"use client";

import { useState } from "react";
import Link from "next/link";
import {
  createQrCanvas,
  loadCardFonts,
  loadDecodedImage,
} from "@/lib/render/assets";
import { resolveTemplateBackgroundUrl } from "@/lib/render/background-url";
import {
  canvasToPngBlob,
  makeSafePngFilename,
  triggerBlobDownload,
} from "@/lib/render/export";
import { renderCard } from "@/lib/render/render-card";
import { extractLinkedinHandle } from "@/lib/validation/claims";
import type { TemplateLayout } from "@/lib/validation/template-layout";

export interface MyCardItem {
  id: string;
  cardType: "ATTENDING" | "COMPLETION";
  fullName: string;
  branch: string;
  college: string;
  year: string | null;
  linkedinUrl: string | null;
  verifyId: string;
  revoked: boolean;
  createdAt: string;
  layout: TemplateLayout;
  session: {
    id: string;
    title: string;
    speaker: string;
    venue: string;
    organizationName: string;
    dateLabel: string;
  };
}

function MyCardRow({ initial }: { initial: MyCardItem }) {
  const [card, setCard] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(initial.fullName);
  const [branch, setBranch] = useState(initial.branch);
  const [college, setCollege] = useState(initial.college);
  const [year, setYear] = useState(initial.year ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(initial.linkedinUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await loadCardFonts([
        "Plus Jakarta Sans",
        "Syne",
        "Playfair Display",
        "Anton",
        "Noto Sans Devanagari",
        "Noto Sans Telugu",
      ]);
      const canvas = document.createElement("canvas");
      canvas.width = card.layout.width;
      canvas.height = card.layout.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const [backgroundImage, qrCanvas] = await Promise.all([
        card.layout.background.kind === "image"
          ? loadDecodedImage(
              resolveTemplateBackgroundUrl(card.layout.background.path),
            )
          : Promise.resolve(null),
        card.cardType === "COMPLETION"
          ? createQrCanvas(
              `${window.location.origin}/verify/${card.verifyId}`,
              320,
            )
          : Promise.resolve(null),
      ]);

      renderCard(
        ctx,
        card.layout,
        {
          fullName: card.fullName,
          branch: card.branch,
          college: card.college,
          year: card.year ?? "",
          sessionTitle: card.session.title,
          speaker: card.session.speaker,
          venue: card.session.venue,
          date: card.session.dateLabel,
          organization: card.session.organizationName,
          linkedinHandle: extractLinkedinHandle(card.linkedinUrl),
          verifyId: card.verifyId,
        },
        { backgroundImage, qrCanvas },
      );

      const blob = await canvasToPngBlob(canvas);
      triggerBlobDownload(
        blob,
        makeSafePngFilename(card.session.title, card.cardType, card.fullName),
      );
      setMessage("PNG downloaded.");
    } catch {
      setError("Couldn't download card.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/claims/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          branch,
          college,
          year: year || undefined,
          linkedinUrl: linkedinUrl || undefined,
        }),
      });
      const payload = (await response.json()) as {
        claim?: {
          fullName: string;
          branch: string;
          college: string;
          year: string | null;
          linkedinUrl: string | null;
        };
        error?: { message?: string };
      };
      if (!response.ok || !payload.claim) {
        setError(payload.error?.message ?? "Couldn't save changes.");
        return;
      }
      setCard((prev) => ({ ...prev, ...payload.claim }));
      setEditing(false);
      setMessage("Card details updated.");
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-block rounded-[var(--radius-control)] bg-highlight px-2.5 py-0.5 text-xs font-semibold text-[#161a2b]">
            {card.cardType === "COMPLETION"
              ? "Completion certificate"
              : "Attending card"}
          </span>
          <h2 className="mt-2 text-[20px] font-semibold text-ink">
            {card.session.title}
          </h2>
          <p className="text-sm text-muted">
            {card.fullName} · {card.session.organizationName} ·{" "}
            {card.session.dateLabel}
          </p>
          {card.revoked && (
            <p className="mt-1 text-sm font-medium text-danger">Revoked</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || card.revoked}
            onClick={handleDownload}
            className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            Download PNG
          </button>
          {card.cardType === "ATTENDING" && !card.revoked && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing((v) => !v)}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-60"
            >
              {editing ? "Cancel" : "Edit details"}
            </button>
          )}
        </div>
      </div>

      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2"
        >
          <input
            aria-label="Full name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
          />
          <input
            aria-label="Branch"
            required
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
          />
          <input
            aria-label="College"
            required
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
          />
          <input
            aria-label="Year"
            placeholder="Year (optional)"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
          />
          <input
            aria-label="LinkedIn URL"
            placeholder="https://www.linkedin.com/in/your-name"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              Save changes
            </button>
          </div>
        </form>
      )}

      <div aria-live="polite" className="mt-2 space-y-1">
        {error && <p className="text-sm text-danger">{error}</p>}
        {message && <p className="text-sm text-success">{message}</p>}
      </div>
    </li>
  );
}

export function MyCardsList({ initialCards }: { initialCards: MyCardItem[] }) {
  if (initialCards.length === 0) {
    return (
      <div className="rounded-[var(--radius-panel)] border border-border bg-surface p-8 text-center">
        <p className="text-base text-muted">
          You haven&apos;t claimed any cards yet.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary"
        >
          Enter a code
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {initialCards.map((item) => (
        <MyCardRow key={item.id} initial={item} />
      ))}
    </ul>
  );
}
