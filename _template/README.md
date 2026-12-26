# Demo vault template

A ready-made Obsidian vault with generic example notes only — used for
screenshots (README), manual testing, and trying the plugin without
touching a real vault. **No real data in here, ever.**

## Use it

1. Build the plugin in the repo root and copy the entry file in:

   ```bash
   npm run build
   cp main.js _template/demo-vault/.obsidian/plugins/obsidian-llm-graph/
   ```

   (`main.js` is a gitignored build artifact — that's why it is not
   committed inside the template.)

2. Open `_template/demo-vault/` as a vault in Obsidian
   (vault manager → “Open folder as vault”). On first open, trust the
   vault creator, then enable **Obsidian LLM Graph** under
   Settings → Community plugins (the template ships with it listed in
   `community-plugins.json`, but Obsidian imports new vaults with
   plugins off until trusted).

3. Open the graph (ribbon icon or command palette). It shows the full
   feature set on generic content:

   - `Home.md` carries a manual 🧠 badge (preset in `data.json`)
   - one note per agent brand via `agent:` frontmatter
     (Claude/Anthropic, OpenAI, Gemini, OpenCode, Copilot) using the
     light-on-dark logos from the repo-root `assets/` folder
     (resolved via `../../assets/` — no copies needed)
   - `AGENTS.md` / `SCHEMA.md` get the shades-robot custom-agent asset
   - `wiki/ai/concepts/artificial-intelligence/agent-skills/` shows the
     skills-cap asset; `wiki/mensch/public|privat/` the person
     open/closed-lock assets (these vault folder names mirror the
     plugin's folder rules — the *asset* folder in the repo root is
     `assets/person/`)
   - `Agent Notes.md` is deliberately neutral (no frontmatter, no badge)

## Layout

```text
demo-vault/
  *.md                      example notes (Home, Projects, Ideas, …)
  projects/ ideas/ journals/  topic folders (color groups)
  wiki/mensch/public|privat/  person-asset examples
  wiki/ai/…/agent-skills/    skills-asset example
  .obsidian/                minimal config (theme, plugin on, example
                            groups/badges preset in data.json)
```

Editing this template is safe: it is a separate demo vault and contains
only generic example content.
