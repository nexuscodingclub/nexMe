import { describe, expect, it } from "vitest";
import { BUILT_IN_TEMPLATES } from "@/lib/render/built-in-templates";
import { makeSafePngFilename } from "@/lib/render/export";
import { fitTextToBox, getInitials } from "@/lib/render/text-fit";
import { validateTemplateLayoutForType } from "@/lib/validation/template-layout";

// Deterministic monospace-like measure: each character is 0.6 * fontSize wide.
const approxMeasure = (text: string, fontSize: number) =>
  Array.from(text).length * fontSize * 0.6;

describe("TemplateLayout validation", () => {
  it("validates every built-in template against its card type", () => {
    for (const tpl of BUILT_IN_TEMPLATES) {
      const parsed = validateTemplateLayoutForType(tpl.layout, tpl.type);
      expect(parsed.width).toBe(tpl.layout.width);
      expect(parsed.height).toBe(tpl.layout.height);
    }
  });

  it("rejects completion templates missing required fields or qr", () => {
    const incomplete = {
      schema: 1,
      width: 2000,
      height: 1414,
      background: {
        kind: "gradient",
        from: "#FFFFFF",
        to: "#D8DBE6",
        angle: 90,
      },
      fields: [
        {
          id: "name",
          kind: "text",
          source: "fullName",
          x: 100,
          y: 100,
          w: 800,
          h: 120,
          font: "playfair",
          size: 72,
          minSize: 32,
          weight: 700,
          color: "#161A2B",
          align: "center",
          maxLines: 2,
        },
      ],
    };

    expect(() =>
      validateTemplateLayoutForType(incomplete, "COMPLETION"),
    ).toThrow(/missing required text fields/i);
  });
});

describe("fitTextToBox", () => {
  it("keeps a 60-character name inside its box", () => {
    const name60 = "A".repeat(29) + " " + "B".repeat(30);
    const maxWidth = 300;
    const fitted = fitTextToBox({
      text: name60,
      maxWidth,
      size: 48,
      minSize: 18,
      maxLines: 2,
      measure: approxMeasure,
    });
    expect(fitted.lines.length).toBeLessThanOrEqual(2);
    for (const line of fitted.lines) {
      expect(approxMeasure(line, fitted.fontSize)).toBeLessThanOrEqual(
        maxWidth + 0.01,
      );
    }
  });

  it("breaks and truncates a single 40-character word without overflowing", () => {
    const longWord = "X".repeat(40);
    const maxWidth = 180;
    const fitted = fitTextToBox({
      text: longWord,
      maxWidth,
      size: 36,
      minSize: 18,
      maxLines: 2,
      measure: approxMeasure,
    });
    expect(fitted.lines.length).toBeLessThanOrEqual(2);
    for (const line of fitted.lines) {
      expect(approxMeasure(line, fitted.fontSize)).toBeLessThanOrEqual(
        maxWidth + 0.01,
      );
    }
  });

  it("keeps an 80-character college name inside 2 lines", () => {
    const college80 =
      "Sarojini College of Engineering and Technology for Innovation and Research Campus";
    const maxWidth = 420;
    const fitted = fitTextToBox({
      text: college80,
      maxWidth,
      size: 30,
      minSize: 16,
      maxLines: 2,
      measure: approxMeasure,
    });
    expect(fitted.lines.length).toBeLessThanOrEqual(2);
    for (const line of fitted.lines) {
      expect(approxMeasure(line, fitted.fontSize)).toBeLessThanOrEqual(
        maxWidth + 0.01,
      );
    }
  });
});

describe("initials and safe export filename", () => {
  it("computes initials for one, two, and missing names", () => {
    expect(getInitials("Asha Rao")).toBe("AR");
    expect(getInitials("Kiran")).toBe("K");
    expect(getInitials("   ")).toBe("?");
  });

  it("creates a safe PNG filename", () => {
    expect(
      makeSafePngFilename("Intro: AI / ML!", "COMPLETION", "Asha Rao"),
    ).toBe("intro-ai-ml-certificate-asha-rao.png");
  });
});
