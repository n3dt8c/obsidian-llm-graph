import ForceGraph3D, { ForceGraph3DInstance } from "3d-force-graph";
import type { FileSystemAdapter } from "obsidian";
import { readFileSync } from "fs";
import { join } from "path";
import { Graph2d } from "./Graph2d";
import Node from "../../graph/Node";
import Link from "../../graph/Link";
import { StateChange } from "../../util/State";
import Graph3dPlugin from "../../main";
import Graph from "../../graph/Graph";
import { NodeGroup } from "../../settings/categories/GroupSettings";
import { rgba } from "polished";
import EventBus from "../../util/EventBus";

// Adapted from https://github.com/vasturiano/3d-force-graph/blob/master/example/highlight/index.html
// D3.js 3D Force Graph

export class ForceGraph {
	private instance: ForceGraph3DInstance;
	private readonly rootHtmlElement: HTMLElement;

	private readonly highlightedNodes: Set<string> = new Set();
	private readonly highlightedLinks: Set<Link> = new Set();
	hoveredNode: Node | null;

	// LLM-Wiki layer: real flat 2D mode (own canvas renderer modelled on
	// Obsidian's native graph view) toggled by the view's 2D/3D button.
	// The 3D instance is hidden/paused while 2D is active.
	mode: "3d" | "2d" = "3d";
	private graph2d: Graph2d | null = null;
	private readonly assetUrlCache = new Map<string, string | undefined>();
	public onNodeClick2d?: (node: Node, event: MouseEvent) => void;

	private readonly isLocalGraph: boolean;
	private graph: Graph;
	private readonly plugin: Graph3dPlugin;

	constructor(
		plugin: Graph3dPlugin,
		rootHtmlElement: HTMLElement,
		isLocalGraph: boolean
	) {
		this.rootHtmlElement = rootHtmlElement;
		this.isLocalGraph = isLocalGraph;
		this.plugin = plugin;

		console.log("ForceGraph constructor", rootHtmlElement);

		this.createGraph();
		this.initListeners();
		// LLM-Wiki layer: always open in flat 2D first (like Obsidian's
		// native graph); the 2D/3D button switches to the full 3D view
		this.toggleMode();
	}

	private initListeners() {
		this.plugin.settingsState.onChange(this.onSettingsStateChanged);
		if (this.isLocalGraph)
			this.plugin.openFileState.onChange(this.refreshGraphData);
		EventBus.on("graph-changed", this.refreshGraphData);
	}

	private createGraph() {
		this.createInstance();
		this.createNodes();
		this.createLinks();
	}

	private createInstance() {
		const [width, height] = [
			this.rootHtmlElement.innerWidth,
			this.rootHtmlElement.innerHeight,
		];
		this.instance = ForceGraph3D()(this.rootHtmlElement)
			// pre-tick the layout synchronously: we pause the 3D engine
			// right away (2D is the default view), so without warmup the
			// nodes would still sit in one heap when switching to 3D
			.warmupTicks(200)
			.graphData(this.getGraphData())
			.nodeLabel(
				(node: Node) => `<div class="node-label">${node.name}</div>`
			)
			.nodeRelSize(this.plugin.getSettings().display.nodeSize)
			.backgroundColor(rgba(0, 0, 0, 0.0))
			.width(width)
			.height(height);
	}

	// LLM-Wiki layer: dynamic 3D node size by connection count (degree).
	// The lib sizes spheres as cbrt(nodeVal) * nodeRelSize, so we feed
	// nodeVal = factor^3 with factor from the same degree curve as the
	// 2D renderer (Graph2d.setData: min(15, 2 + deg^0.6 * 1.4)),
	// normalized so a deg-4 node keeps factor ~1; the Node editor's
	// per-note multiplier (nodeSizes) applies on top, like in 2D.
	private nodeValFor = (node: Node): number => {
		const deg = node.links?.length ?? 0;
		const r = Math.min(15, 2 + Math.pow(deg, 0.6) * 1.4);
		const perNode = this.plugin.getSettings().nodeSizes?.[node.path] ?? 1;
		const f = Math.max(0.2, (r / 5.2) * perNode);
		return f * f * f;
	};

