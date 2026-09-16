# Contributing

Thanks for helping keep this kit small and honest.

## Scope

This repo is a **companion** to [CafeQR](https://github.com/firstlyaman-ui/cafeqr): guest URL build/parse, a tiny CLI, and an optional QR SVG helper. Prefer fixes and small APIs over new product features that belong in the main app.

## Setup

```bash
npm install
npm test
```

## Guidelines

1. Keep the public API tiny and typed.
2. Match CafeQR path rules: `/c/{slug}/t/{table}` with two-digit tables.
3. Do not add heavy runtime dependencies to the core URL helpers. QR encoding stays optional via the `qrcode` peer.
4. Add a `node:test` case for any URL build/parse change.
5. Use clear commit messages; open a PR against `main`.

## License

By contributing, you agree your changes are MIT-licensed under the same copyright as the project.
