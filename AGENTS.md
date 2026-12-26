# AGENTS.md — Obsidian LLM Graph

Instructions for anyone (human or AI agent) working on this project.
This file is the single source of truth for ownership, rules, and
workflow. If anything here conflicts with `README.md`, this file wins
for *how we work*; the README wins for *what the plugin does*.

## Product

**Obsidian LLM Graph** (`obsidian-llm-graph`) is a fork of
[AlexW00/obsidian-3d-graph](https://github.com/AlexW00/obsidian-3d-graph),
turned into its own product since v1.1.0 on the upstream v1.0.5 baseline.

- Name logic: **Obsidian** (platform) + **LLM** (our layer) + **Graph**
  (core). Not “3D” — flat 2D is the default view; 3D is the upstream toggle.
- Our layer on top of upstream: flat 2D canvas renderer (default on
  open), per-note emoji badges, agent branding (brand logos via
  `agent:` frontmatter + folder rules), per-note colors, and the
  **Node editor** settings section (badges / node colors / agent assets,
  all applying live).
- Repo: https://github.com/N3DT8C/obsidian-llm-graph
  (`self` = this repo — the only remote. The upstream remote was removed
  deliberately so tooling (e.g. VS Code sync) can never push toward
  upstream `AlexW00/obsidian-3d-graph` again; re-add it read-only only
  if upstream updates are ever needed, and never track branches to it.)

## Ownership & responsibility

- **Owner: N3DT8C** — product decisions (name, scope, releases,
  publishing) are theirs. The agent proposes; the owner decides.
- **Agent (you):** responsible for implementation quality end-to-end —
  code, build, install, verification in the demo vault, docs
  (README/CHANGELOG), and keeping this file accurate. If you change
  behavior, structure, or rules, update this file in the same commit.
- The whole project *and* product are covered by these rules — there
  is no “just a fork, don't care” mode. Treat user-facing polish
  (README, screenshots, releases) as part of the product.

## Hard rules (never break)

1. **No commit / push / tag / release without the owner's explicit
   instruction in that moment.** Preparing changes locally is fine;
   publishing is the owner's call.
2. **Never screenshot a real vault.** New screenshots come only from
   `_template/demo-vault/` (generic example notes). Sole historical
   exception: the already-tracked `docs/res/showcase.gif` is a public
   upstream showcase from Alex's vault; it may appear only as a clearly
   labeled historical comparison, never as a source for new captures.
3. **`main.js` is generated — never edit it.** Edit `src/`, then
   `npm run build`. It is gitignored; release assets are built
   artifacts.
4. **`styles.css` stays hand-written in the repo root** (Obsidian loads
   it from the plugin root; it is not bundled from `src/`).
5. **Assets are canonical only in `assets/{agents,skills,person}/`.**
   Never copy them into a vault's `raw/`. Runtime resolution order:
   sibling `../obsidian-llm-graph/assets/` → legacy sibling names →
   repo-root `../../assets/` (template vault) → `<vault>/raw/assets/`.
   Dark-background readability matters: brand marks must be light
   (Copilot/OpenAI `#F0F6FC`, Anthropic warm cream, Claude `#D97757`).
6. **Licenses stay intact (dual licensing):** fork code is
   **AGPL-3.0-only (`LICENSE`) OR commercial license** — model and inquiry
   path in `LICENSING.md`, contributions only under the CLA terms in
   `CONTRIBUTING.md` (owner may license contributions commercially too).
   Upstream MIT notice in `docs/licenses/LICENSE-MIT-upstream.txt`;
   copyright/NOTICE in `NOTICE` (keep `LICENSE` as the pure AGPL text so
   GitHub detects AGPL-3.0). Commercial licenses are granted only by
   written agreement — never imply one is included or priced.
   Never delete or move the upstream notice without updating `LICENSE`.
7. **No secrets, absolute user paths, or private data** in tracked
   files (README, CHANGELOG, code comments, screenshots). The demo
   vault contains generic example notes only. `TODO.md` is local and
   gitignored on purpose.
8. **Plugin settings live in the vault's `data.json`** (gitignored,
   never committed). The install script preserves it — never wipe a
   plugin folder without preserving `data.json` first. Only the bundled
   `_template/demo-vault/` receives `_template/demo-settings.json` on
   first install. Keep its four groups aligned with the examples:
   `wiki/mensch/privat/` red, `wiki/mensch/public/` green, `wiki/ai/`
   cyan blue, then `tag:custom-agent` violet (last match wins). Projects
   and ideas have no dedicated color. The demo maps `agent: scout` to
   `agents/custom-robo-shades.svg` in the Node editor.
