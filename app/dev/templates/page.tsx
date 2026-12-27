import { notFound } from "next/navigation";
import { TemplatePreviewLab } from "@/features/render/TemplatePreviewLab";

export default function DevTemplatesPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="text-[31px] font-semibold text-ink">
        Built-in template preview (dev only)
      </h1>
      <p className="mt-2 text-sm text-muted">
        Test short, long, missing-field, and Devanagari/Telugu inputs, and
        export exact-size PNGs.
      </p>

      <div className="mt-6">
        <TemplatePreviewLab />
      </div>
    </main>
  );
}
