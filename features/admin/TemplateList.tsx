"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface TemplateListItem {
  id: string;
  name: string;
  type: "ATTENDING" | "COMPLETION";
  isBuiltIn: boolean;
  archived: boolean;
  latestVersion: number;
  width: number;
  height: number;
}

const SIZE_PRESETS = [
  { label: "Portrait post (1080×1350)", width: 1080, height: 1350 },
  { label: "Square (1080×1080)", width: 1080, height: 1080 },
  { label: "Story (1080×1920)", width: 1080, height: 1920 },
  { label: "Certificate (2000×1414)", width: 2000, height: 1414 },
];

export function TemplateList({
  initialTemplates,
}: {
  initialTemplates: TemplateListItem[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<"ATTENDING" | "COMPLETION">("ATTENDING");
  const [presetIdx, setPresetIdx] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!rightsConfirmed) {
      setError("Confirm you have the right to use uploaded artwork and logos.");
      return;
    }

    setBusy(true);
    try {
      let backgroundPath: string | undefined;

      if (file) {
        const signRes = await fetch("/api/admin/templates/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contentType: file.type,
            size: file.size,
          }),
        });
        const signPayload = (await signRes.json()) as {
          path?: string;
          signedUrl?: string;
          error?: { message?: string };
        };
        if (!signRes.ok || !signPayload.signedUrl || !signPayload.path) {
          setError(
            signPayload.error?.message ?? "Couldn't prepare background upload.",
          );
          return;
        }

        const uploadRes = await fetch(signPayload.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!uploadRes.ok) {
          setError("Background upload failed. Try a smaller PNG, JPEG, or WebP.");
          return;
        }
        backgroundPath = signPayload.path;
      }

      const preset = SIZE_PRESETS[presetIdx] ?? SIZE_PRESETS[0]!;
      const createRes = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          width: preset.width,
          height: preset.height,
          backgroundPath,
          rightsConfirmed: true,
        }),
      });
      const created = (await createRes.json()) as {
        template?: { id: string };
        error?: { message?: string };
      };
      if (!createRes.ok || !created.template) {
        setError(created.error?.message ?? "Couldn't create template.");
        return;
      }

      router.push(`/admin/templates/${created.template.id}`);
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicate(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/templates/${id}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const payload = (await res.json()) as {
        template?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !payload.template) {
        setError(payload.error?.message ?? "Couldn't duplicate template.");
        return;
      }
      router.push(`/admin/templates/${payload.template.id}`);
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleArchive(item: TemplateListItem) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/templates/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: !item.archived }),
      });
      if (!res.ok) {
        const payload = (await res.json()) as { error?: { message?: string } };
        setError(payload.error?.message ?? "Couldn't update template.");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">
          Create custom template
        </h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tpl-name"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Template name
            </label>
            <input
              id="tpl-name"
              required
              placeholder="e.g. Tech Talk Poster"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="tpl-type"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Card type
            </label>
            <select
              id="tpl-type"
              value={type}
              onChange={(e) => {
                const nextType = e.target.value as "ATTENDING" | "COMPLETION";
                setType(nextType);
                if (nextType === "COMPLETION") setPresetIdx(3);
              }}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            >
              <option value="ATTENDING">Attending card</option>
              <option value="COMPLETION">Completion certificate</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="tpl-size"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Size preset
            </label>
            <select
              id="tpl-size"
              value={presetIdx}
              onChange={(e) => setPresetIdx(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            >
              {SIZE_PRESETS.map((preset, idx) => (
                <option key={preset.label} value={idx}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tpl-bg"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Background image (optional, PNG/JPEG/WebP, max 1 MB)
            </label>
            <input
              id="tpl-bg"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted file:mr-3 file:min-h-[44px] file:rounded-[var(--radius-control)] file:border file:border-control-border file:bg-surface file:px-4 file:text-sm file:font-medium file:text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-start gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => setRightsConfirmed(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>
                I confirm our organisation has the right to use any uploaded
                artwork and logos.
              </span>
            </label>
          </div>

          <div className="sm:col-span-2">
            {error && (
              <p role="alert" className="mb-3 text-sm text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              {busy ? "Creating..." : "Create template"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">Templates</h2>
        <ul className="mt-4 divide-y divide-border">
          {initialTemplates.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold text-ink">
                  {item.name}{" "}
                  {item.archived && (
                    <span className="ml-2 text-xs font-medium text-muted">
                      Archived
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  {item.type} · v{item.latestVersion} · {item.width}×
                  {item.height} · {item.isBuiltIn ? "Built-in" : "Custom"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {!item.isBuiltIn && (
                  <Link
                    href={`/admin/templates/${item.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-medium text-on-primary"
                  >
                    Edit layout
                  </Link>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDuplicate(item.id)}
                  className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
                >
                  Duplicate
                </button>
                {!item.isBuiltIn && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleArchive(item)}
                    className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-muted"
                  >
                    {item.archived ? "Restore" : "Archive"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
