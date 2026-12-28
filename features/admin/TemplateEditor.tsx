"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createQrCanvas,
  loadCardFonts,
  loadDecodedImage,
} from "@/lib/render/assets";
import { resolveTemplateBackgroundUrl } from "@/lib/render/background-url";
import { renderCard, type CardRenderData } from "@/lib/render/render-card";
import type {
  Field,
  FontId,
  TemplateLayout,
  TextSource,
} from "@/lib/validation/template-layout";

interface TemplateEditorProps {
  templateId: string;
  templateName: string;
  templateType: "ATTENDING" | "COMPLETION";
  currentVersion: number;
  initialLayout: TemplateLayout;
}

const SAMPLE_SHORT: CardRenderData = {
  fullName: "Asha Rao",
  branch: "CSE",
  college: "SCET Hyderabad",
  year: "2nd",
  sessionTitle: "Build With AI",
  speaker: "Rohan Verma",
  venue: "Auditorium A",
  date: "27 Dec 2026",
  organization: "NEXUS Coding Club",
  linkedinHandle: "linkedin.com/in/asha-rao",
  verifyId: "AB23CD45EF67",
};

const SAMPLE_LONG: CardRenderData = {
  fullName: "AlexandrinaMaximilianusConstantinopolit",
  branch: "Computer Science & AI",
  college:
    "Sarojini College of Engineering and Technology for Innovation Campus",
  year: "4th",
  sessionTitle:
    "Architecting Resilient Distributed Web Systems From Scratch in One Afternoon",
  speaker: "Dr. Meenakshi Sundaram",
  venue: "Main Seminar Hall 2",
  date: "27 Dec 2026",
  organization: "NEXUS Coding Club, SCET",
  linkedinHandle: "linkedin.com/in/alexandrina-constantinopolit",
  verifyId: "WX89YZ23AB45",
};

const TEXT_SOURCES: TextSource[] = [
  "fullName",
  "sessionTitle",
  "branch",
  "college",
  "year",
  "speaker",
  "venue",
  "date",
  "organization",
  "linkedinHandle",
  "verifyId",
  "static",
];

