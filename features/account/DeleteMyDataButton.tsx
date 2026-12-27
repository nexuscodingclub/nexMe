"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteMyDataButton() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        const payload = (await response.json()) as {
          error?: { message?: string };
        };
        setError(payload.error?.message ?? "Couldn't delete your data.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-3">
      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="min-h-[44px] rounded-[var(--radius-control)] border border-danger bg-surface px-5 py-2 text-sm font-medium text-danger hover:opacity-90"
        >
          Delete my data
        </button>
      ) : (
        <div className="rounded-[var(--radius-control)] border border-danger bg-bg p-4">
          <p className="text-sm font-medium text-ink">
            This permanently deletes your profile and all claimed cards. Any
            completion certificates you claimed will immediately stop verifying.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="min-h-[44px] rounded-[var(--radius-control)] bg-danger px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Yes, delete my data"}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirming(false)}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