9. **Badge/color priority is a feature, not a detail:** manual badge >
   `agent:` asset > folder rules > generic. Per-note color overrides
   (`nodeColors`) win over color groups. Keep this order when touching
   `resolveBadge` / `getNodeColor`.
10. **Folder-rule paths are hardcoded to the real vault layout**
    (`wiki/mensch/public|privat/`,
    `wiki/ai/concepts/artificial-intelligence/agent-skills/` in
    `ForceGraph.resolveBadge`). Changing them affects the owner's real
    vault — treat as a product decision, not a refactor.

## Repo map

```text
src/                 TypeScript sources (only hand-edited code)
  main.ts              plugin entry: views, commands, graph cache, settings
  graph/               Node/Link/Graph data structures
  settings/            GraphSettings (filters/groups/display + nodeIcons,
                       agentAssets, nodeColors) and categories
  views/graph/         Graph3dView, ForceGraph (3D + 2D/3D toggle, badge &
                       color resolution), Graph2d (flat 2D canvas renderer)
  views/settings/      in-graph settings panel (Filters/Groups/Display/
                       Node editor)
  util/                State (observable settings), EventBus, theme
assets/                canonical SVG branding assets (agents/, skills/, person/)
scripts/               copy_to_vault.sh (install, preserves data.json),
                       version-bump.mjs, generate-gallery.py (4 README
                       gallery panels), generate-banner.py (hero banner)
docs/en/               canonical English README (full)
docs/de/               German README (mirror translation)
docs/licenses/         upstream MIT notice; docs/res/ screenshots
_template/demo-vault/  generic demo vault for screenshots & testing
.github/workflows/     release.yml — v* tag push + manual dispatch
manifest.json          id "obsidian-llm-graph", name "Obsidian LLM Graph"
main.js                GENERATED bundle (gitignored, never hand-edit)
styles.css             hand-written plugin CSS (plugin root, not bundled)
```

