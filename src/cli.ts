#!/usr/bin/env node
import { buildGuestUrl, parseGuestPath } from "./url.js";

function usage(): never {
  console.error(`Usage:
  cafeqr-qr-kit --slug <slug> --table <n> [--origin <url>]
  cafeqr-qr-kit --parse <pathname-or-url>

Options may also be written as --name=value.

Examples:
  cafeqr-qr-kit --slug velvet-bean --table 4 --origin https://cafeqred.vercel.app
  cafeqr-qr-kit --parse /c/velvet-bean/t/04
`);
  process.exit(1);
}

function fail(message: string): never {
  console.error(message);
  usage();
}

const VALUE_FLAGS = new Set(["--slug", "--table", "--origin", "--parse"]);

/**
 * Strict flag parser: rejects unknown flags, positional arguments, duplicate
 * flags, and flags whose value is missing or looks like another flag.
 */
function parseArgs(args: string[]): Map<string, string> {
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    let name = arg;
    let inlineValue: string | undefined;

    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        name = arg.slice(0, eq);
        inlineValue = arg.slice(eq + 1);
      }
    }

    if (!VALUE_FLAGS.has(name)) fail(`unknown argument: ${arg}`);
    if (values.has(name)) fail(`duplicate option: ${name}`);

    let value: string;
    if (inlineValue !== undefined) {
      value = inlineValue;
    } else {
      const next = args[i + 1];
      if (next === undefined || next.startsWith("-")) {
        fail(`missing value for ${name}`);
      }
      value = next;
      i++;
    }
    if (value.trim() === "") fail(`missing value for ${name}`);
    values.set(name, value);
  }
  return values;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) usage();

  const opts = parseArgs(args);

  if (opts.has("--parse")) {
    const others = [...opts.keys()].filter((k) => k !== "--parse");
    if (others.length > 0) {
      fail(`--parse cannot be combined with ${others.join(", ")}`);
    }
    const parts = parseGuestPath(opts.get("--parse")!);
    if (!parts) {
      console.error("not a CafeQR guest path");
      process.exit(2);
    }
    console.log(JSON.stringify(parts));
    return;
  }

  const slug = opts.get("--slug");
  const table = opts.get("--table");
  const origin = opts.get("--origin") ?? "https://cafeqred.vercel.app";

  if (!slug || table === undefined) usage();

  const url = buildGuestUrl({
    customerOrigin: origin,
    slug,
    table,
  });
  console.log(url);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
