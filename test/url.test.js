import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  buildGuestUrl,
  buildGuestPath,
  parseGuestPath,
  padTable,
} from "../dist/index.js";

const cliPath = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
function runCli(...args) {
  return spawnSync(process.execPath, [cliPath, ...args], { encoding: "utf8" });
}

describe("padTable", () => {
  it("pads numeric tables", () => {
    assert.equal(padTable(4), "04");
    assert.equal(padTable("7"), "07");
    assert.equal(padTable("12"), "12");
  });

  it("accepts padded and 1–4 digit tables", () => {
    assert.equal(padTable("04"), "04");
    assert.equal(padTable(" 9 "), "09");
    assert.equal(padTable(0), "00");
    assert.equal(padTable("123"), "123");
    assert.equal(padTable("1234"), "1234");
    assert.equal(padTable(9999), "9999");
  });

  it("rejects empty, non-numeric, and out-of-range tables", () => {
    for (const bad of ["", "   ", "abc", "table-4", "1e2", "+4", "-4", "4.5", "12345", "٤", "0x10"]) {
      assert.throws(() => padTable(bad), /invalid table number/, `expected ${JSON.stringify(bad)} to throw`);
    }
    for (const bad of [-1, 1.5, 10000, NaN, Infinity]) {
      assert.throws(() => padTable(bad), /invalid table number/, `expected ${String(bad)} to throw`);
    }
    assert.throws(() => padTable(null), /invalid table number/);
    assert.throws(() => padTable(undefined), /invalid table number/);
  });

  it("no longer silently defaults invalid input to 01", () => {
    assert.throws(() => padTable("abc"), /invalid table number/);
  });
});

describe("buildGuestUrl", () => {
  it("builds CafeQR guest URLs", () => {
    assert.equal(
      buildGuestUrl({
        customerOrigin: "https://cafeqred.vercel.app",
        slug: "velvet-bean",
        table: 4,
      }),
      "https://cafeqred.vercel.app/c/velvet-bean/t/04",
    );
  });

  it("strips trailing slash on origin", () => {
    assert.equal(
      buildGuestUrl({
        customerOrigin: "https://example.com/",
        slug: "spice-lane",
        table: "3",
      }),
      "https://example.com/c/spice-lane/t/03",
    );
  });

  it("rejects empty origin", () => {
    assert.throws(() =>
      buildGuestUrl({ customerOrigin: "", slug: "x", table: 1 }),
    );
  });

  it("normalizes to the URL origin, dropping path, query, and fragment", () => {
    assert.equal(
      buildGuestUrl({
        customerOrigin: "https://example.com/some/path?x=1#frag",
        slug: "spice-lane",
        table: 3,
      }),
      "https://example.com/c/spice-lane/t/03",
    );
    assert.equal(
      buildGuestUrl({ customerOrigin: "https://example.com:8443/app", slug: "a", table: 1 }),
      "https://example.com:8443/c/a/t/01",
    );
  });

  it("allows http only for localhost and 127.0.0.1", () => {
    assert.equal(
      buildGuestUrl({ customerOrigin: "http://localhost:3000", slug: "a", table: 1 }),
      "http://localhost:3000/c/a/t/01",
    );
    assert.equal(
      buildGuestUrl({ customerOrigin: "http://127.0.0.1:8080/", slug: "a", table: 1 }),
      "http://127.0.0.1:8080/c/a/t/01",
    );
    assert.throws(
      () => buildGuestUrl({ customerOrigin: "http://example.com", slug: "a", table: 1 }),
      /must use https/,
    );
    assert.throws(
      () => buildGuestUrl({ customerOrigin: "http://localhost.evil.com", slug: "a", table: 1 }),
      /must use https/,
    );
  });

  it("rejects non-http(s) schemes", () => {
    for (const origin of ["javascript:alert(1)", "ftp://example.com", "file:///etc/passwd", "data:text/html,hi"]) {
      assert.throws(
        () => buildGuestUrl({ customerOrigin: origin, slug: "a", table: 1 }),
        /customerOrigin/,
        `expected ${origin} to be rejected`,
      );
    }
  });

  it("rejects embedded credentials", () => {
    assert.throws(
      () => buildGuestUrl({ customerOrigin: "https://user:pass@example.com", slug: "a", table: 1 }),
      /credentials/,
    );
    assert.throws(
      () => buildGuestUrl({ customerOrigin: "https://user@example.com", slug: "a", table: 1 }),
      /credentials/,
    );
  });

  it("rejects malformed origins", () => {
    assert.throws(() => buildGuestUrl({ customerOrigin: "not a url", slug: "a", table: 1 }), /invalid customerOrigin/);
    assert.throws(() => buildGuestUrl({ customerOrigin: "example.com", slug: "a", table: 1 }), /customerOrigin/);
  });

  it("rejects invalid table numbers instead of defaulting to 01", () => {
    for (const table of ["", "abc", "table-4", -1, 1.5, "12345"]) {
      assert.throws(
        () => buildGuestUrl({ customerOrigin: "https://example.com", slug: "a", table }),
        /invalid table number/,
      );
    }
  });
});

