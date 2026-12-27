"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface AdminClaimRow {
  id: string;
  cardType: "ATTENDING" | "COMPLETION";
  fullName: string;
  branch: string;
  college: string;
  year: string | null;
  linkedinUrl: string | null;
  verifyId: string;
  revoked: boolean;
  createdAtLabel: string;
}

interface ClaimsTableProps {
  sessionId: string;
  initialClaims: AdminClaimRow[];
  total: number;
  page: number;
  totalPages: number;
  initialQuery: string;
}

export function ClaimsTable({
  sessionId,
  initialClaims,
  total,
  page,
  totalPages,
  initialQuery,
}: ClaimsTableProps) {
  const router = useRouter();
  const [claims, setClaims] = useState(initialClaims);
  const [query, setQuery] = useState(initialQuery);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    const qs = new URLSearchParams();
    if (query.trim()) {
      qs.set("q", query.trim());
    }
    router.push(`/admin/sessions/${sessionId}/claims?${qs.toString()}`);
  }

  async function toggleRevoke(row: AdminClaimRow) {
    setBusyId(row.id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/claims/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revoked: !row.revoked }),
      });
      const payload = (await response.json()) as {
        claim?: { id: string; revoked: boolean };
        error?: { message?: string };
      };
      if (!response.ok || !payload.claim) {
        setError(payload.error?.message ?? "Couldn't update claim status.");
        return;
      }
      setClaims((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? { ...item, revoked: payload.claim!.revoked }
            : item,
        ),
      );
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-[var(--radius-panel)] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <label htmlFor="claims-search" className="sr-only">
            Search claims
          </label>
          <input
            id="claims-search"
            type="search"
            placeholder="Search name, branch, college, or verify ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-[44px] flex-1 rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
          >
            Search
          </button>
        </form>

        <a
          href={`/api/admin/sessions/${sessionId}/claims.csv`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90"
        >
          Download CSV
        </a>
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="rounded-[var(--radius-panel)] border border-border bg-surface p-4">
        <p className="mb-3 text-sm text-muted">
          {total} claim{total === 1 ? "" : "s"}
        </p>

        {claims.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            No claims match your search yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {claims.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">{row.fullName}</p>
                    <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2 py-0.5 text-xs font-medium text-muted">
                      {row.cardType}
                    </span>
                    {row.revoked && (
                      <span className="text-xs font-semibold text-danger">
                        Revoked
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {row.branch}
                    {row.year ? ` (${row.year})` : ""} · {row.college}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Verify ID:{" "}
                    <Link
                      href={`/verify/${row.verifyId}`}
                      className="font-mono text-primary underline"
                    >
                      {row.verifyId}
                    </Link>{" "}
                    · {row.createdAtLabel}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => toggleRevoke(row)}
                  className={`min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium ${
                    row.revoked ? "text-success" : "text-danger"
                  } hover:opacity-90 disabled:opacity-60`}
                >
                  {busyId === row.id
                    ? "Saving..."
                    : row.revoked
                      ? "Restore"
                      : "Revoke"}
                </button>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-sm">
            <span className="text-muted">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={`/admin/sessions/${sessionId}/claims?page=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border px-3 py-1.5 text-ink"
                >
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={`/admin/sessions/${sessionId}/claims?page=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control-border px-3 py-1.5 text-ink"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
