/**
 * Timezone helpers using standard Intl.DateTimeFormat (no extra date library).
 * Times are entered/displayed in the organisation's timezone and stored in UTC.
 */
function getDateParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year ?? 0,
    month: map.month ?? 1,
    day: map.day ?? 1,
    hour: map.hour ?? 0,
    minute: map.minute ?? 0,
    second: map.second ?? 0,
  };
}

function getTimezoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getDateParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - date.getTime();
}

/**
 * Converts a `datetime-local` string (`YYYY-MM-DDTHH:mm`) interpreted in `timeZone`
 * into a UTC `Date` instance.
 */
export function zonedDateTimeLocalToUtc(
  value: string,
  timeZone: string,
): Date {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) {
    const fallback = new Date(value);
    if (Number.isNaN(fallback.getTime())) {
      throw new Error("Invalid date/time value.");
    }
    return fallback;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const initialOffset = getTimezoneOffsetMs(new Date(naiveUtcMs), timeZone);
  const adjustedUtcMs = naiveUtcMs - initialOffset;
  const finalOffset = getTimezoneOffsetMs(new Date(adjustedUtcMs), timeZone);
  return new Date(naiveUtcMs - finalOffset);
}

/**
 * Formats a UTC `Date` as a `datetime-local` string (`YYYY-MM-DDTHH:mm`)
 * in the given `timeZone`.
 */
export function utcToZonedDateTimeLocal(date: Date, timeZone: string): string {
  const p = getDateParts(date, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Formats a UTC `Date` into a human-readable string in the given `timeZone`. */
export function formatInTimezone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
