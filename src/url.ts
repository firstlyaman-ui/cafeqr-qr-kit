import { MAX_TABLE_DIGITS, normalizeSlug, padTable } from "./pad.js";

export type GuestUrlInput = {
  /** Origin of the CafeQR customer app, e.g. https://cafeqred.vercel.app */
  customerOrigin: string;
  /** Cafe slug, e.g. velvet-bean */
  slug: string;
  /** Table number or padded id, e.g. 4 or "04" (1–4 digits) */
  table: string | number;
};

export type GuestPathParts = {
  slug: string;
  table: string;
};

const LOCAL_HTTP_HOSTS = new Set(["localhost", "127.0.0.1"]);

/**
 * Validate and normalize a customer origin.
 *
 * - Must be an absolute URL using `https:` (`http:` is allowed only for
 *   `localhost` / `127.0.0.1`).
 * - Must not embed `username`/`password` credentials.
 * - Returns `url.origin`, so any path, query, or fragment is dropped.
 */
export function normalizeCustomerOrigin(customerOrigin: string): string {
  const raw = String(customerOrigin ?? "").trim();
  if (!raw) throw new Error("customerOrigin is required");

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`invalid customerOrigin: ${customerOrigin}`);
  }

  if (url.username || url.password) {
    throw new Error("customerOrigin must not include credentials (username/password)");
  }

  const isLocalHttp = url.protocol === "http:" && LOCAL_HTTP_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !isLocalHttp) {
    throw new Error(
      `customerOrigin must use https: (http: is allowed only for localhost or 127.0.0.1): ${customerOrigin}`,
    );
  }

  // Opaque origins (e.g. some non-special schemes) serialize as "null".
  if (!url.origin || url.origin === "null" || !url.hostname) {
    throw new Error(`invalid customerOrigin: ${customerOrigin}`);
  }
  return url.origin;
}

/**
 * Build a CafeQR guest table URL:
 * `{origin}/c/{slug}/t/{table}` with table zero-padded to 2 digits.
 *
 * Throws if the origin is not https (or http on localhost/127.0.0.1), embeds
 * credentials, or the table number is invalid.
 */
export function buildGuestUrl(input: GuestUrlInput): string {
  const origin = normalizeCustomerOrigin(input.customerOrigin);
  const slug = normalizeSlug(input.slug);
  const table = padTable(input.table);
  return `${origin}/c/${slug}/t/${table}`;
}

/**
 * Build only the pathname `/c/{slug}/t/{table}`.
 */
export function buildGuestPath(slug: string, table: string | number): string {
  return `/c/${normalizeSlug(slug)}/t/${padTable(table)}`;
}

const GUEST_PATH_RE = new RegExp(
  `^/c/([a-z0-9-]+)/t/(\\d{1,${MAX_TABLE_DIGITS}})/?$`,
  "i",
);

/**
 * Parse a CafeQR guest pathname into `{ slug, table }` (table padded).
 * Returns null if the path is not a guest table route.
 */
export function parseGuestPath(pathname: string): GuestPathParts | null {
  const raw = String(pathname || "").trim();
  // Allow full URLs by extracting pathname
  let path = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      path = new URL(raw).pathname;
    } catch {
      return null;
    }
  }
  const m = path.match(GUEST_PATH_RE);
  if (!m) return null;
  return { slug: m[1].toLowerCase(), table: padTable(m[2]) };
}
