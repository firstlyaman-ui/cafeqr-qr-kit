# cafeqr-qr-kit

Tiny TypeScript companion toolkit for **[CafeQR](https://github.com/firstlyaman-ui/Cafes)** guest table URLs and printable QR helpers.

CafeQR itself is the Expo app + API. This package only builds and parses the guest paths CafeQR already uses (`/c/{slug}/t/{table}`), plus an optional SVG QR helper via the `qrcode` peer dependency.

Live demo: [https://cafeqred.vercel.app](https://cafeqred.vercel.app)

## Install

```bash
npm install @firstlyaman-ui/cafeqr-qr-kit
```

Optional QR SVG support:

```bash
npm install qrcode
```

## API

### `buildGuestUrl({ customerOrigin, slug, table })`

`customerOrigin` must be an `https:` URL (`http:` is accepted only for `localhost` or `127.0.0.1`) and must not contain credentials. It is normalized to its origin, so any path, query, or fragment is dropped. `table` must be an integer or a string of 1–4 digits; invalid values throw.

```ts
import { buildGuestUrl } from "@firstlyaman-ui/cafeqr-qr-kit";

buildGuestUrl({
  customerOrigin: "https://cafeqred.vercel.app",
  slug: "velvet-bean",
  table: 4,
});
// → "https://cafeqred.vercel.app/c/velvet-bean/t/04"
```

### `parseGuestPath(pathname)`

```ts
import { parseGuestPath } from "@firstlyaman-ui/cafeqr-qr-kit";

parseGuestPath("/c/velvet-bean/t/04");
// → { slug: "velvet-bean", table: "04" }

parseGuestPath("/owner");
// → null
```

Also accepts a full URL; the pathname is extracted first.

### Helpers

- `buildGuestPath(slug, table)` → `/c/{slug}/t/{table}`
- `padTable(table)` → two-digit table id (throws on empty, non-numeric, negative, fractional, or >4-digit input)
- `normalizeSlug(slug)` → lowercase slug

### Optional: `guestUrlToSvg(text, options?)`

Requires peer dependency `qrcode`. Returns an SVG string for printable table stickers.

```ts
import { buildGuestUrl, guestUrlToSvg } from "@firstlyaman-ui/cafeqr-qr-kit";

const url = buildGuestUrl({
  customerOrigin: "https://cafeqred.vercel.app",
  slug: "velvet-bean",
  table: 4,
});
const svg = await guestUrlToSvg(url);
```

Without `qrcode` installed, call `guestUrlToSvg` and you get a clear install error. You can also point any other QR library at the URL string from `buildGuestUrl`.

## CLI

After build (or via `npx` once published):

```bash
npx @firstlyaman-ui/cafeqr-qr-kit --slug velvet-bean --table 4 --origin https://cafeqred.vercel.app
# https://cafeqred.vercel.app/c/velvet-bean/t/04

npx @firstlyaman-ui/cafeqr-qr-kit --parse /c/velvet-bean/t/04
# {"slug":"velvet-bean","table":"04"}
```

Locally from this repo:

```bash
npm run build
node dist/cli.js --slug velvet-bean --table 4
```

## Develop

```bash
npm install
npm test
```

## Related

- App: [firstlyaman-ui/Cafes](https://github.com/firstlyaman-ui/Cafes)
- Demo: [cafeqred.vercel.app](https://cafeqred.vercel.app)

## License

MIT © 2026 Shubham Kedia / firstlyaman-ui
