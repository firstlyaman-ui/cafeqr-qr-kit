/** Maximum number of digits accepted in a table number (shared by builder and parser). */
export const MAX_TABLE_DIGITS = 4;

const TABLE_DIGITS_RE = /^\d{1,4}$/;

/**
 * Normalize a table id to CafeQR's two-digit form (e.g. "4" → "04").
 *
 * Accepts a non-negative integer, or a string of 1–4 ASCII digits (optionally
 * surrounded by whitespace). Anything else — empty, non-numeric, negative,
 * fractional, or more than 4 digits — throws a clear Error instead of
 * silently defaulting to "01".
 */
export function padTable(table: string | number): string {
  let digits: string;
  if (typeof table === "number") {
    if (!Number.isInteger(table) || table < 0 || table > 10 ** MAX_TABLE_DIGITS - 1) {
      throw new Error(
        `invalid table number: ${String(table)} (expected an integer from 0 to ${10 ** MAX_TABLE_DIGITS - 1})`,
      );
    }
    digits = String(table);
  } else if (typeof table === "string") {
    digits = table.trim();
    if (!TABLE_DIGITS_RE.test(digits)) {
      throw new Error(
        `invalid table number: ${JSON.stringify(table)} (expected 1–${MAX_TABLE_DIGITS} digits)`,
      );
    }
  } else {
    throw new Error(
      `invalid table number: ${String(table)} (expected a number or a string of 1–${MAX_TABLE_DIGITS} digits)`,
    );
  }
  return digits.padStart(2, "0");
}

/** Validate cafe slug: lowercase letters, digits, hyphens. */
export function normalizeSlug(slug: string): string {
  const s = String(slug || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!s) throw new Error("slug is required");
  return s;
}