DEV vs PROD: edit in DEV (`src/`, `assets/`, `scripts/`, `_template/`);
Obsidian loads PROD from the plugin folder (`main.js`, `manifest.json`,
`styles.css`, plus the vault's own `data.json`).

## Build & test workflow

```bash
npm run build                                   # type-check + bundle -> ./main.js
./scripts/copy_to_vault.sh <vault>              # install files, preserve data.json
# or: npm run build:copy                        # build + install to the demo vault
node --test scripts/test-demo.mjs               # verify preset, preservation and links
```

- After changing plugin code: full Obsidian **restart** beats Cmd+R
  (window reload can keep stale plugin code and stale settings state).
  Verify in `_template/demo-vault/` (open as vault; trust creator and
  enable the plugin on first open — see `_template/README.md`).
- Settings changes must apply **live** (no tab reopen): color/display
  via draw/refresh, badges/filters/colors via graph-data rebuild in
  `ForceGraph.onSettingsStateChanged`. If you add a settings field,
  wire its live path and test it in the demo vault before committing.
- Screenshots for README: from the template vault only, graph pane
  crop, no tab bar, no cursor, no sidebar file lists.

## Multi-language docs

- Root `README.md` is the switcher/entry page (like llm-logbook);
  the full READMEs live in `docs/<lang>/README.<lang>.md` with
  `docs/en/README.en.md` (English) as source of truth. **Any change
  to the English README updates every translation in the same
  commit** — translations must not drift.
- New language = add `docs/<code>/README.<code>.md` (ISO code,
  e.g. `zh-CN`), translate prose only (never code fences, badge URLs,
  commands, paths), and add the switcher link to *every* README
  (root + all `docs/<lang>/` files).
- `.gitattributes` marks translations + `_template/**` as documentation
  (`linguist-documentation`) so they don't skew language stats.
- Plugin UI strings live in `src/i18n/locales/{en,de}.json` (see
  `src/i18n/index.ts`) — keep both files in sync when adding keys.
- If long-form docs ever outgrow the README, revisit a docs site with
  built-in i18n (Docusaurus/VitePress) instead of more sidecar files.

- Hero banner (`docs/res/banner-v7.png`) is generated — never hand-edit:
  run `python3 scripts/generate-banner.py` after refreshing the 2D gallery
  panel. It composes the official Obsidian icon (`docs/res/obsidian-icon.png`,
  unmodified, referential use only, kept separate by a divider), feature
  lines, and the framed graph crop sourced from the 2D gallery panel.
  No title text, no product tile in the image.

## Gallery & banner refresh (agent workflow)

The four-panel current gallery (root/EN/DE READMEs, 2×2: 2D, 3D, group
rules, custom-agent detail, all from the fictional template vault) is
script-generated. The READMEs also show `docs/res/showcase.gif` as a
separate, clearly labeled historical upstream comparison; it is the sole
exception to the template-vault screenshot rule. The agent owns this
chain end-to-end when the owner says “refresh the gallery”:

1. **Capture (GUI, the only manual-ish step):** full-screen template
   demo vault (`_template/demo-vault/`, hard rule 2 — never a real
   vault). Capture the fitted 2D graph, 3D spheres, and the 2D view with
   Groups open to `docs/res/raw/demo-{2d,3d,groups}.jpg`. `docs/res/raw/`
   is gitignored. If GUI window targeting is unreliable (multi-window
   Obsidian), use already verified captures or ask the owner rather than
   looping.
2. **Generate:** `python3 scripts/generate-gallery.py` — four panels are
    cropped from current template-vault captures, including a violet-sphere
    detail derived from the 3D capture. If gitignored raw captures are
    absent in a clean checkout, it normalizes the checked-in current panels.
   Then `python3 scripts/generate-banner.py`.
3. **Verify:** all panels exactly 1200×800, montage visually checked
   (nothing clipped at cell edges, no stray UI artifacts), script's
   README-reference check passes for all three READMEs.
4. **Cache-bust when content changed:** GitHub's image CDN serves stale
   images under unchanged filenames. Rename the panel file, update the
   constants in `generate-gallery.py`, the source path in
   `generate-banner.py`, and all README references in the same commit.
5. **Publish:** commit/push only on the owner's explicit go (hard rule 1);
   mirror to `dev` when asked.

## Branches & releases

- `master` — stable/release. `dev` — work in progress. Keep both
  pointing at verified builds; mirror commits to `dev` when the owner
  asks to push.
- Releases can be tag-driven or manually dispatched with a required
  `release_tag`: bump version (`npm run version`), build, then push
  `vX.Y.Z` or dispatch the workflow with that tag. The workflow builds
  and attaches `main.js`/`manifest.json`/`styles.css`, replacing existing
  assets when a release already exists. If Actions does not register on a
  fresh repo, create the release manually with `gh release create`
  (documented in README). No tag without the owner's explicit go.

## Current state

- v1.2.0 is the current public release (tag `v1.2.0`, assets
  `main.js`/`manifest.json`/`styles.css`).
- Since v1.1.0 (shipped in v1.2.0): rename to
  `obsidian-llm-graph`, Node editor (badges/colors/sizes/agent assets,
  live-apply), 2D live settings + gear toggle, in-repo `_template/` demo
  vault, EN/DE i18n, palette commands (toggle/fit), dual licensing
  (AGPL-3.0 or commercial, see `LICENSING.md`), multilingual docs +
  generated banner/gallery (`scripts/generate-*.py`), settings gear in
  3D, dynamic 3D node sizes by degree, robust 3D camera fit, 2D label/
  badge readability fixes. Next tag/version bump is the owner's decision.

## When in doubt

Ask the owner — especially for names, releases, publishing, and any
change touching folder-rule paths, licenses, or the real vault.
A wrong guess renamed twice already; a one-line question is cheaper.
