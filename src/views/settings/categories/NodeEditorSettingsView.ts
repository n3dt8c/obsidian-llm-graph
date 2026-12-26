import {
	ButtonComponent,
	ExtraButtonComponent,
	TextComponent,
} from "obsidian";
import { t } from "src/i18n";
import GraphSettings from "src/settings/GraphSettings";
import State from "src/util/State";
import ColorPicker from "src/views/atomics/ColorPicker";

// Mirror of ForceGraph.DEFAULT_AGENT_ASSETS keys (kept local to avoid a
// circular import through the graph view); shown as a hint only —
// resolution itself lives in ForceGraph.resolveBadge.
const DEFAULT_AGENT_KEYS =
	"claude-code, claude, anthropic, codex, openai, chatgpt, copilot, github-copilot, opencode, gemini";

const NodeEditorSettingsView = (
	settingsState: State<GraphSettings>,
	containerEl: HTMLElement
) => {
	render(settingsState, containerEl);
};

const render = (settingsState: State<GraphSettings>, containerEl: HTMLElement) => {
	containerEl.empty();
	const settings = settingsState.value;

	const rerender = () => render(settingsState, containerEl);

	// Rename commits on change (blur/Enter), not per keystroke.
	const renameOnChange = (
		input: TextComponent,
		record: Record<string, string | number>,
		oldKey: string
	) => {
		input.inputEl.addEventListener("change", () => {
			const value = input.getValue().trim();
			if (value && value !== oldKey) {
				record[value] = record[oldKey];
				delete record[oldKey];
				rerender();
			}
		});
	};

	// --- manual emoji badges (nodeIcons: vault path -> emoji) ---
	containerEl.createEl("p", { text: t("nodeEditor.badgesLabel") });
	for (const [path, emoji] of Object.entries({ ...settings.nodeIcons })) {
		const row = containerEl.createDiv({ cls: "llm-node-editor-row" });
		const pathInput = new TextComponent(row)
			.setPlaceholder(t("nodeEditor.pathPlaceholder"))
			.setValue(path);
		renameOnChange(pathInput, settings.nodeIcons, path);
		new TextComponent(row)
			.setPlaceholder(t("nodeEditor.emojiPlaceholder"))
			.setValue(emoji)
			.onChange((value) => {
				settings.nodeIcons[path] = value;
			});
		new ExtraButtonComponent(row)
			.setIcon("cross")
			.setTooltip(t("nodeEditor.deleteBadge"))
			.onClick(() => {
				delete settings.nodeIcons[path];
				rerender();
			});
	}
	const badgeRow = containerEl.createDiv({ cls: "llm-node-editor-row" });
	const badgePath = new TextComponent(badgeRow).setPlaceholder(
		t("nodeEditor.pathPlaceholder")
	);
	const badgeEmoji = new TextComponent(badgeRow).setPlaceholder(
		t("nodeEditor.emojiPlaceholder")
	);
	badgeEmoji.inputEl.classList.add("llm-node-editor-emoji");
	new ButtonComponent(badgeRow)
		.setButtonText(t("nodeEditor.addBadge"))
		.onClick(() => {
			const path = badgePath.getValue().trim();
			const emoji = badgeEmoji.getValue().trim();
			if (path && emoji) {
				settings.nodeIcons[path] = emoji;
				rerender();
			}
		});

	// --- per-node colors (nodeColors: vault path -> hex, wins over groups) ---
	containerEl.createEl("p", { text: t("nodeEditor.colorsLabel") });
	for (const [path, color] of Object.entries({ ...settings.nodeColors })) {
		const row = containerEl.createDiv({ cls: "llm-node-editor-row" });
		const pathInput = new TextComponent(row)
			.setPlaceholder(t("nodeEditor.pathPlaceholder"))
			.setValue(path);
		renameOnChange(pathInput, settings.nodeColors, path);
		ColorPicker(row, color, (value) => {
			settings.nodeColors[path] = value;
		});
		new ExtraButtonComponent(row)
			.setIcon("cross")
			.setTooltip(t("nodeEditor.deleteColor"))
			.onClick(() => {
				delete settings.nodeColors[path];
				rerender();
			});
	}
	const colorRow = containerEl.createDiv({ cls: "llm-node-editor-row" });
	const colorPath = new TextComponent(colorRow).setPlaceholder(
		t("nodeEditor.pathPlaceholder")
	);
	let newColor = "#A371F7";
	ColorPicker(colorRow, newColor, (value) => {
		newColor = value;
	});
	new ButtonComponent(colorRow)
		.setButtonText(t("nodeEditor.addColor"))
		.onClick(() => {
			const path = colorPath.getValue().trim();
			if (path) {
				settings.nodeColors[path] = newColor;
				rerender();
			}
		});

	// --- per-node size scales (nodeSizes: vault path -> multiplier, 2D + 3D) ---
	containerEl.createEl("p", { text: t("nodeEditor.sizesLabel") });
	for (const [path, size] of Object.entries({ ...settings.nodeSizes })) {
		const row = containerEl.createDiv({ cls: "llm-node-editor-row" });
		const pathInput = new TextComponent(row)
			.setPlaceholder(t("nodeEditor.pathPlaceholder"))
			.setValue(path);
		renameOnChange(pathInput, settings.nodeSizes, path);
		new TextComponent(row)
			.setPlaceholder(t("nodeEditor.sizePlaceholder"))
			.setValue(String(size))
			.onChange((value) => {
				const num = parseFloat(value);
				if (!Number.isNaN(num)) {
					settings.nodeSizes[path] = Math.min(4, Math.max(0.25, num));
				}
			});
		new ExtraButtonComponent(row)
			.setIcon("cross")
			.setTooltip(t("nodeEditor.deleteSize"))
			.onClick(() => {
				delete settings.nodeSizes[path];
				rerender();
			});
	}
	const sizeRow = containerEl.createDiv({ cls: "llm-node-editor-row" });
	const sizePath = new TextComponent(sizeRow).setPlaceholder(
		t("nodeEditor.pathPlaceholder")
	);
	const sizeValue = new TextComponent(sizeRow).setPlaceholder(
		t("nodeEditor.sizePlaceholder")
	);
	new ButtonComponent(sizeRow)
		.setButtonText(t("nodeEditor.addSize"))
		.onClick(() => {
			const path = sizePath.getValue().trim();
			const num = parseFloat(sizeValue.getValue());
			if (path && !Number.isNaN(num)) {
				settings.nodeSizes[path] = Math.min(4, Math.max(0.25, num));
				rerender();
			}
		});

	// --- agent asset overrides (agentAssets: agent key -> asset path) ---
	containerEl.createEl("p", {
		text: t("nodeEditor.agentsLabel", { defaults: DEFAULT_AGENT_KEYS }),
	});
	for (const [key, asset] of Object.entries({ ...settings.agentAssets })) {
		const row = containerEl.createDiv({ cls: "llm-node-editor-row" });
		const keyInput = new TextComponent(row)
			.setPlaceholder(t("nodeEditor.agentKeyPlaceholder"))
			.setValue(key);
		renameOnChange(keyInput, settings.agentAssets, key);
		new TextComponent(row)
			.setPlaceholder(t("nodeEditor.assetPlaceholder"))
			.setValue(asset)
			.onChange((value) => {
				settings.agentAssets[key] = value;
			});
		new ExtraButtonComponent(row)
			.setIcon("cross")
			.setTooltip(t("nodeEditor.deleteOverride"))
			.onClick(() => {
				delete settings.agentAssets[key];
				rerender();
			});
	}
	const assetRow = containerEl.createDiv({ cls: "llm-node-editor-row" });
	const assetKey = new TextComponent(assetRow).setPlaceholder(
		t("nodeEditor.agentKeyPlaceholder")
	);
	const assetPath = new TextComponent(assetRow).setPlaceholder(
		t("nodeEditor.assetPlaceholder")
	);
	new ButtonComponent(assetRow)
		.setButtonText(t("nodeEditor.addOverride"))
		.onClick(() => {
			const key = assetKey.getValue().trim();
			const asset = assetPath.getValue().trim();
			if (key && asset) {
				settings.agentAssets[key] = asset;
				rerender();
			}
		});

	// --- legend (colors/badges at a glance) ---
	containerEl.createEl("p", {
		cls: "llm-node-editor-debug",
		text: t("nodeEditor.legend"),
	});

	// --- debug summary ---
	containerEl.createEl("p", {
		cls: "llm-node-editor-debug",
		text: t("nodeEditor.debug", {
			badges: Object.keys(settings.nodeIcons).length,
			colors: Object.keys(settings.nodeColors).length,
			sizes: Object.keys(settings.nodeSizes).length,
			overrides: Object.keys(settings.agentAssets).length,
		}),
	});
};

export default NodeEditorSettingsView;
