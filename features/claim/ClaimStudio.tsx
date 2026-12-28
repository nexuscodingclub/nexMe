"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
import {
  buildCardAltText,
  buildShareCaption,
  extractLinkedinHandle,
} from "@/lib/validation/claims";
import type { TemplateLayout } from "@/lib/validation/template-layout";

export interface ClaimStudioProps {
  card: {
    id: string;
    type: "ATTENDING" | "COMPLETION";
    layout: TemplateLayout;
  };
  session: {
    id: string;
    title: string;
    speaker: string;
    venue: string;
    organizationName: string;
    dateLabel: string;
  };
  defaults: {
    fullName: string;
    branch: string;
    college: string;
    year: string;
    linkedinUrl: string;
  };
  existingClaim: {
    id: string;
    fullName: string;
    branch: string;
    college: string;
    year: string | null;
    linkedinUrl: string | null;
    verifyId: string;
    revoked: boolean;
  } | null;
}

function detectInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /LinkedInApp|FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(
    navigator.userAgent,
  );
}

const subscribeNoop = () => () => {};

function getCanShareFilesSnapshot(): boolean {
  try {
    if (typeof navigator !== "undefined" && navigator.canShare) {
      const dummy = new File([new Uint8Array(1)], "card.png", {
        type: "image/png",
      });
      return navigator.canShare({ files: [dummy] });
    }
  } catch {
    return false;
  }
  return false;
}

