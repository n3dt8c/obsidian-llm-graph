# Developer notes

Start with [`AGENTS.md`](../AGENTS.md) for the project's rules and
[`README.md`](../README.md) for the user-facing overview.

## Project structure

- `src/` — TypeScript plugin source; edit here, not in generated output.
- `assets/{agents,skills,person}/` — canonical SVG branding assets.
- `scripts/` — build/install and README image-generation helpers.
- `_template/demo-vault/` — generic test vault; use it for manual checks
  and screenshots, never a real vault.
- `docs/en/README.en.md` — canonical full README.
- `docs/de/README.de.md` — German translation; keep it in sync with English.

## Build and test

```bash
npm ci
npm run build
npm run build:copy
```

`build:copy` installs into `_template/demo-vault/` and preserves its
existing `data.json`. For another vault, run
`./scripts/copy_to_vault.sh <vault-path>` explicitly.

`main.js` is generated and gitignored. The release assets are
`main.js`, `manifest.json`, and `styles.css`.