describe("buildGuestPath", () => {
  it("returns pathname only", () => {
    assert.equal(buildGuestPath("velvet-bean", 4), "/c/velvet-bean/t/04");
  });

  it("accepts up to 4 digits and rejects invalid tables", () => {
    assert.equal(buildGuestPath("velvet-bean", "1234"), "/c/velvet-bean/t/1234");
    assert.throws(() => buildGuestPath("velvet-bean", "12345"), /invalid table number/);
    assert.throws(() => buildGuestPath("velvet-bean", ""), /invalid table number/);
  });
});

describe("parseGuestPath", () => {
  it("parses guest paths", () => {
    assert.deepEqual(parseGuestPath("/c/velvet-bean/t/04"), {
      slug: "velvet-bean",
      table: "04",
    });
  });

  it("parses full URLs", () => {
    assert.deepEqual(
      parseGuestPath("https://cafeqred.vercel.app/c/spice-lane/t/3"),
      { slug: "spice-lane", table: "03" },
    );
  });

  it("returns null for non-guest paths", () => {
    assert.equal(parseGuestPath("/owner"), null);
    assert.equal(parseGuestPath("/t/04"), null);
  });

  it("enforces the same 1–4 digit limit as the builder", () => {
    assert.deepEqual(parseGuestPath("/c/velvet-bean/t/1234"), {
      slug: "velvet-bean",
      table: "1234",
    });
    assert.equal(parseGuestPath("/c/velvet-bean/t/12345"), null);
    assert.equal(parseGuestPath("/c/velvet-bean/t/"), null);
    assert.equal(parseGuestPath("/c/velvet-bean/t/ab"), null);
  });
});

describe("CLI", () => {
  it("builds a URL", () => {
    const r = runCli("--slug", "velvet-bean", "--table", "4");
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), "https://cafeqred.vercel.app/c/velvet-bean/t/04");
  });

  it("supports --flag=value syntax", () => {
    const r = runCli("--slug=velvet-bean", "--table=12", "--origin=http://localhost:3000");
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), "http://localhost:3000/c/velvet-bean/t/12");
  });

  it("parses a guest path", () => {
    const r = runCli("--parse", "/c/velvet-bean/t/04");
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), '{"slug":"velvet-bean","table":"04"}');
  });

  it("does not swallow the next flag as a value", () => {
    const r = runCli("--slug", "--table", "4");
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /missing value for --slug/);
  });

  it("rejects missing values, unknown flags, duplicates, and stray positionals", () => {
    assert.match(runCli("--slug", "a", "--table").stderr, /missing value for --table/);
    assert.match(runCli("--slug", "a", "--table", "1", "--bogus").stderr, /unknown argument: --bogus/);
    assert.match(runCli("--slug", "a", "--slug", "b", "--table", "1").stderr, /duplicate option: --slug/);
    assert.match(runCli("velvet-bean", "--table", "1").stderr, /unknown argument: velvet-bean/);
    assert.match(runCli("--parse", "/c/a/t/01", "--slug", "a").stderr, /--parse cannot be combined/);
  });

  it("fails clearly on invalid tables and origins", () => {
    const badTable = runCli("--slug", "a", "--table", "abc");
    assert.equal(badTable.status, 1);
    assert.match(badTable.stderr, /invalid table number/);
    const badOrigin = runCli("--slug", "a", "--table", "1", "--origin", "http://example.com");
    assert.equal(badOrigin.status, 1);
    assert.match(badOrigin.stderr, /must use https/);
  });
});
