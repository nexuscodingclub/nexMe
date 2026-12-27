const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Neutralises spreadsheet formula injection (docs/security-privacy.md) and
 * formats a value according to RFC 4180.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  const safe = FORMULA_PREFIX.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export interface ClaimCsvRow {
  cardType: string;
  fullName: string;
  branch: string;
  college: string;
  year: string | null;
  linkedinUrl: string | null;
  verifyId: string;
  status: string;
  claimedAt: string;
}

export function buildClaimsCsv(rows: ClaimCsvRow[]): string {
  const header = [
    "Card Type",
    "Full Name",
    "Branch",
    "College",
    "Year",
    "LinkedIn URL",
    "Verify ID",
    "Status",
    "Claimed At",
  ].join(",");

  const lines = rows.map((row) =>
    [
      escapeCsvCell(row.cardType),
      escapeCsvCell(row.fullName),
      escapeCsvCell(row.branch),
      escapeCsvCell(row.college),
      escapeCsvCell(row.year ?? ""),
      escapeCsvCell(row.linkedinUrl ?? ""),
      escapeCsvCell(row.verifyId),
      escapeCsvCell(row.status),
      escapeCsvCell(row.claimedAt),
    ].join(","),
  );

  return [header, ...lines].join("\r\n");
}
