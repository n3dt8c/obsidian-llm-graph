# Demo vault template

A ready-made Obsidian vault with generic example notes only — used for
screenshots (README), manual testing, and trying the plugin without
touching a real vault. **No real data in here, ever.**

## Use it

1. From the repository root, install the locked dependencies and build the demo:

   ```bash
   npm ci
   npm run build:copy
   ```

   On first install the script copies [demo-settings.json](demo-settings.json)
   to `demo-vault/.obsidian/plugins/obsidian-llm-graph/data.json`. Subsequent
   builds keep your edits. For an older demo with its own settings, close that
   vault, move its `data.json` to a backup outside the vault, then run
   `npm run build:copy` again. Other vaults never receive the demo preset.

2. Open `_template/demo-vault/` as a vault in Obsidian
   (vault manager → “Open folder as vault”). On first open, trust the
   vault creator, then enable **Obsidian LLM Graph** under
   Settings → Community plugins (the template ships with it listed in
   `community-plugins.json`, but Obsidian imports new vaults with
   plugins off until trusted).

3. Choose **Obsidian LLM Graph: Open Global 3D Graph** in the command
   palette or click the glasses icon. It opens in **2D**. Click **3D**
   to switch modes. The built-in Obsidian graph has separate settings.

## What to look for

Open the gear → **Groups**. Folder paths start at the vault root.

| Group query | Color | Example in 2D |
| --- | --- | --- |
| `wiki/mensch/privat/` | Red `#F85149` | **Diary Entries** · person with a closed lock 🔒 |
| `wiki/mensch/public/` | Green `#3FB950` | **About Me** · person with an open lock 🔓 |
| `wiki/ai/` | Cyan blue `#38BDF8` | **Embeddings** · cyan dot |
| `tag:custom-agent` | Violet `#A371F7` | **Agent Scribe** · violet dot; **Agent Scout** · violet robot |

These are visual labels only. The folders do not restrict access or publish
notes. The sample **Projects** and **Ideas** are neutral.

Try adding `#custom-agent` to a new agent note under `wiki/ai/`. The last
matching group wins, so the violet tag takes precedence over cyan. To use
the same robot as **Agent Scout**, add `agent: scout` in the note's YAML
frontmatter. The demo maps `scout` to `agents/custom-robo-shades.svg` in
**Node editor**. Tags control color; `agent:` selects a logo.

In 2D, a manual 🧠 sits above **Home**. Automatic icons replace the dots:
**Skills Guide** gets a graduation cap, and **AGENTS** and **SCHEMA** get
robots with sunglasses. Keep the vault inside `_template/` so the plugin
can load the original [SVGs](../assets/). In 3D the same notes appear as
spheres with their group colors.

Run `node --test scripts/test-demo.mjs` from the repository root to check
the installer, path rules and demo links without editing any open vault.