export function TemplateEditor({
  templateId,
  templateName,
  templateType,
  currentVersion,
  initialLayout,
}: TemplateEditorProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [layout, setLayout] = useState<TemplateLayout>(initialLayout);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialLayout.fields[0]?.id ?? null,
  );
  const [useLongSample, setUseLongSample] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const selectedField =
    layout.fields.find((field) => field.id === selectedId) ?? null;

  useEffect(() => {
    let cancelled = false;
    async function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = layout.width;
      canvas.height = layout.height;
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

      const sample = useLongSample ? SAMPLE_LONG : SAMPLE_SHORT;
      const [backgroundImage, qrCanvas] = await Promise.all([
        layout.background.kind === "image"
          ? loadDecodedImage(
              resolveTemplateBackgroundUrl(layout.background.path),
            )
          : Promise.resolve(null),
        templateType === "COMPLETION"
          ? createQrCanvas(`http://localhost:3000/verify/${sample.verifyId}`, 320)
          : Promise.resolve(null),
      ]);

      if (cancelled) return;
      renderCard(ctx, layout, sample, { backgroundImage, qrCanvas });
    }
    void draw();
    return () => {
      cancelled = true;
    };
  }, [layout, useLongSample, templateType]);

  function updateField(id: string, patch: Partial<Field>) {
    setLayout((prev) => ({
      ...prev,
      fields: prev.fields.map((field) =>
        field.id === id ? ({ ...field, ...patch } as Field) : field,
      ),
    }));
  }

  function addField(kind: "text" | "photo" | "qr") {
    const id = `${kind}-${Date.now().toString(36)}`;
    let next: Field;
    if (kind === "text") {
      next = {
        id,
        kind: "text",
        source: "fullName",
        x: 80,
        y: 80,
        w: 480,
        h: 80,
        font: "jakarta",
        size: 36,
        minSize: 18,
        weight: 600,
        color: "#161A2B",
        align: "left",
        maxLines: 2,
      };
    } else if (kind === "photo") {
      next = {
        id,
        kind: "photo",
        shape: "circle",
        x: 100,
        y: 100,
        w: 240,
        h: 240,
        ringColor: "#FFC24B",
        ringWidth: 6,
      };
    } else {
      next = {
        id,
        kind: "qr",
        x: 100,
        y: 100,
        w: 200,
        h: 200,
      };
    }
    setLayout((prev) => ({ ...prev, fields: [...prev.fields, next] }));
    setSelectedId(id);
  }

  function deleteSelected() {
    if (!selectedId) return;
    setLayout((prev) => ({
      ...prev,
      fields: prev.fields.filter((f) => f.id !== selectedId),
    }));
    setSelectedId(null);
  }

  function handlePointerAction(
    event: React.PointerEvent,
    field: Field,
    mode: "move" | "resize",
  ) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedId(field.id);

    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const scaleX = layout.width / Math.max(1, rect.width);
    const scaleY = layout.height / Math.max(1, rect.height);
    const startX = event.clientX;
    const startY = event.clientY;
    const init = { x: field.x, y: field.y, w: field.w, h: field.h };

    function onMove(moveEvent: PointerEvent) {
      const dx = Math.round((moveEvent.clientX - startX) * scaleX);
      const dy = Math.round((moveEvent.clientY - startY) * scaleY);
      if (mode === "move") {
        updateField(field.id, { x: init.x + dx, y: init.y + dy });
      } else {
        updateField(field.id, {
          w: Math.max(24, init.w + dx),
          h: Math.max(24, init.h + dy),
        });
      }
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function handleBoxKeyDown(event: React.KeyboardEvent, field: Field) {
    const step = event.shiftKey ? 10 : 2;
    let dx = 0;
    let dy = 0;
    if (event.key === "ArrowLeft") dx = -step;
    else if (event.key === "ArrowRight") dx = step;
    else if (event.key === "ArrowUp") dy = -step;
    else if (event.key === "ArrowDown") dy = step;
    else return;

    event.preventDefault();
    if (event.altKey) {
      updateField(field.id, {
        w: Math.max(24, field.w + dx),
        h: Math.max(24, field.h + dy),
      });
    } else {
      updateField(field.id, { x: field.x + dx, y: field.y + dy });
    }
  }

  async function handleBackgroundUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setMessage(null);

    try {
      const signRes = await fetch("/api/admin/templates/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const signPayload = (await signRes.json()) as {
        path?: string;
        signedUrl?: string;
        error?: { message?: string };
      };
      if (!signRes.ok || !signPayload.signedUrl || !signPayload.path) {
        setError(signPayload.error?.message ?? "Couldn't prepare upload.");
        return;
      }

      const uploadRes = await fetch(signPayload.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) {
        setError("Background upload failed.");
        return;
      }

      setLayout((prev) => ({
        ...prev,
        background: { kind: "image", path: signPayload.path! },
      }));
      setMessage("Background uploaded. Save to create a new version.");
    } catch {
      setError("Couldn't upload background.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveVersion() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/templates/${templateId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ layout }),
      });
      const payload = (await res.json()) as {
        version?: { version: number };
        error?: { message?: string };
      };
      if (!res.ok || !payload.version) {
        setError(payload.error?.message ?? "Couldn't save template version.");
        return;
      }
      setMessage(`Saved version ${payload.version.version}.`);
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/templates"
            className="text-sm font-medium text-primary underline"
          >
            ← All templates
          </Link>
          <h1 className="mt-2 text-[25px] font-semibold text-ink">
            {templateName} (v{currentVersion})
          </h1>
          <p className="text-xs text-muted">
            {templateType} · {layout.width}×{layout.height} · Arrow keys move
            selected field (Shift = 10px, Alt+Arrow = resize)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setUseLongSample((v) => !v)}
            className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-ink"
          >
            {useLongSample ? "Short sample" : "Long sample"}
          </button>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleSaveVersion}
            className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save new version"}
          </button>
        </div>
      </div>

      <div aria-live="polite" className="space-y-1">
        {error && <p className="text-sm text-danger">{error}</p>}
        {message && <p className="text-sm text-success">{message}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div
          ref={stageRef}
          className="relative overflow-hidden rounded-[var(--radius-panel)] border border-border bg-surface shadow-sm"
        >
          <canvas ref={canvasRef} className="block h-auto w-full" />

          {layout.fields.map((field) => {
            const isSelected = field.id === selectedId;
            return (
              <div
                key={field.id}
                role="button"
                tabIndex={0}
                aria-label={`${field.kind} field ${field.id}`}
                onPointerDown={(e) => handlePointerAction(e, field, "move")}
                onKeyDown={(e) => handleBoxKeyDown(e, field)}
                onFocus={() => setSelectedId(field.id)}
                style={{
                  left: `${(field.x / layout.width) * 100}%`,
                  top: `${(field.y / layout.height) * 100}%`,
                  width: `${(field.w / layout.width) * 100}%`,
                  height: `${(field.h / layout.height) * 100}%`,
                }}
                className={`absolute cursor-move border ${
                  isSelected
                    ? "border-2 border-highlight bg-highlight/10"
                    : "border-dashed border-primary/50"
                }`}
              >
                {isSelected && (
                  <span
                    onPointerDown={(e) =>
                      handlePointerAction(e, field, "resize")
                    }
                    className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm bg-highlight"
                  />
                )}
              </div>
            );
          })}
        </div>

        <aside className="space-y-4 rounded-[var(--radius-panel)] border border-border bg-surface p-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addField("text")}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border px-3 py-1.5 text-sm font-medium text-ink"
            >
              + Text
            </button>
            <button
              type="button"
              onClick={() => addField("photo")}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border px-3 py-1.5 text-sm font-medium text-ink"
            >
              + Photo
            </button>
            <button
              type="button"
              onClick={() => addField("qr")}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border px-3 py-1.5 text-sm font-medium text-ink"
            >
              + QR
            </button>
          </div>

          <div className="border-t border-border pt-4">
            <label
              htmlFor="replace-bg"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Replace background (PNG/JPEG/WebP, max 1 MB)
            </label>
            <input
              id="replace-bg"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              onChange={handleBackgroundUpload}
              className="block w-full text-sm text-muted"
            />
          </div>

          {selectedField ? (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">
                  Selected: {selectedField.kind}
                </h2>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="text-sm font-medium text-danger underline"
                >
                  Delete
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(["x", "y", "w", "h"] as const).map((prop) => (
                  <div key={prop}>
                    <label
                      htmlFor={`pos-${prop}`}
                      className="block text-xs font-medium uppercase text-muted"
                    >
                      {prop}
                    </label>
                    <input
                      id={`pos-${prop}`}
                      type="number"
                      value={selectedField[prop]}
                      onChange={(e) =>
                        updateField(selectedField.id, {
                          [prop]: Number(e.target.value) || 0,
                        })
                      }
                      className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                    />
                  </div>
                ))}
              </div>

              {selectedField.kind === "text" && (
                <>
                  <div>
                    <label
                      htmlFor="field-source"
                      className="block text-xs font-medium text-muted"
                    >
                      Data source
                    </label>
                    <select
                      id="field-source"
                      value={selectedField.source}
                      onChange={(e) =>
                        updateField(selectedField.id, {
                          source: e.target.value as TextSource,
                        })
                      }
                      className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                    >
                      {TEXT_SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedField.source === "static" && (
                    <div>
                      <label
                        htmlFor="field-static"
                        className="block text-xs font-medium text-muted"
                      >
                        Static text
                      </label>
                      <input
                        id="field-static"
                        value={selectedField.value ?? ""}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            value: e.target.value,
                          })
                        }
                        className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="field-font"
                        className="block text-xs font-medium text-muted"
                      >
                        Font
                      </label>
                      <select
                        id="field-font"
                        value={selectedField.font}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            font: e.target.value as FontId,
                          })
                        }
                        className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                      >
                        <option value="jakarta">Plus Jakarta Sans</option>
                        <option value="syne">Syne</option>
                        <option value="playfair">Playfair Display</option>
                        <option value="anton">Anton</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="field-align"
                        className="block text-xs font-medium text-muted"
                      >
                        Align
                      </label>
                      <select
                        id="field-align"
                        value={selectedField.align}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            align: e.target.value as "left" | "center" | "right",
                          })
                        }
                        className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="field-size"
                        className="block text-xs font-medium text-muted"
                      >
                        Size (px)
                      </label>
                      <input
                        id="field-size"
                        type="number"
                        min={8}
                        max={400}
                        value={selectedField.size}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            size: Math.max(8, Number(e.target.value) || 24),
                          })
                        }
                        className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="field-color"
                        className="block text-xs font-medium text-muted"
                      >
                        Colour
                      </label>
                      <input
                        id="field-color"
                        type="color"
                        value={selectedField.color}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            color: e.target.value,
                          })
                        }
                        className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface p-1"
                      />
                    </div>
                  </div>
                </>
              )}

              {selectedField.kind === "photo" && (
                <div>
                  <label
                    htmlFor="photo-shape"
                    className="block text-xs font-medium text-muted"
                  >
                    Shape
                  </label>
                  <select
                    id="photo-shape"
                    value={selectedField.shape}
                    onChange={(e) =>
                      updateField(selectedField.id, {
                        shape: e.target.value as "circle" | "rounded",
                      })
                    }
                    className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-2 py-1 text-sm text-ink"
                  >
                    <option value="circle">Circle</option>
                    <option value="rounded">Rounded</option>
                  </select>
                </div>
              )}
            </div>
          ) : (
            <p className="border-t border-border pt-4 text-sm text-muted">
              Click a field on the card or add one above.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
