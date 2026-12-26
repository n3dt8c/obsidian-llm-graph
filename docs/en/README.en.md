<div align="center">

<img src="../res/banner-v7.png" alt="Obsidian LLM Graph" width="880">

# Obsidian LLM Graph

[Home](../../README.md) · **English** · [Deutsch](../de/README.de.md)

**A graph for Obsidian — flat 2D by default, with a full 3D mode, per-note emoji badges, agent branding, and a node editor.**

[![Release](https://img.shields.io/github/v/release/N3DT8C/obsidian-llm-graph?style=flat-square)](https://github.com/N3DT8C/obsidian-llm-graph/releases/latest)
[![License: AGPL-3.0-or-Commercial](https://img.shields.io/badge/License-AGPL--3.0_or_Commercial-blue.svg?style=flat-square)](../../LICENSING.md)
[![Downloads](https://img.shields.io/github/downloads/N3DT8C/obsidian-llm-graph/total?style=flat-square)](https://github.com/N3DT8C/obsidian-llm-graph/releases)
[![Obsidian](https://img.shields.io/badge/Obsidian-community%20plugin-7c3aed?style=flat-square)](https://obsidian.md)

![2D graph mode in the fictional template demo vault, showing red private notes, green public notes, cyan AI notes and violet custom agents](../res/graph-demo-v9.png)

<sub>Screenshot: 2D mode in a template demo vault with generic example notes — no real vault data. The template vault used for screenshots lives in `_template/demo-vault/` and contains only demo content.</sub>

> Fork of [AlexW00/obsidian-3d-graph](https://github.com/AlexW00/obsidian-3d-graph) (v1.0.5 baseline).
> Fork code is dual-licensed: **AGPL-3.0-only** (free) **or** a commercial license; upstream portions remain MIT — see [License](#-license).

</div>

## 📑 Contents

- [✨ Features](#-features)
- [🖼️ Gallery](#-gallery)
- [📥 Installation](#-installation)
- [🎮 Usage](#-usage)
- [🏷️ Agent branding](#-agent-branding)
- [🛠️ Development](#-development)
- [🙏 Credits](#-credits)
- [📄 License](#-license)

---

## ✨ Features

| Feature | Description |
|---|---|
| **Flat 2D mode** | Canvas renderer modeled on Obsidian's native graph — dots sized by degree, thin links, fading labels. **Default on open.** |
| **Full 3D mode** | The original upstream 3D view, one toggle away. |
| **2D ⇄ 3D toggle** | Switch in-place from the graph view — no reload, tabs restore live after a restart. |
| **Emoji badges** | Hover a node → `+` picker → pick a preset or type/paste any emoji. Saved per file. |
| **Agent branding** | `agent:` frontmatter, folder rules, and logo assets (skills 🎓 robot, shades-robot 🤖, person 🔓/🔒). |
| **Color groups** | Group nodes by query (same model as the native graph) and color them. |

Navigation in both modes: **drag** to pan/move nodes, **scroll** to zoom (anchored at the cursor), **hover** to highlight a node + neighbors + links, **click** to open the note.

---

## 🖼️ Gallery

Four views of the same fictional template vault — 2D, 3D, its color rules and a custom-agent detail:

<table>
<tr>
<td width="50%"><img src="../res/graph-demo-v9.png" alt="Template demo vault in flat 2D mode with red, green, cyan and violet nodes"><br><sub><b>2D — visibility, AI and custom-agent colors</b></sub></td>
<td width="50%"><img src="../res/graph-demo-3d-v4.png" alt="The same fictional demo vault in 3D with red, green, cyan and violet spheres"><br><sub><b>3D — same notes and group colors</b></sub></td>
</tr>
<tr>
<td width="50%"><img src="../res/graph-demo-groups-v1.png" alt="Graph settings show the four demo color groups: private red, public green, AI cyan and custom-agent violet"><br><sub><b>Groups — four color rules in order</b></sub></td>
<td width="50%"><img src="../res/graph-demo-agents-v1.png" alt="Close-up of violet custom-agent nodes among cyan AI spheres in the demo's 3D graph"><br><sub><b>Custom agents — violet 3D cluster detail</b></sub></td>
</tr>
</table>

<p align="center">
<img src="../res/showcase.gif" alt="Animated original upstream graph showcase from Alex's public vault, shown as a historical comparison" width="800"><br>
<sub><b>Historical upstream showcase — animated GIF from Alex's public vault (comparison only)</b></sub>
</p>

**Color key:** private human notes are red (`#F85149`); public human notes green (`#3FB950`); general AI notes cyan (`#38BDF8`); custom agents violet (`#A371F7`). In the demo, `tag:custom-agent` is last, so it takes precedence over the broader `wiki/ai/` rule. Add `#custom-agent` to an agent note to color it violet; `agent: scout` in YAML frontmatter selects the robot badge. The tag sets color; `agent:` selects a badge.

---

## 📥 Installation

### Manual (from release) — recommended

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/N3DT8C/obsidian-llm-graph/releases/latest).
2. Create the folder `<your-vault>/.obsidian/plugins/obsidian-llm-graph/`.
3. Copy the three files into that folder.
4. In Obsidian: **Settings → Community plugins** and enable **Obsidian LLM Graph** (turn off Restricted mode if prompted).

### Build from source

```bash
git clone https://github.com/N3DT8C/obsidian-llm-graph.git
cd obsidian-llm-graph
npm install
npm run build          # type-check + bundle -> ./main.js
```

Then copy `main.js`, `manifest.json`, `styles.css` into `<vault>/.obsidian/plugins/obsidian-llm-graph/`.

> **🖼️ Note on branding assets:** the SVG branding assets live in this repo's [`assets/`](../../assets) folder and are resolved at runtime from a sibling folder next to the vault (`../obsidian-llm-graph/assets/`). Installing into a different vault without that sibling folder? Place copies under `<vault>/raw/assets/{agents,skills,person}/` — the plugin falls back to that location.

For the local workspace test vault there is a helper that installs the plugin files and preserves an existing `data.json`:

```bash
./scripts/copy_to_vault.sh /path/to/your-vault
# or: npm run build:copy   (installs into _template/demo-vault)
```

---

## 🎮 Usage

- **Open:** command palette → **Open 3D Graph** (opens in 2D by default).
- **Toggle 2D/3D:** the button in the graph view — or command palette → **Toggle 2D/3D Graph View**.
- **Fit view (2D):** command palette → **Fit Graph View (2D)**.
- **Add a badge:** hover a node → click `+` → pick/type an emoji (presets, your own glyph, or your OS emoji keyboard).
- **Remove a badge:** `Alt`+click a badged node (or use the picker's remove option).
- **Tune everything in one place:** open the graph settings (gear icon, top-right) → **Node editor** — edit per-note emoji badges, per-note node colors (win over color groups), and agent-logo asset overrides there instead of editing `data.json` by hand.

### Badge priority

Manual badge (yours) → `agent:` brand logo → skills / custom-agent folder rule → human public/private folder rule → generic agent folder (`🤖`).

### Demo color groups

The demo vault shows private human notes in red, public human notes in green, general AI notes in cyan, and custom agents in violet. The last matching group wins. To try it, add `#custom-agent` to a note (including one under `wiki/ai/`). To use the demo robot, add `agent: scout` to that note's YAML frontmatter. `agent:` does not set the color.

```yaml
---
agent: scout
---

#custom-agent
```

---

## 🏷️ Agent branding

Add frontmatter to a note and it gets the matching brand logo as its node:

```yaml
---
agent: claude
---
```

Built-in values: `claude` / `claude-code`, `anthropic`, `openai` / `codex` / `chatgpt`, `gemini`, `opencode`, `copilot` / `github-copilot`. The mapping is user-editable in the persisted plugin settings (`agentAssets`), with a per-agent emoji fallback.

Automatic folder badges need no per-file work:

| Rule | Badge |
|---|---|
| `agent-skills/` | Robot wearing a graduation cap 🎓 |
| Own custom-agent identity notes (`AGENTS.md`, `SCHEMA.md`, …) | Robot with shades 🕶️ |
| `mensch/public/` | Person + **open** lock (green) |
| `mensch/privat/` | Person + **closed** lock (red) |
| Generic agent topic folders | `🤖` |

---

## 🛠️ Development

**Prerequisites:** Node.js 20+ and npm.

| Command | Description |
|---|---|
| `npm run dev` | esbuild watch build |
| `npm run build` | Type-check + production bundle → `./main.js` |
| `npm run build:copy` | Build + install into the test vault (preserves `data.json`) |

<details>
<summary><b>📁 Repository structure (DEV vs PROD) — click to expand</b></summary>

<br>

**DEV — source only, never installed into a vault as-is:**

```text
src/            TypeScript sources
  main.ts         plugin entry: views, commands, graph cache, settings state
  graph/          graph data structures (Node, Link, Graph)
  settings/       settings model (+ categories/: filters/groups/display)
  util/           helpers (State, EventBus, theme)
  views/graph/    Graph3dView, ForceGraph (3D + mode toggle), Graph2d (2D renderer)
  views/settings/ settings panel UI
assets/         canonical SVG assets (agents/, skills/, person/)
scripts/        install (copy_to_vault.sh) + version-bump.mjs
docs/           developer documentation
_template/      demo/template vault for screenshots & testing (generic notes only)
```

**PROD — what Obsidian loads from the plugin folder:**

```text
main.js         bundled plugin — GENERATED from src/ by esbuild (gitignored, never hand-edit)
manifest.json   plugin metadata (id, version, author)
styles.css      hand-written plugin CSS (loaded by Obsidian from the plugin root)
versions.json   plugin-version → minimum Obsidian version map
data.json       per-vault settings/badges — lives in the vault install, NOT in this repo
```

Notes:

- `main.js` / `styles.css` stay in the repo root because that is Obsidian's install format — edit `src/`, rebuild, never patch `main.js` directly.
- Branding SVGs stay here in the fork and are resolved at runtime from `../obsidian-llm-graph/assets/` relative to the vault root (fallback: `<vault>/raw/assets/`), so the vault's `raw/` stays free of plugin binary copies.

</details>

### Releasing

Bump the version with `npm run version` and rebuild. Push a `v*` tag to let the Release workflow build and attach the assets, or start the workflow manually with the required `release_tag`. If Actions does not register on a fresh repository, create the release manually:

```bash
gh release create vX.Y.Z main.js manifest.json styles.css \
  --repo N3DT8C/obsidian-llm-graph --title "vX.Y.Z" --generate-notes
```

---

## 🙏 Credits

- Upstream: [AlexW00/obsidian-3d-graph](https://github.com/AlexW00/obsidian-3d-graph) by Alexander Weichart.
- 3D force graph powered by [3d-force-graph](https://github.com/vasturiano/3d-force-graph), [three.js](https://threejs.org/), and [d3](https://d3js.org/).

Issues and PRs are welcome — development happens on `master` (stable) and `dev` (work in progress).

---

## 📄 License

- **Fork code (this repo):** dual-licensed — [AGPL-3.0-only](../../LICENSE) **or** commercial license © 2026 N3DT8C (see [LICENSING.md](../../LICENSING.md) and [NOTICE](../../NOTICE)). Contributions follow the agreement in [CONTRIBUTING.md](../../CONTRIBUTING.md).
- **Upstream portions:** [MIT](../licenses/LICENSE-MIT-upstream.txt) © 2022 Alexander Weichart.

See [CHANGELOG.md](../../CHANGELOG.md) for release notes.
