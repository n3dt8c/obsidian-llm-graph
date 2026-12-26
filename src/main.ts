import { t } from "src/i18n";
import { Notice, Plugin } from "obsidian";
import { Graph3dView } from "./views/graph/Graph3dView";
import GraphSettings from "./settings/GraphSettings";
import State from "./util/State";
import Graph from "./graph/Graph";
import ObsidianTheme from "./util/ObsidianTheme";
import EventBus from "./util/EventBus";
import { ResolvedLinkCache } from "./graph/Link";
import shallowCompare from "./util/ShallowCompare";

export default class Graph3dPlugin extends Plugin {
	_resolvedCache: ResolvedLinkCache;

	// States
	public settingsState: State<GraphSettings>;
	public openFileState: State<string | undefined> = new State(undefined);
	private cacheIsReady: State<boolean> = new State(
		this.app.metadataCache.resolvedLinks !== undefined
	);

	// Other properties
	public globalGraph: Graph;
	public theme: ObsidianTheme;
	// Graphs that are waiting for cache to be ready
	private queuedGraphs: Graph3dView[] = [];
	private callbackUnregisterHandles: (() => void)[] = [];

	async onload() {
		// LLM-Wiki layer: register the view type synchronously FIRST —
		// without this, Obsidian cannot restore saved graph tabs after
		// a restart and they show up as orphaned "extension inactive".
		this.registerView(
			"3d_graph_view",
			(leaf) => new Graph3dView(this, leaf, false)
		);
		await this.init();
		this.addRibbonIcon("glasses", "3D Graph", this.openGlobalGraph);
		this.addCommand({
			id: "open-3d-graph-global",
			name: "Open Global 3D Graph",
			callback: this.openGlobalGraph,
		});

		this.addCommand({
			id: "open-3d-graph-local",
			name: "Open Local 3D Graph",
			callback: this.openLocalGraph,
		});

		this.addCommand({
			id: "toggle-2d-3d-graph",
			name: t("commands.toggle2d3d"),
			callback: () => {
				const leaf =
					this.app.workspace.getLeavesOfType("3d_graph_view")[0];
				if (leaf) {
					(leaf.view as Graph3dView).toggleMode();
				} else {
					this.openGlobalGraph();
				}
			},
		});

		this.addCommand({
			id: "fit-graph-view",
			name: t("commands.fitGraph"),
			callback: () => {
				const leaf =
					this.app.workspace.getLeavesOfType("3d_graph_view")[0];
				if (leaf) {
					(leaf.view as Graph3dView).fitGraph();
				} else {
					this.openGlobalGraph();
				}
			},
		});
	}

	private async init() {
		await this.initStates();
		this.initListeners();
	}

	private async initStates() {
		const settings = await this.loadSettings();
		this.settingsState = new State<GraphSettings>(settings);
		this.theme = new ObsidianTheme(this.app.workspace.containerEl);
		this.cacheIsReady.value =
			this.app.metadataCache.resolvedLinks !== undefined;
		this.onGraphCacheChanged();
	}

	private initListeners() {
		this.callbackUnregisterHandles.push(
			// save settings on change
			this.settingsState.onChange(() => this.saveSettings())
		);

		// internal event to reset settings to default
		EventBus.on("do-reset-settings", this.onDoResetSettings);

		// show open local graph button in file menu
		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, file) => {
				if (!file) return;
				menu.addItem((item) => {
					item.setTitle("Open in local 3D Graph")
						.setIcon("glasses")
						.onClick(() => this.openLocalGraph());
				});
			})
		);

		// when a file gets opened, update the open file state
		this.registerEvent(
			this.app.workspace.on("file-open", (file) => {
				if (file) this.openFileState.value = file.path;
			})
		);

		this.callbackUnregisterHandles.push(
			// when the cache is ready, open the queued graphs
			this.cacheIsReady.onChange((isReady) => {
				if (isReady) {
					this.openQueuedGraphs();
				}
			})
		);

		// all files are resolved, so the cache is ready:
		this.app.metadataCache.on(
			"resolved",
			this.onGraphCacheReady.bind(this)
		);
		// the cache changed:
		this.app.metadataCache.on(
			"resolve",
			this.onGraphCacheChanged.bind(this)
		);
	}

	// opens all queued graphs (graphs get queued if cache isnt ready yet)
	private openQueuedGraphs() {
		this.queuedGraphs.forEach((view) => view.showGraph());
		this.queuedGraphs = [];
	}

	private onGraphCacheReady = () => {
		console.log("Graph cache is ready");
		this.cacheIsReady.value = true;
		this.onGraphCacheChanged();
	};

	private onGraphCacheChanged = () => {
		// check if the cache actually updated
		// Obsidian API sends a lot of (for this plugin) unnecessary stuff
		// with the resolve event
		if (
			this.cacheIsReady.value &&
			!shallowCompare(
				this._resolvedCache,
				this.app.metadataCache.resolvedLinks
			)
		) {
			this._resolvedCache = structuredClone(
				this.app.metadataCache.resolvedLinks
			);
			this.globalGraph = Graph.createFromApp(this.app);
			// LLM-Wiki layer: notify open graphs (upstream never fired
			// this, so views created before the cache resolved kept an
			// empty/linkless graph forever)
			EventBus.trigger("graph-changed");
		} else {
			console.log(
				"changed but ",
				this.cacheIsReady.value,
				" and ",
				shallowCompare(
					this._resolvedCache,
					this.app.metadataCache.resolvedLinks
				)
			);
		}
	};

	private onDoResetSettings = () => {
		this.settingsState.value.reset();
		EventBus.trigger("did-reset-settings");
	};

	// Opens a local graph view in a new leaf
	private openLocalGraph = () => {
		const newFilePath = this.app.workspace.getActiveFile()?.path;

		if (newFilePath) {
			this.openFileState.value = newFilePath;
			this.openGraph(true);
		} else {
			new Notice("No file is currently open");
		}
	};

	// Opens a global graph view in the current leaf
	private openGlobalGraph = () => {
		this.openGraph(false);
	};

	// Show a graph view now (cache ready) or queue it until it is.
	// Used by restored views (registerView factory) after a restart.
	public enqueueGraph(view: Graph3dView) {
		if (this.cacheIsReady.value) {
			view.showGraph();
		} else {
			this.queuedGraphs.push(view);
		}
	}

	// Open a global or local graph
	private openGraph = (isLocalGraph: boolean) => {
		const leaf = this.app.workspace.getLeaf(isLocalGraph ? "split" : false);
		const graphView = new Graph3dView(this, leaf, isLocalGraph);
		leaf.open(graphView);
		if (this.cacheIsReady.value) {
			graphView.showGraph();
		} else {
			this.queuedGraphs.push(graphView);
		}
	};

	private async loadSettings(): Promise<GraphSettings> {
		const loadedData = await this.loadData(),
			settings = GraphSettings.fromStore(loadedData);
		return settings;
	}

	async saveSettings() {
		console.log(
			"saveSettings:",
			this.settingsState.getRawValue().toObject()
		);
		await this.saveData(this.settingsState.getRawValue().toObject());
	}

	onunload() {
		super.onunload();
		this.callbackUnregisterHandles.forEach((handle) => handle());
		EventBus.off("do-reset-settings", this.onDoResetSettings);
	}

	public getSettings(): GraphSettings {
		return this.settingsState.value;
	}
}
