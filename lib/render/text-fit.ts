export type MeasureTextFn = (text: string, fontSize: number) => number;

export interface FittedTextResult {
  fontSize: number;
  lines: string[];
}

function breakLongWord(
  word: string,
  maxWidth: number,
  fontSize: number,
  measure: MeasureTextFn,
): string[] {
  const chunks: string[] = [];
  let current = "";

  for (const ch of Array.from(word)) {
    const candidate = current + ch;
    if (current.length > 0 && measure(candidate, fontSize) > maxWidth) {
      chunks.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: MeasureTextFn,
): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return [];
  }

  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    if (measure(word, fontSize) <= maxWidth) {
      current = word;
    } else {
      const broken = breakLongWord(word, maxWidth, fontSize, measure);
      if (broken.length > 1) {
        lines.push(...broken.slice(0, -1));
      }
      current = broken[broken.length - 1] ?? "";
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function truncateWithEllipsis(
  line: string,
  maxWidth: number,
  fontSize: number,
  measure: MeasureTextFn,
): string {
  const ellipsis = "…";
  if (measure(line, fontSize) <= maxWidth) {
    return line;
  }

  const chars = Array.from(line);
  while (chars.length > 0) {
    chars.pop();
    const candidate = `${chars.join("").trimEnd()}${ellipsis}`;
    if (measure(candidate, fontSize) <= maxWidth) {
      return candidate;
    }
  }
  return ellipsis;
}

/**
 * Pure text fitting algorithm from docs/design-system.md:
 * 1. Wrap up to `maxLines` at the requested `size`.
 * 2. Shrink down to `minSize` (step 1px) until it fits in `maxLines`.
 * 3. If still overflowing at `minSize`, truncate the final line with `…`.
 */
export function fitTextToBox(input: {
  text: string;
  maxWidth: number;
  size: number;
  minSize: number;
  maxLines: 1 | 2 | 3;
  measure: MeasureTextFn;
}): FittedTextResult {
  const startSize = Math.max(input.size, input.minSize);
  const floorSize = Math.min(input.size, input.minSize);

  for (let fontSize = startSize; fontSize >= floorSize; fontSize -= 1) {
    const wrapped = wrapText(input.text, input.maxWidth, fontSize, input.measure);
    if (wrapped.length <= input.maxLines) {
      const fitsHeight = wrapped.every(
        (line) => input.measure(line, fontSize) <= input.maxWidth + 0.01,
      );
      if (fitsHeight) {
        return { fontSize, lines: wrapped };
      }
    }
  }

  const minWrapped = wrapText(
    input.text,
    input.maxWidth,
    floorSize,
    input.measure,
  );
  const clipped = minWrapped.slice(0, input.maxLines);
  if (minWrapped.length > input.maxLines && clipped.length > 0) {
    const rest = minWrapped.slice(input.maxLines - 1).join(" ");
    clipped[input.maxLines - 1] = truncateWithEllipsis(
      rest,
      input.maxWidth,
      floorSize,
      input.measure,
    );
  } else if (clipped.length > 0) {
    const lastIndex = clipped.length - 1;
    clipped[lastIndex] = truncateWithEllipsis(
      clipped[lastIndex]!,
      input.maxWidth,
      floorSize,
      input.measure,
    );
  }

  return { fontSize: floorSize, lines: clipped };
}

/** Computes up to two uppercase initials for the missing-photo fallback. */
export function getInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return "?";
  }
  const first = Array.from(parts[0]!)[0] ?? "";
  const second =
    parts.length > 1 ? (Array.from(parts[parts.length - 1]!)[0] ?? "") : "";
  return `${first}${second}`.toUpperCase();
}