	private getGraphData = (): Graph => {
		if (this.isLocalGraph && this.plugin.openFileState.value) {
			this.graph = this.plugin.globalGraph
				.clone()
				.getLocalGraph(this.plugin.openFileState.value);
			console.log(this.graph);
		} else {
			this.graph = this.plugin.globalGraph.clone();
		}

		return this.graph;
	};

	private refreshGraphData = () => {
		this.instance.graphData(this.getGraphData());
		if (this.mode === "2d") this.graph2d?.setData(this.graph);
	};

	// LLM-Wiki layer: which badge does a node show in 2D?
	// Priority: manual picker emoji > `agent:` frontmatter (brand logo
	// asset, else emoji from the registry) > generic robot for the
	// agent folders. Registry: settings.agentAssets overrides these
	// defaults; asset paths are relative to the fork's assets/ folder
	// (sibling repo ../obsidian-llm-graph/assets/, see assetDataUrl).
	private static readonly DEFAULT_AGENT_ASSETS: Record<string, string> = {
		"claude-code": "agents/claude.svg",
		claude: "agents/claude.svg",
		anthropic: "agents/anthropic.svg",
		codex: "agents/openai.svg",
		openai: "agents/openai.svg",
		chatgpt: "agents/openai.svg",
		copilot: "agents/githubcopilot.svg",
		"github-copilot": "agents/githubcopilot.svg",
		opencode: "agents/opencode.svg",
		gemini: "agents/gemini.svg",
	};

	private static readonly DEFAULT_AGENT_EMOJI: Record<string, string> = {
		"claude-code": "🧠",
		claude: "🧠",
		anthropic: "🧠",
		codex: "⌨️",
		openai: "⌨️",
		chatgpt: "💬",
		copilot: "🪶",
		"github-copilot": "🪶",
		opencode: "🧑‍💻",
		gemini: "✨",
	};

