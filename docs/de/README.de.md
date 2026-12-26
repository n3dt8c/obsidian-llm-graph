<div align="center">

<img src="../res/banner-v7.png" alt="Obsidian LLM Graph" width="880">

# Obsidian LLM Graph

[Start](../../README.md) · [English](../en/README.en.md) · **Deutsch**

**Ein Graph für Obsidian — standardmäßig flach in 2D, mit vollem 3D-Modus, Emoji-Badges pro Notiz, Agent-Branding und Knoten-Editor.**

[![Release](https://img.shields.io/github/v/release/N3DT8C/obsidian-llm-graph?style=flat-square)](https://github.com/N3DT8C/obsidian-llm-graph/releases/latest)
[![License: AGPL-3.0-or-Commercial](https://img.shields.io/badge/License-AGPL--3.0_or_Commercial-blue.svg?style=flat-square)](../../LICENSING.md)
[![Downloads](https://img.shields.io/github/downloads/N3DT8C/obsidian-llm-graph/total?style=flat-square)](https://github.com/N3DT8C/obsidian-llm-graph/releases)
[![Obsidian](https://img.shields.io/badge/Obsidian-community%20plugin-7c3aed?style=flat-square)](https://obsidian.md)

![2D-Graph im fiktiven Template-Demo-Vault mit roten privaten, grünen öffentlichen, cyanblauen KI- und violetten Custom-Agent-Knoten](../res/graph-demo-v9.png)

<sub>Screenshot: 2D-Modus in einem Template-Demo-Vault mit generischen Beispiel-Notizen — keine echten Vault-Daten. Der Template-Vault liegt im Repo unter `_template/demo-vault/` und enthält nur Demo-Inhalte.</sub>

> Fork von [AlexW00/obsidian-3d-graph](https://github.com/AlexW00/obsidian-3d-graph) (Baseline v1.0.5).
> Fork-Code ist dual lizenziert: **AGPL-3.0-only** (kostenlos) **oder** kommerzielle Lizenz; Upstream-Anteile bleiben MIT — siehe [Lizenz](#-lizenz).

</div>

## 📑 Inhalt

- [✨ Funktionen](#-funktionen)
- [🖼️ Galerie](#-galerie)
- [📥 Installation](#-installation)
- [🎮 Nutzung](#-nutzung)
- [🏷️ Agent-Branding](#-agent-branding)
- [🛠️ Entwicklung](#-entwicklung)
- [🙏 Credits](#-credits)
- [📄 Lizenz](#-lizenz)

---

## ✨ Funktionen

| Funktion | Beschreibung |
|---|---|
| **Flacher 2D-Modus** | Canvas-Renderer nach Vorbild von Obsidians nativem Graphen — Punkte nach Gradgröße, dünne Links, ausblendende Labels. **Standard beim Öffnen.** |
| **Voller 3D-Modus** | Die originale 3D-Ansicht von Upstream, einen Toggle entfernt. |
| **2D ⇄ 3D-Umschalter** | Wechsel direkt in der Graph-Ansicht — kein Reload, Tabs werden nach Neustart live wiederhergestellt. |
| **Emoji-Badges** | Knoten hovern → `+`-Picker → Preset oder eigenes Emoji tippen/einfügen. Pro Datei gespeichert. |
| **Agent-Branding** | `agent:`-Frontmatter, Ordnerregeln und Logo-Assets (Skills-🎓-Robo, Shades-Robo 🤖, Person 🔓/🔒). |
| **Farbgruppen** | Knoten per Query gruppieren (wie im nativen Graphen) und einfärben. |

Navigation in beiden Modi: **Ziehen** zum Schwenken/Verschieben, **Scrollen** zum Zoomen (am Cursor verankert), **Hovern** hebt Knoten + Nachbarn + Links hervor, **Klicken** öffnet die Notiz.

---

## 🖼️ Galerie

Vier Ansichten desselben fiktiven Template-Vaults — 2D, 3D, die Farbregeln und ein Detail der Custom Agents:

<table>
<tr>
<td width="50%"><img src="../res/graph-demo-v9.png" alt="Template-Demo-Vault im flachen 2D-Modus mit roten, grünen, cyanblauen und violetten Knoten"><br><sub><b>2D — Sichtbarkeit, KI und Custom-Agent-Farben</b></sub></td>
<td width="50%"><img src="../res/graph-demo-3d-v4.png" alt="Derselbe fiktive Demo-Vault in 3D mit roten, grünen, cyanblauen und violetten Kugeln"><br><sub><b>3D — dieselben Notizen und Gruppenfarben</b></sub></td>
</tr>
<tr>
<td width="50%"><img src="../res/graph-demo-groups-v1.png" alt="Graph-Einstellungen zeigen vier Demo-Farbgruppen: privat rot, öffentlich grün, KI cyanblau und Custom Agent violett"><br><sub><b>Gruppen — vier Farbregeln in Reihenfolge</b></sub></td>
<td width="50%"><img src="../res/graph-demo-agents-v1.png" alt="Nahaufnahme violetter Custom-Agent-Knoten zwischen cyanblauen KI-Kugeln im 3D-Demo-Graphen"><br><sub><b>Custom Agents — violetter 3D-Cluster im Detail</b></sub></td>
</tr>
</table>

<p align="center">
<img src="../res/showcase.gif" alt="Animierte historische Upstream-Graph-Demo aus Alex' öffentlichem Vault als Vergleich" width="800"><br>
<sub><b>Historische Upstream-Showcase — animiertes GIF aus Alex' öffentlichem Vault (nur zum Vergleich)</b></sub>
</p>

**Farbschlüssel:** Private menschliche Notizen sind rot (`#F85149`), öffentliche menschliche Notizen grün (`#3FB950`), allgemeine KI-Notizen cyanblau (`#38BDF8`) und Custom Agents violett (`#A371F7`). Im Demo steht `tag:custom-agent` zuletzt und überschreibt damit die allgemeinere Regel `wiki/ai/`. Füge einer Agent-Notiz `#custom-agent` hinzu, um sie violett zu färben; `agent: scout` im YAML-Frontmatter wählt das Roboter-Badge. Das Tag setzt die Farbe, `agent:` wählt das Badge.

---

## 📥 Installation

### Manuell (aus dem Release) — empfohlen

1. `main.js`, `manifest.json` und `styles.css` vom [neuesten Release](https://github.com/N3DT8C/obsidian-llm-graph/releases/latest) herunterladen.
2. Ordner `<dein-vault>/.obsidian/plugins/obsidian-llm-graph/` anlegen.
3. Die drei Dateien in diesen Ordner kopieren.
4. In Obsidian: **Einstellungen → Community-Plugins** und **Obsidian LLM Graph** aktivieren (ggf. Restricted-Modus ausschalten).

### Aus der Quelle bauen

```bash
git clone https://github.com/N3DT8C/obsidian-llm-graph.git
cd obsidian-llm-graph
npm install
npm run build          # Type-Check + Bundle -> ./main.js
```

Danach `main.js`, `manifest.json`, `styles.css` nach `<vault>/.obsidian/plugins/obsidian-llm-graph/` kopieren.

> **🖼️ Hinweis zu Branding-Assets:** Die SVG-Branding-Assets liegen im [`assets/`]-Ordner dieses Repos und werden zur Laufzeit aus einem Geschwister-Ordner neben dem Vault geladen (`../obsidian-llm-graph/assets/`). Installierst du in einen anderen Vault ohne diesen Geschwister-Ordner? Lege Kopien unter `<vault>/raw/assets/{agents,skills,person}/` ab — das Plugin fällt auf diesen Ort zurück.

Für den lokalen Test-Vault gibt es einen Helfer, der die Plugin-Dateien installiert und eine vorhandene `data.json` bewahrt:

```bash
./scripts/copy_to_vault.sh /pfad/zu/deinem-vault
# oder: npm run build:copy   (installiert in _template/demo-vault)
```

---

## 🎮 Nutzung

- **Öffnen:** Befehlspalette → **Open 3D Graph** (öffnet standardmäßig in 2D).
- **2D/3D umschalten:** Button in der Graph-Ansicht — oder Befehlspalette → **Toggle 2D/3D Graph View**.
- **Einpassen (2D):** Befehlspalette → **Fit Graph View (2D)**.
- **Badge setzen:** Knoten hovern → `+` klicken → Emoji wählen/tippen (Presets, eigenes Zeichen oder OS-Emoji-Tastatur).
- **Badge entfernen:** `Alt`+Klick auf einen Knoten mit Badge (oder die Remove-Option im Picker).
- **Alles an einem Ort feintunen:** Graph-Einstellungen öffnen (Zahnrad, oben rechts) → **Knoten-Editor** — dort Emoji-Badges pro Notiz, Node-Farben pro Notiz (gewinnen gegen Farbgruppen) und Agent-Logo-Overrides bearbeiten, statt `data.json` von Hand zu editieren. Änderungen wirken live.

### Badge-Priorität

Manuelles Badge (deins) → `agent:`-Markenlogo → Skills-/Custom-Agent-Ordnerregel → Mensch public/privat-Ordnerregel → generischer Agent-Ordner (`🤖`).

### Demo-Farbgruppen

Der Demo-Vault zeigt private menschliche Notizen rot, öffentliche menschliche Notizen grün, allgemeine KI-Notizen cyanblau und Custom Agents violett. Bei mehreren Treffern gilt die letzte Gruppe. Zum Ausprobieren füge `#custom-agent` zu einer Notiz hinzu — auch unter `wiki/ai/`. Für den Demo-Roboter ergänze `agent: scout` im YAML-Frontmatter. `agent:` legt nicht die Farbe fest.

```yaml
---
agent: scout
---

#custom-agent
```

---

## 🏷️ Agent-Branding

Füge Frontmatter zu einer Notiz hinzu und sie bekommt das passende Markenlogo als Knoten:

```yaml
---
agent: claude
---
```

Eingebaute Werte: `claude` / `claude-code`, `anthropic`, `openai` / `codex` / `chatgpt`, `gemini`, `opencode`, `copilot` / `github-copilot`. Die Zuordnung ist in den persistierten Plugin-Settings (`agentAssets`) editierbar, mit Emoji-Fallback pro Agent.

Automatische Ordner-Badges brauchen keine Arbeit pro Datei:

| Regel | Badge |
|---|---|
| `agent-skills/` | Robo mit Doktormütchen 🎓 |
| Eigene Custom-Agent-Identitätsnotizen (`AGENTS.md`, `SCHEMA.md`, …) | Robo mit Sonnenbrille 🕶️ |
| `mensch/public/` | Person + **offenes** Schloss (grün) |
| `mensch/privat/` | Person + **geschlossenes** Schloss (rot) |
| Generische Agent-Themenordner | `🤖` |

---

## 🛠️ Entwicklung

**Voraussetzungen:** Node.js 20+ und npm.

| Kommando | Beschreibung |
|---|---|
| `npm run dev` | esbuild Watch-Build |
| `npm run build` | Type-Check + Production-Bundle → `./main.js` |
| `npm run build:copy` | Build + in Test-Vault installieren (bewahrt `data.json`) |

<details>
<summary><b>📁 Repo-Struktur (DEV vs PROD) — zum Aufklappen klicken</b></summary>

<br>

**DEV — nur Quelle, wird nie unverändert in einen Vault installiert:**

```text
src/            TypeScript-Quellen
  main.ts         Plugin-Einstieg: Views, Kommandos, Graph-Cache, Settings-State
  graph/          Graph-Datenstrukturen (Node, Link, Graph)
  settings/       Settings-Modell (+ categories/: filters/groups/display)
  util/           Helfer (State, EventBus, Theme)
  views/graph/    Graph3dView, ForceGraph (3D + Modus-Toggle), Graph2d (2D-Renderer)
  views/settings/ Settings-Panel-UI (inkl. Knoten-Editor)
assets/         kanonische SVG-Assets (agents/, skills/, person/)
scripts/        Install (copy_to_vault.sh) + version-bump.mjs
docs/           Entwickler-Doku
_template/      Demo-/Template-Vault für Screenshots & Tests (nur generische Notizen)
```

**PROD — was Obsidian aus dem Plugin-Ordner lädt:**

```text
main.js         gebündeltes Plugin — GENERIERT aus src/ von esbuild (gitignored, nie von Hand editieren)
manifest.json   Plugin-Metadaten (ID, Version, Autor)
styles.css      handgeschriebenes Plugin-CSS (von Obsidian aus dem Plugin-Root geladen)
versions.json   Plugin-Version → min. Obsidian-Version
data.json       Settings/Badges pro Vault — liegt in der Vault-Installation, NICHT in diesem Repo
```

Hinweise:

- `main.js` / `styles.css` bleiben im Repo-Root, weil das Obsidians Install-Format ist — in `src/` editieren, neu bauen, niemals `main.js` direkt patchen.
- Branding-SVGs bleiben hier im Fork und werden zur Laufzeit aus `../obsidian-llm-graph/assets/` relativ zum Vault-Root geladen (Fallback: `<vault>/raw/assets/`), damit das `raw/` des Vaults frei von Plugin-Binärkopien bleibt.

</details>

### Veröffentlichen

Version mit `npm run version` bumpen und neu bauen. Einen `v*`-Tag pushen, damit der Release-Workflow die Assets baut und anhängt, oder den Workflow manuell mit dem Pflichtfeld `release_tag` starten. Falls Actions in einem neuen Repo nicht registriert wird, das Release manuell erstellen:

```bash
gh release create vX.Y.Z main.js manifest.json styles.css \
  --repo N3DT8C/obsidian-llm-graph --title "vX.Y.Z" --generate-notes
```

---

## 🙏 Credits

- Upstream: [AlexW00/obsidian-3d-graph](https://github.com/AlexW00/obsidian-3d-graph) von Alexander Weichart.
- 3D-Force-Graph powered by [3d-force-graph](https://github.com/vasturiano/3d-force-graph), [three.js](https://threejs.org/) und [d3](https://d3js.org/).

Issues und PRs sind willkommen — Entwicklung passiert auf `master` (stabil) und `dev` (Work in Progress).

---

## 📄 Lizenz

- **Fork-Code (dieses Repo):** dual lizenziert — [AGPL-3.0-only](../../LICENSE) **oder** kommerzielle Lizenz © 2026 N3DT8C (siehe [LICENSING.md](../../LICENSING.md) und [NOTICE](../../NOTICE)). Beiträge folgen der Vereinbarung in [CONTRIBUTING.md](../../CONTRIBUTING.md).
- **Upstream-Anteile:** [MIT](../licenses/LICENSE-MIT-upstream.txt) © 2022 Alexander Weichart.

Siehe [CHANGELOG.md](../../CHANGELOG.md) für die Release-Notes.