export function ClaimStudio({
  card,
  session,
  defaults,
  existingClaim,
}: ClaimStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fullName, setFullName] = useState(defaults.fullName);
  const [branch, setBranch] = useState(defaults.branch);
  const [college, setCollege] = useState(defaults.college);
  const [year, setYear] = useState(defaults.year);
  const [linkedinUrl, setLinkedinUrl] = useState(defaults.linkedinUrl);

  const [photoSrc, setPhotoSrc] = useState<string | null>("/api/me/avatar");
  const [localObjectUrl, setLocalObjectUrl] = useState<string | null>(null);
  const [claimed, setClaimed] = useState(existingClaim);
  const [claiming, setClaiming] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saveDataUrl, setSaveDataUrl] = useState<string | null>(null);
  const isInApp = useSyncExternalStore(
    subscribeNoop,
    detectInAppBrowser,
    () => false,
  );
  const canShareFiles = useSyncExternalStore(
    subscribeNoop,
    getCanShareFilesSnapshot,
    () => false,
  );

  useEffect(() => {
    return () => {
      if (localObjectUrl) {
        URL.revokeObjectURL(localObjectUrl);
      }
    };
  }, [localObjectUrl]);

  const previewData = useMemo(
    () => ({
      fullName: claimed ? claimed.fullName : fullName || "Your Name",
      branch: claimed ? claimed.branch : branch,
      college: claimed ? claimed.college : college,
      year: (claimed ? claimed.year : year) ?? "",
      sessionTitle: session.title,
      speaker: session.speaker,
      venue: session.venue,
      date: session.dateLabel,
      organization: session.organizationName,
      linkedinHandle: extractLinkedinHandle(
        claimed ? claimed.linkedinUrl : linkedinUrl,
      ),
      verifyId: claimed ? claimed.verifyId : "PREVIEW",
    }),
    [claimed, fullName, branch, college, year, linkedinUrl, session],
  );

  useEffect(() => {
    let cancelled = false;
    async function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = card.layout.width;
      canvas.height = card.layout.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      await loadCardFonts([
        "Plus Jakarta Sans",
        "Syne",
        "Playfair Display",
        "Anton",
        "Noto Sans Devanagari",
        "Noto Sans Telugu",
      ]);

      const [backgroundImage, photoImage, qrCanvas] = await Promise.all([
        card.layout.background.kind === "image"
          ? loadDecodedImage(
              resolveTemplateBackgroundUrl(card.layout.background.path),
            )
          : Promise.resolve(null),
        photoSrc ? loadDecodedImage(photoSrc) : Promise.resolve(null),
        card.type === "COMPLETION"
          ? createQrCanvas(
              `${window.location.origin}/verify/${previewData.verifyId}`,
              320,
            )
          : Promise.resolve(null),
      ]);

      if (cancelled) return;
      renderCard(ctx, card.layout, previewData, {
        backgroundImage,
        photoImage,
        qrCanvas,
      });
    }
    void draw();
    return () => {
      cancelled = true;
    };
  }, [card.layout, card.type, previewData, photoSrc]);

  function handleLocalPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (localObjectUrl) {
      URL.revokeObjectURL(localObjectUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setLocalObjectUrl(nextUrl);
    setPhotoSrc(nextUrl);
  }

  async function handleClaim(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setStatusMessage(null);
    setClaiming(true);

    try {
      const response = await fetch("/api/claims", {
        method: "POST",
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
        claim?: ClaimStudioProps["existingClaim"];
        error?: { message?: string };
      };
      if (!response.ok || !payload.claim) {
        setError(payload.error?.message ?? "Couldn't claim your card.");
        return;
      }
      setClaimed(payload.claim);
      setStatusMessage("Card claimed. You can download and share it now.");
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setClaiming(false);
    }
  }

  async function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas || !claimed) return;
    setExporting(true);
    setStatusMessage(null);
    try {
      const blob = await canvasToPngBlob(canvas);
      const filename = makeSafePngFilename(
        session.title,
        card.type,
        claimed.fullName,
      );
      triggerBlobDownload(blob, filename);
      if (isInApp) {
        setSaveDataUrl(canvas.toDataURL("image/png"));
      }
      setStatusMessage("PNG downloaded.");
    } catch {
      setError("Couldn't export PNG. Try again.");
    } finally {
      setExporting(false);
    }
  }

  async function handleShare() {
    const canvas = canvasRef.current;
    if (!canvas || !claimed || !navigator.share) return;
    try {
      const blob = await canvasToPngBlob(canvas);
      const filename = makeSafePngFilename(
        session.title,
        card.type,
        claimed.fullName,
      );
      const file = new File([blob], filename, { type: "image/png" });
      await navigator.share({
        files: [file],
        text: buildShareCaption({
          cardType: card.type,
          sessionTitle: session.title,
          organizationName: session.organizationName,
          speaker: session.speaker,
        }),
      });
    } catch {
      // User cancelled share dialog.
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatusMessage(`${label} copied.`);
    } catch {
      setError(`Couldn't copy ${label.toLowerCase()}.`);
    }
  }

  const caption = buildShareCaption({
    cardType: card.type,
    sessionTitle: session.title,
    organizationName: session.organizationName,
    speaker: session.speaker,
  });

  const altText = buildCardAltText({
    cardType: card.type,
    fullName: claimed ? claimed.fullName : fullName || "Attendee",
    sessionTitle: session.title,
    organizationName: session.organizationName,
    dateLabel: session.dateLabel,
  });

  if (claimed?.revoked) {
    return (
      <div className="rounded-[var(--radius-panel)] border border-danger bg-surface p-8 text-center">
        <h1 className="text-[25px] font-semibold text-ink">Card revoked</h1>
        <p className="mt-2 text-sm text-muted">
          This card has been revoked by the organiser. Contact them if you think
          this is a mistake.
        </p>
        <Link
          href="/my-cards"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary"
        >
          View my cards
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
      {/* Preview first on phones, right column on desktop */}
      <section className="order-1 lg:order-2">
        <div className="rounded-[var(--radius-panel)] border border-border bg-surface p-4 shadow-sm">
          <canvas
            ref={canvasRef}
            aria-label={altText}
            className="h-auto w-full rounded-[var(--radius-control)] border border-border"
          />
          {saveDataUrl && (
            <div className="mt-4 rounded-[var(--radius-control)] bg-bg p-3 text-center">
              <p className="mb-2 text-xs text-muted">
                Long-press the image below to save it in this browser.
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={saveDataUrl}
                alt={altText}
                className="mx-auto h-auto max-w-full rounded-[var(--radius-control)]"
              />
            </div>
          )}
        </div>
      </section>

      <section className="order-2 space-y-6 lg:order-1">
        <div>
          <span className="inline-block rounded-[var(--radius-control)] bg-highlight px-3 py-1 text-sm font-semibold text-[#161a2b]">
            {card.type === "COMPLETION"
              ? "Completion certificate"
              : "Attending card"}
          </span>
          <h1 className="mt-3 text-[25px] font-semibold leading-tight text-ink">
            {session.title}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {session.organizationName} · {session.dateLabel}
          </p>
        </div>

        {isInApp && (
          <div className="rounded-[var(--radius-control)] border border-highlight bg-surface p-3 text-sm text-ink">
            If downloads don&apos;t start inside this app, open this page in
            your regular browser (Safari or Chrome) or long-press the saved
            image after claiming.
          </div>
        )}

        <form
          onSubmit={handleClaim}
          className="space-y-4 rounded-[var(--radius-panel)] border border-border bg-surface p-6"
        >
          <div>
            <label
              htmlFor="claim-name"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Full name
            </label>
            <input
              id="claim-name"
              required
              disabled={claimed !== null}
              value={claimed ? claimed.fullName : fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink disabled:opacity-60"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="claim-branch"
                className="mb-1 block text-sm font-medium text-ink"
              >
                Branch
              </label>
              <input
                id="claim-branch"
                required
                disabled={claimed !== null}
                value={claimed ? claimed.branch : branch}
                onChange={(e) => setBranch(e.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="claim-year"
                className="mb-1 block text-sm font-medium text-ink"
              >
                Year (optional)
              </label>
              <input
                id="claim-year"
                disabled={claimed !== null}
                placeholder="e.g. 2nd"
                value={claimed ? (claimed.year ?? "") : year}
                onChange={(e) => setYear(e.target.value)}
                className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="claim-college"
              className="mb-1 block text-sm font-medium text-ink"
            >
              College
            </label>
            <input
              id="claim-college"
              required
              disabled={claimed !== null}
              value={claimed ? claimed.college : college}
              onChange={(e) => setCollege(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="claim-linkedin"
              className="mb-1 block text-sm font-medium text-ink"
            >
              LinkedIn profile URL (optional)
            </label>
            <input
              id="claim-linkedin"
              type="url"
              disabled={claimed !== null}
              placeholder="https://www.linkedin.com/in/your-name"
              value={claimed ? (claimed.linkedinUrl ?? "") : linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="claim-photo"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Use another photo (stays in your browser)
            </label>
            <input
              id="claim-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLocalPhoto}
              className="block w-full text-sm text-muted file:mr-3 file:min-h-[44px] file:rounded-[var(--radius-control)] file:border file:border-control-border file:bg-surface file:px-4 file:text-sm file:font-medium file:text-ink"
            />
            <button
              type="button"
              onClick={() => setPhotoSrc(null)}
              className="mt-2 text-xs font-medium text-primary underline"
            >
              Remove photo (show initials)
            </button>
          </div>

          <div aria-live="polite" className="space-y-1">
            {error && <p className="text-sm text-danger">{error}</p>}
            {statusMessage && (
              <p className="text-sm text-success">{statusMessage}</p>
            )}
          </div>

          {!claimed ? (
            <button
              type="submit"
              disabled={claiming}
              className="flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 py-3 text-base font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              {claiming ? "Claiming card..." : "Claim card"}
            </button>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={exporting}
                className="flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] bg-primary px-5 py-3 text-base font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {exporting ? "Preparing PNG..." : "Download PNG"}
              </button>

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => copyText(caption, "Caption")}
                  className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90"
                >
                  Copy caption
                </button>
                <button
                  type="button"
                  onClick={() => copyText(altText, "Alt text")}
                  className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90"
                >
                  Copy alt text
                </button>
              </div>

              {canShareFiles && (
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:opacity-90"
                >
                  Share card
                </button>
              )}

              <Link
                href="/my-cards"
                className="block pt-1 text-center text-sm font-medium text-primary underline"
              >
                Go to My cards
              </Link>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
