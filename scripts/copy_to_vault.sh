#!/bin/bash
# Install the built plugin from the repository root.
# Usage: ./scripts/copy_to_vault.sh <path-to-vault>
# Copies main.js/manifest.json/styles.css into
# <vault>/.obsidian/plugins/obsidian-llm-graph/ (preserving data.json there).
# SVG assets are NOT copied into the vault: the plugin resolves them at
# runtime from the repository's assets/ folder.

set -e

vault=$1
if [ ! -d "$vault" ]; then
    echo "Vault does not exist, did you change the path in package.json?"
    exit 1
fi

plugin_path="$vault/.obsidian/plugins/obsidian-llm-graph"
mkdir -p "$plugin_path"

echo "Copying plugin files to $plugin_path"
cp ./manifest.json ./styles.css ./main.js "$plugin_path"

# Only the bundled demo gets a preset, and only on its first install.
# Compare directories by identity so an unrelated "demo-vault" stays untouched.
if [[ "$vault" -ef _template/demo-vault && ! -e "$plugin_path/data.json" ]]; then
    cp -n _template/demo-settings.json "$plugin_path/data.json"
fi

touch "$plugin_path"/.hotreload

echo "Done"
