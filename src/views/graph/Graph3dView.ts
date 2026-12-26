import { t } from "src/i18n";
import { ItemView, ViewStateResult, WorkspaceLeaf } from "obsidian";
import Node from "../../graph/Node";
import { ForceGraph } from "./ForceGraph";
import { GraphSettingsView } from "../settings/GraphSettingsView";
import Graph3dPlugin from "src/main";

export class Graph3dView extends ItemView {
	private forceGraph: ForceGraph;
	private isLocalGraph: boolean;
	private readonly plugin: Graph3dPlugin;

	constructor(
		plugin: Graph3dPlugin,
		leaf: WorkspaceLeaf,
		isLocalGraph = false
	) {
		super(leaf);
		this.isLocalGraph = isLocalGraph;
		this.plugin = plugin;
	}

	// LLM-Wiki layer: restored views (after restart) show the graph
	// once the metadata cache is ready (queued otherwise)
	onload(): void {
		this.plugin.enqueueGraph(this);
	}

	onunload() {
		super.onunload();
		this.forceGraph?.destroy2d();
		this.forceGraph?.getInstance()._destructor();
	}

	// LLM-Wiki layer: persist local/global mode so restored views keep it
	getState(): Record<string, unknown> {
		return { ...super.getState(), isLocalGraph: this.isLocalGraph };
	}

	async setState(
		state: { isLocalGraph?: boolean },
		result: ViewStateResult
	): Promise<void> {
		this.isLocalGraph = state?.isLocalGraph ?? false;
		await super.setState(state, result);
	}

	showGraph() {
		if (this.forceGraph) return; // already shown (restore + manual open)
		const viewContent = this.containerEl.querySelector(
			".view-content"
		) as HTMLElement;

		if (viewContent) {
			viewContent.classList.add("graph-3d-view");
			this.appendGraph(viewContent);
			const settings = new GraphSettingsView(
				this.plugin.settingsState,
				this.plugin.theme
			);
			viewContent.appendChild(settings);
			this.appendModeToggle(viewContent);
		} else {
			console.error("Could not find view content");
		}
	}

	getDisplayText(): string {
		return "3D-Graph";
	}

	getViewType(): string {
		return "3d_graph_view";
	}

	onResize() {
		super.onResize();
		this.forceGraph.updateDimensions();
	}

	// LLM-Wiki layer: 2D/3D switch button (top-left overlay). Label shows
	// the mode you switch *to*; highlighted while flat 2D is active.
	private appendModeToggle(viewContent: HTMLElement) {
		const startsIn2d = this.forceGraph?.mode === "2d";
		const button = viewContent.createEl("button", {
			text: startsIn2d ? "3D" : "2D",
			cls: startsIn2d
				? "llm-graph-mode-toggle is-active"
				: "llm-graph-mode-toggle",
			attr: {
				title: t("modeToggle.title"),
			},
		});
		button.addEventListener("click", () => {
			const mode = this.forceGraph?.toggleMode();
			button.textContent = mode === "2d" ? "3D" : "2D";
			button.classList.toggle("is-active", mode === "2d");
		});
	}

	// Command-palette entry points (also used by the toggle button):
	// clicking the real button keeps label/highlight state in sync.
	public toggleMode() {
		this.containerEl
			.querySelector<HTMLButtonElement>(".llm-graph-mode-toggle")
			?.click();
	}

	public fitGraph() {
		this.forceGraph?.fitView();
	}

	private appendGraph(viewContent: HTMLElement) {
		this.forceGraph = new ForceGraph(
			this.plugin,
			viewContent,
			this.isLocalGraph
		);

		const handleNodeClick = (node: Node) => {
			const clickedNodeFile = this.app.vault
				.getFiles()
				.find((f) => f.path === node.path);

			if (clickedNodeFile) {
				if (this.isLocalGraph) {
					this.app.workspace.getLeaf(false).openFile(clickedNodeFile);
				} else {
					this.leaf.openFile(clickedNodeFile);
				}
			}
		};
		this.forceGraph.getInstance().onNodeClick(handleNodeClick);
		// same handler for the flat 2D renderer (LLM-Wiki layer)
		this.forceGraph.onNodeClick2d = handleNodeClick;
	}
}
