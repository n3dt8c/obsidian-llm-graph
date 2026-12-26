#!/bin/bash
# Install the built plugin (+ assets) into a vault.
# Usage: ./scripts/copy_to_vault.sh <path-to-vault>
# Copies main.js/manifest.json/styles.css into
# <vault>/.obsidian/plugins/obsidian-llm-graph/ (preserving data.json there).
# SVG assets are NOT copied into the vault: the plugin resolves them at
# runtime from the sibling fork repo (../obsidian-3d-graph/assets/),
# with a vault raw/assets fallback if that folder is absent.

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
touch "$plugin_path"/.hotreload

echo "Done"