	// Resolve an asset path (relative to this repo's assets/ folder,
	// sibling of the vault: ../obsidian-llm-graph/assets/...) to a data
	// URL the 2D canvas can load. Falls back to a vault copy under
	// raw/assets/ if the sibling repo is absent. Results are cached.
	private assetDataUrl(assetPath: string): string | undefined {
		const rel = assetPath.replace(/^raw\/assets\//, "");
		if (this.assetUrlCache.has(rel)) return this.assetUrlCache.get(rel);
		let url: string | undefined;
		try {
			const base = (
				this.plugin.app.vault.adapter as FileSystemAdapter
			).getBasePath();
			// Resolution order: sibling fork repo next to the vault
			// (../llm-3d-graph/assets, legacy name kept as fallback), then a vault nested inside
			// the fork repo itself (../../assets, e.g. _template/demo-vault
			// in this repo), then ../assets.
			const candidates = [
				join(base, "..", "obsidian-llm-graph", "assets", rel),
				join(base, "..", "llm-3d-graph", "assets", rel),
				join(base, "..", "obsidian-3d-graph", "assets", rel),
				join(base, "..", "..", "assets", rel),
				join(base, "..", "assets", rel),
			];
			for (const abs of candidates) {
				try {
					url =
						"data:image/svg+xml;base64," +
						readFileSync(abs).toString("base64");
					break;
				} catch {
					// try next candidate
				}
			}
		} catch {
			// no filesystem base path — try the vault runtime copy below
		}
		if (!url) {
			try {
				url =
					this.plugin.app.vault.adapter.getResourcePath(
						`raw/assets/${rel}`
					);
			} catch {
				url = undefined;
			}
		}
		this.assetUrlCache.set(rel, url);
		return url;
	}

	private resolveBadge(node: Node): {
		emoji?: string;
		assetUrl?: string;
		replace?: boolean;
	} {
		const manual = this.plugin.getSettings().nodeIcons?.[node.path];
		if (manual) return { emoji: manual };

		// specific agent from frontmatter (`agent: claude-code` or a list)
		const file = this.plugin.app.vault
			.getFiles()
			.find((f) => f.path === node.path);
		const fmAgent = file
			? this.plugin.app.metadataCache.getFileCache(file)?.frontmatter
					?.agent
			: undefined;
		const agentKey = Array.isArray(fmAgent) ? fmAgent[0] : fmAgent;
		if (typeof agentKey === "string" && agentKey) {
			const key = agentKey.toLowerCase();
			const registry = {
				...ForceGraph.DEFAULT_AGENT_ASSETS,
				...this.plugin.getSettings().agentAssets,
			};
			const assetPath = registry[key];
			if (assetPath) {
				return {
					assetUrl: this.assetDataUrl(assetPath),
					emoji: ForceGraph.DEFAULT_AGENT_EMOJI[key],
					replace: true,
				};
			}
			const emoji = ForceGraph.DEFAULT_AGENT_EMOJI[key];
			if (emoji) return { emoji, replace: true };
		}

		// MY custom agents (personal setup): identity files + the MCP
		// status page get the shades-robot brand asset, instantly
		// distinguishable from generic agents (🤖 stays for those)
		if (
			node.path === "AGENTS.md" ||
			node.path === "SCHEMA.md" ||
			node.path === "wiki/mensch/privat/mcp-befund.md"
		) {
			return {
				assetUrl: this.assetDataUrl("agents/custom-robo-shades.svg"),
				emoji: "🤖",
				replace: true,
			};
		}

		// universal human (the user) by folder, two variants: public =
		// green person with OPEN lock, privat = orange person with
		// CLOSED lock — same pictogram, visibility readable at a glance
		if (node.path.startsWith("wiki/mensch/public/")) {
			return {
				assetUrl: this.assetDataUrl("person/person-public.svg"),
				emoji: "👤",
				replace: true,
			};
		}
		if (node.path.startsWith("wiki/mensch/privat/")) {
			return {
				assetUrl: this.assetDataUrl("person/person-privat.svg"),
				emoji: "👤",
				replace: true,
			};
		}

		// skills (abilities of an agent): dedicated brand asset — robot
		// wearing a graduation cap, so "agent + knowledge/skills" reads
		// at a glance and differs from the generic agent robot
		if (
			node.path.startsWith(
				"wiki/ai/concepts/artificial-intelligence/agent-skills/"
			)
		) {
			return {
				assetUrl: this.assetDataUrl("skills/skill-cap.svg"),
				emoji: "🎓",
				replace: true,
			};
		}

		// generic agent knowledge by folder
		if (
			node.path.startsWith(
				"wiki/ai/concepts/artificial-intelligence/agenten-instruktionen/"
			) ||
			node.path.startsWith(
				"wiki/ai/concepts/artificial-intelligence/agent-skills/"
			) ||
			node.path ===
				"wiki/ai/concepts/artificial-intelligence/agenten.md"
		) {
			return { emoji: "🤖", replace: true };
		}
		return {};
	}

	private ensureGraph2d(): Graph2d {
		if (!this.graph2d) {
			this.graph2d = new Graph2d(this.rootHtmlElement, {
				nodeSize: () => this.plugin.getSettings().display.nodeSize,
				linkThickness: () =>
					this.plugin.getSettings().display.linkThickness,
				nodeScaleFor: (node) =>
					this.plugin.getSettings().nodeSizes?.[node.path] ?? 1,
				colorFor: (node) => this.getNodeColor(node),
				linkColor: (link) =>
					this.isHighlightedLink(link)
						? this.plugin.theme.textAccent
						: this.plugin.theme.textMuted,
				labelColor: () => this.plugin.theme.textNormal,
				showNode: (node) => this.doShowNode(node),
				showLink: (link) => this.doShowLink(link),
				onHover: (node) => this.onNodeHover(node),
				onClick: (node, event) => this.onNodeClick2d?.(node, event),
				isHighlightedNode: (node) => this.isHighlightedNode(node),
				isHighlightedLink: (link) => this.isHighlightedLink(link),
				getBadge: (node) => this.resolveBadge(node),
				setNodeIcon: (node, emoji) => {
					// mutating the proxied settings record triggers the
					// plugin's onChange -> saveSettings() persistence
					const icons = this.plugin.getSettings().nodeIcons;
					if (emoji) icons[node.path] = emoji;
					else delete icons[node.path];
				},
			});
		}
		return this.graph2d;
	}

	// Fit the 3D camera to the LINKED cluster only: zoomToFit's bbox
	// otherwise includes far-scattered orphans, shrinking the real
	// cluster to a speck in a large vault; the 2D
	// fitView uses the same linked-pool idea with percentiles).
	private fitCamera3d() {
		this.instance.zoomToFit(400, 40, (node) => {
			const n = node as Node;
			return (n.links?.length ?? 0) > 0 && this.doShowNode(n);
		});
	}

	// Fit the current view to the graph (command palette): 2D fits the
	// linked cluster, 3D fits the linked cluster's bounding box.
	public fitView() {
		if (this.mode === "2d") {
			this.graph2d?.fitView();
			this.graph2d?.draw();
		} else {
			this.fitCamera3d();
		}
	}

	public toggleMode(): "3d" | "2d" {
		this.mode = this.mode === "3d" ? "2d" : "3d";
		const wrap = this.instance.renderer().domElement
			.parentElement as HTMLElement | null;
		if (this.mode === "2d") {
			this.instance.pauseAnimation();
			if (wrap) wrap.style.display = "none";
			const g2d = this.ensureGraph2d();
			g2d.resize();
			g2d.setData(this.getGraphData());
		} else {
			this.graph2d?.destroy();
			this.graph2d = null;
			if (wrap) wrap.style.display = "";
			// Re-sync dimensions + data (2D toggles replaced this.graph
			// with fresh clones), restart the engine, then frame the
			// whole scene — without this the camera stays wherever the
			// paused initial state left it (tiny heap / inside spheres).
			this.updateDimensions();
			this.instance.graphData(this.getGraphData());
			this.instance.resumeAnimation();
			this.instance.refresh();
			// Frame the scene twice: immediately-ish, and again after the
			// layout had time to settle. In large vaults the first fit
			// (150ms) catches pre-settle positions and the cluster ends
			// up tiny in a far-away camera (demo-sized graphs settle
			// fast enough to mask this). Any user interaction in between
			// cancels the late fit.
			let cancelled = false;
			const cancel = () => {
				cancelled = true;
			};
			wrap?.addEventListener("pointerdown", cancel, { once: true });
			window.setTimeout(() => {
				if (!cancelled) this.fitCamera3d();
			}, 150);
			window.setTimeout(() => {
				if (!cancelled) this.fitCamera3d();
				wrap?.removeEventListener("pointerdown", cancel);
			}, 700);
		}
		return this.mode;
	}

	public destroy2d() {
		this.graph2d?.destroy();
		this.graph2d = null;
	}

	private onSettingsStateChanged = (data: StateChange) => {
		// Node-editor records (badges / node colors / agent assets) are
		// resolved into the graph data on rebuild — badges are cached on
		// the sim nodes — so a plain refresh/draw would keep showing the
		// stale badge/color. Rebuild the graph data for those changes.
		const changePath = `${data.currentPath ?? ""} ${data.jsonPointer ?? ""}`;
		if (/nodeIcons|agentAssets|nodeColors|nodeSizes|filters/.test(changePath)) {
			this.refreshGraphData();
		}
		if (data.currentPath === "display.nodeSize") {
			this.instance.nodeRelSize(data.newValue);
		} else if (data.currentPath === "display.linkWidth") {
			this.instance.linkWidth(data.newValue);
		} else if (data.currentPath === "display.particleSize") {
			this.instance.linkDirectionalParticleWidth(
				this.plugin.getSettings().display.particleSize
			);
		}

		this.instance.refresh(); // other settings only need a refresh
		this.graph2d?.draw();
	};

	public updateDimensions() {
		const [width, height] = [
			this.rootHtmlElement.offsetWidth,
			this.rootHtmlElement.offsetHeight,
		];
		this.setDimensions(width, height);
	}

	public setDimensions(width: number, height: number) {
		this.instance.width(width);
		this.instance.height(height);
		this.graph2d?.resize();
	}

	private createNodes = () => {
		this.instance
			.nodeVal(this.nodeValFor)
			.nodeColor((node: Node) => this.getNodeColor(node))
			.nodeVisibility(this.doShowNode)
			.onNodeHover(this.onNodeHover)
			.onNodeDrag((node: Node) => {
				if (this.mode === "2d")
					(node as Node & { z?: number }).z = 0;
			});
	};

	private getNodeColor = (node: Node): string => {
		if (this.isHighlightedNode(node)) {
			// Node is highlighted
			return node === this.hoveredNode
				? this.plugin.theme.interactiveAccentHover
				: this.plugin.theme.textAccent;
		} else {
			// per-node color override (Node editor section) wins over groups
			const override = this.plugin.getSettings().nodeColors?.[node.path];
			if (override) return override;
			let color = this.plugin.theme.textMuted;
			this.plugin.getSettings().groups.groups.forEach((group) => {
				// multiple groups -> last match wins
				if (NodeGroup.matches(group.query, node)) color = group.color;
			});
			return color;
		}
	};

	private doShowNode = (node: Node) => {
		return (
			(this.plugin.getSettings().filters.doShowOrphans ||
			node.links.length > 0) &&
			(this.plugin.getSettings().filters.doShowAttachments ||
			!node.isAttachment)
		);
	};

	private doShowLink = (link: Link) => {
		return this.plugin.getSettings().filters.doShowAttachments || !link.linksAnAttachment
	}

	private onNodeHover = (node: Node | null) => {
		if (
			(!node && !this.highlightedNodes.size) ||
			(node && this.hoveredNode === node)
		)
			return;

		this.clearHighlights();

		if (node) {
			this.highlightedNodes.add(node.id);
			node.neighbors.forEach((neighbor) =>
				this.highlightedNodes.add(neighbor.id)
			);
			const nodeLinks = this.graph.getLinksWithNode(node.id);

			if (nodeLinks)
				nodeLinks.forEach((link) => this.highlightedLinks.add(link));
		}
		this.hoveredNode = node ?? null;
		this.updateHighlight();
	};

	private isHighlightedLink = (link: Link): boolean => {
		return this.highlightedLinks.has(link);
	};

	private isHighlightedNode = (node: Node): boolean => {
		return this.highlightedNodes.has(node.id);
	};

	private createLinks = () => {
		this.instance
			.linkWidth((link: Link) =>
				this.isHighlightedLink(link)
					? this.plugin.getSettings().display.linkThickness * 1.5
					: this.plugin.getSettings().display.linkThickness
			)
			.linkDirectionalParticles((link: Link) =>
				this.isHighlightedLink(link)
					? this.plugin.getSettings().display.particleCount
					: 0
			)
			.linkDirectionalParticleWidth(
				this.plugin.getSettings().display.particleSize
			)
			.linkVisibility(this.doShowLink)
			.onLinkHover(this.onLinkHover)
			.linkColor((link: Link) =>
				this.isHighlightedLink(link)
					? this.plugin.theme.textAccent
					: this.plugin.theme.textMuted
			);
	};

	private onLinkHover = (link: Link | null) => {
		this.clearHighlights();

		if (link) {
			this.highlightedLinks.add(link);
			this.highlightedNodes.add(link.source);
			this.highlightedNodes.add(link.target);
		}
		this.updateHighlight();
	};

	private clearHighlights = () => {
		this.highlightedNodes.clear();
		this.highlightedLinks.clear();
	};

	private updateHighlight() {
		// trigger update of highlighted objects in scene
		this.instance
			.nodeColor(this.instance.nodeColor())
			.linkColor(this.instance.linkColor())
			.linkDirectionalParticles(this.instance.linkDirectionalParticles());
	}

	getInstance(): ForceGraph3DInstance {
		return this.instance;
	}
}
