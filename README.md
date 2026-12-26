<div align="center">

<img src="docs/res/banner-v7.png" alt="Obsidian LLM Graph" width="880">

# Obsidian LLM Graph

<p align="center">
  <strong>English</strong> · <a href="docs/de/README.de.md">Deutsch</a>
</p>

**A graph for Obsidian — flat 2D by default, emoji badges, agent branding, and a node editor.**

[![Release](https://img.shields.io/github/v/release/N3DT8C/obsidian-llm-graph?style=flat-square)](https://github.com/N3DT8C/obsidian-llm-graph/releases/latest)
[![License: AGPL-3.0-or-Commercial](https://img.shields.io/badge/License-AGPL--3.0_or_Commercial-blue.svg?style=flat-square)](LICENSING.md)
[![Downloads](https://img.shields.io/github/downloads/N3DT8C/obsidian-llm-graph/total?style=flat-square)](https://github.com/N3DT8C/obsidian-llm-graph/releases)
[![Obsidian](https://img.shields.io/badge/Obsidian-community%20plugin-7c3aed?style=flat-square)](https://obsidian.md)


> Fork of [AlexW00/obsidian-3d-graph](https://github.com/AlexW00/obsidian-3d-graph) (v1.0.5 baseline), since rebuilt as its own product: Obsidian + LLM layer + Graph.
> Fork code is dual-licensed: **AGPL-3.0-only** (free) **or** a commercial license; upstream portions remain MIT — see [License](#license).

</div>

This root README is the entry point and language switcher. The full documentation lives under `docs/<lang>/` — English is canonical, translations mirror it section-for-section. Agents: start at [`AGENTS.md`](AGENTS.md).

## Start here

| | English (canonical) | Deutsch |
| --- | --- | --- |
| **Readme** | [docs/en/README.en.md](docs/en/README.en.md) | [docs/de/README.de.md](docs/de/README.de.md) |
| **Changelog** | [CHANGELOG.md](CHANGELOG.md) | — (English canonical) |
| **Agent rules** | [AGENTS.md](AGENTS.md) (canonical, root) | — |
| **Demo vault** | [_template/demo-vault/](_template/demo-vault/) (generic example notes) | same |

## What it does, in short

- **Flat 2D graph is the default** (native-graph feel, like Obsidian's own); full 3D one toggle away — in the view or via **Toggle 2D/3D Graph View** in the command palette.
- **Emoji badges** per note, **agent branding** via `agent:` frontmatter + folder rules (skills cap, shades-robot, person public/private), **per-note colors and sizes** — all editable live in the **Node editor** (gear icon → Node editor), no `data.json` hand-editing.
- UI in English and German (follows your Obsidian language).

## Gallery

The same fictional template vault in 2D and 3D, with its color rules and custom-agent cluster:

<table>
<tr>
<td width="50%"><img src="docs/res/graph-demo-v9.png" alt="Template demo vault in flat 2D mode, with private red, public green, AI cyan, and custom-agent violet nodes"><br><sub><b>2D — visibility, AI and custom-agent colors</b></sub></td>
<td width="50%"><img src="docs/res/graph-demo-3d-v4.png" alt="The same fictional demo vault in 3D, with red, green, cyan and violet spheres"><br><sub><b>3D — same notes and group colors</b></sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/res/graph-demo-groups-v1.png" alt="The demo graph settings show four color groups: private red, public green, AI cyan and custom-agent violet"><br><sub><b>Groups — four color rules in order</b></sub></td>
<td width="50%"><img src="docs/res/graph-demo-agents-v1.png" alt="Close-up of violet custom-agent nodes among cyan AI spheres in the demo's 3D graph"><br><sub><b>Custom agents — violet 3D cluster detail</b></sub></td>
</tr>
</table>

<p align="center">
<img src="docs/res/showcase.gif" alt="Animated original upstream graph showcase from Alex's public vault, shown as a historical comparison" width="800"><br>
<sub><b>Historical upstream showcase — animated GIF from Alex's public vault (comparison only)</b></sub>
</p>

**Color key:** private human notes are red (`#F85149`); public human notes green (`#3FB950`); general AI notes cyan (`#38BDF8`); custom agents violet (`#A371F7`). In the demo, `tag:custom-agent` is last so it overrides the broader `wiki/ai/` rule. Add `#custom-agent` to an agent note for violet; `agent: scout` in YAML frontmatter selects the robot badge (the tag controls color, not the badge).

**Quick install:** download `main.js`, `manifest.json`, `styles.css` from the [latest release](https://github.com/N3DT8C/obsidian-llm-graph/releases/latest) into `<vault>/.obsidian/plugins/obsidian-llm-graph/` and enable the plugin. Details: [English readme](docs/en/README.en.md) · [Deutsche Anleitung](docs/de/README.de.md).

## Contributing

Issues and PRs are welcome — development happens on `master` (stable) and `dev` (work in progress). Please read [`AGENTS.md`](AGENTS.md) first: it defines ownership, hard rules (incl. screenshots only from the template vault), build/test workflow, and the multilingual-docs sync rule.

## License

- **Fork code (this repo):** dual-licensed — [AGPL-3.0-only](LICENSE) **or** commercial license © 2026 N3DT8C (see [LICENSING.md](LICENSING.md) and [NOTICE](NOTICE)). Contributions follow the agreement in [CONTRIBUTING.md](CONTRIBUTING.md).
- **Upstream portions:** [MIT](docs/licenses/LICENSE-MIT-upstream.txt) © 2022 Alexander Weichart.

See [CHANGELOG.md](CHANGELOG.md) for release notes.
