"use client";

import { useEffect, useRef, useState } from "react";
import { createQrCanvas, loadCardFonts } from "@/lib/render/assets";
import { BUILT_IN_TEMPLATES, type BuiltInTemplateDef } from "@/lib/render/built-in-templates";
import {
  canvasToPngBlob,
  makeSafePngFilename,
  triggerBlobDownload,
} from "@/lib/render/export";
import { renderCard, type CardRenderData } from "@/lib/render/render-card";

const PRESETS: Record<string, { label: string; data: CardRenderData }> = {
  short: {
    label: "Short",
    data: {
      fullName: "Asha Rao",
      branch: "CSE",
      college: "SCET Hyderabad",
      year: "2nd Year",
      sessionTitle: "Build With AI",
      speaker: "Rohan Verma",
      venue: "Auditorium A",
      date: "27 Dec 2026",
      organization: "NEXUS Coding Club",
      linkedinHandle: "linkedin.com/in/asha-rao",
      verifyId: "AB23CD45EF67",
    },
  },
  long: {
    label: "Long / Stress",
    data: {
      fullName: "AlexandrinaMaximilianusConstantinopolit",
      branch: "Computer Science & Artificial Intelligence",
      college:
        "Sarojini College of Engineering and Technology for Innovation and Research Campus",
      year: "4th Year",
      sessionTitle:
        "Architecting Resilient Distributed Web Systems From Scratch in One Afternoon",
      speaker: "Dr. Meenakshi Sundaram",
      venue: "Main Seminar Hall 2",
      date: "27 Dec 2026",
      organization: "NEXUS Coding Club, SCET",
      linkedinHandle: "linkedin.com/in/alexandrina-constantinopolit",
      verifyId: "WX89YZ23AB45",
    },
  },
  missing: {
    label: "Missing optional",
    data: {
      fullName: "Kiran",
      sessionTitle: "Intro to Git",
      date: "27 Dec 2026",
      organization: "NEXUS Coding Club",
      verifyId: "MN45PQ67RS89",
    },
  },
  indic: {
    label: "Devanagari & Telugu",
    data: {
      fullName: "प्रिया शर्मा / ప్రియ శర్మ",
      branch: "ECE",
      college: "SCET Hyderabad",
      year: "3rd Year",
      sessionTitle: "Open Source Workshop",
      speaker: "Ananya Iyer",
      venue: "Lab 3",
      date: "27 Dec 2026",
      organization: "NEXUS Coding Club",
      verifyId: "TU23VW45XY67",
    },
  },
};

function TemplateCanvasCard({
  template,
  data,
}: {
  template: BuiltInTemplateDef;
  data: CardRenderData;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = template.layout.width;
      canvas.height = template.layout.height;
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
      const qrCanvas = data.verifyId
        ? await createQrCanvas(
            `http://localhost:3000/verify/${data.verifyId}`,
            320,
          )
        : null;

      if (cancelled) return;
      renderCard(ctx, template.layout, data, { qrCanvas });
    }
    void draw();
    return () => {
      cancelled = true;
    };
  }, [template, data]);

  async function handleExport() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas);
      triggerBlobDownload(
        blob,
        makeSafePngFilename(data.sessionTitle, template.type, data.fullName),
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <article className="rounded-[var(--radius-panel)] border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink">{template.name}</h2>
          <p className="text-xs text-muted">
            {template.type} · {template.layout.width}×{template.layout.height}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
        >
          {exporting ? "Exporting..." : "Download PNG"}
        </button>
      </div>

      <canvas
        ref={canvasRef}
        className="h-auto w-full rounded-[var(--radius-control)] border border-border"
      />
    </article>
  );
}

export function TemplatePreviewLab() {
  const [presetKey, setPresetKey] = useState<string>("short");
  const activePreset = PRESETS[presetKey] ?? PRESETS.short!;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {Object.entries(PRESETS).map(([key, preset]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPresetKey(key)}
            className={`min-h-[44px] rounded-[var(--radius-control)] border px-4 py-2 text-sm font-medium ${
              presetKey === key
                ? "border-primary bg-primary text-on-primary"
                : "border-control-border bg-surface text-ink"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {BUILT_IN_TEMPLATES.map((template) => (
          <TemplateCanvasCard
            key={template.name}
            template={template}
            data={activePreset.data}
          />
        ))}
      </div>
    </div>
  );
}
