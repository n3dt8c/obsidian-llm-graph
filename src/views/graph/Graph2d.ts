import {
	forceSimulation,
	forceLink,
	forceManyBody,
	forceCenter,
	forceCollide,
	forceX,
	forceY,
	Simulation,
} from "d3";
import Node from "../../graph/Node";
import Link from "../../graph/Link";
import Graph from "../../graph/Graph";

// LLM-Wiki layer: flat 2D renderer modelled on Obsidian's native graph
// view — small filled dots sized by hub degree, thin links, name labels,
// drag nodes / pan / zoom / hover-highlight / click-to-open. Runs on its
// own simulation copies so the 3D graph data stays untouched.

interface SimNode {
	id: string;
	ref: Node;
	x: number;
	y: number;
	vx: number;
	vy: number;
	fx?: number | null;
	fy?: number | null;
	r: number;
	degree: number;
	// resolved once per data rebuild (drawing must stay allocation-free)
	badge?: NodeBadge;
}

interface SimLink {
	source: string | SimNode;
	target: string | SimNode;
	ref: Link;
}

export interface Graph2dCallbacks {
	// Display settings, read live on every draw so panel sliders apply
	// immediately in 2D (nodeSize 4 = neutral scale, linkThickness 5 =
	// neutral 1px in the mapping used below)
	nodeSize: () => number;
	linkThickness: () => number;
	// per-node radius multiplier from the Node editor (1 = unchanged)
	nodeScaleFor?: (node: Node) => number;
	colorFor: (node: Node) => string;
	linkColor: (link: Link) => string;
	labelColor: (node: Node) => string;
	showNode: (node: Node) => boolean;
	showLink: (link: Link) => boolean;
	onHover: (node: Node | null) => void;
	onClick: (node: Node, event: MouseEvent) => void;
	isHighlightedNode: (node: Node) => boolean;
	isHighlightedLink: (link: Link) => boolean;
	// LLM-Wiki layer: optional badge per node (bonus overlay) — either a
	// brand-logo image (assetUrl) or an emoji glyph
	getBadge: (node: Node) => NodeBadge;
	setNodeIcon: (node: Node, emoji: string | null) => void;
}

export interface NodeBadge {
	emoji?: string;
	assetUrl?: string;
	// asset/folder badges replace the node circle entirely (the asset
	// itself is the node); manual picker emojis stay as an overlay
	replace?: boolean;
}

const EMOJI_PRESETS = [
	"⭐", "🔥", "💡", "📌", "🧠", "🚀", "❤️", "👀",
	"⚠️", "🐛", "✅", "🎯", "🔒", "🌐", "📄", "💾",
];

const idOf = (v: string | SimNode | Node): string =>
	typeof v === "string" ? v : v.id;

export class Graph2d {
	private readonly canvas: HTMLCanvasElement;
	private readonly ctx: CanvasRenderingContext2D;
	private readonly callbacks: Graph2dCallbacks;
	private readonly abort = new AbortController();
	private sim: Simulation<SimNode, SimLink> | null = null;
	private nodes: SimNode[] = [];
	private links: SimLink[] = [];
	private byId = new Map<string, SimNode>();
	private scale = 1;
	private ox = 0;
	private oy = 0;
	private userTransformed = false;
	private hovered: SimNode | null = null;
	private dragging: SimNode | null = null;
	private panning = false;
	private downPos: { x: number; y: number } | null = null;
	private lastPos: { x: number; y: number } | null = null;
	private moved = false;
	private width = 0;
	private height = 0;
	private pickerEl: HTMLDivElement | null = null;
	private pickerNode: SimNode | null = null;
	private pickerCleanups: (() => void)[] = [];
	// pre-rasterized logo bitmaps (SVG re-rasterization per frame is
	// the main zoom/pan jank source — drawImage of a bitmap is cheap)
	private readonly rasterCache = new Map<string, HTMLCanvasElement>();
	private readonly rasterLoading = new Set<string>();

	constructor(container: HTMLElement, callbacks: Graph2dCallbacks) {
		this.callbacks = callbacks;
		this.canvas = container.createEl("canvas", {
			cls: "llm-graph-2d",
		});
		this.canvas.style.position = "absolute";
		this.canvas.style.inset = "0";
		this.canvas.style.zIndex = "1";
		this.ctx = this.canvas.getContext("2d") as CanvasRenderingContext2D;
		this.resize();
		this.attachListeners();
	}

	destroy() {
		this.closePicker();
		this.sim?.stop();
		this.abort.abort();
		this.canvas.remove();
	}

	// --- LLM-Wiki layer: emoji picker (hover "+" hint or right-click) ---
	private hintCenter(n: SimNode) {
		const p = this.toScreen(n.x, n.y);
		const r = this.screenRadius(n);
		return { x: p.x + r * 0.85, y: p.y - r * 0.85, r: 9 };
	}

	private hitHint(sx: number, sy: number): SimNode | null {
		if (!this.hovered) return null;
		const h = this.hintCenter(this.hovered);
		return Math.hypot(sx - h.x, sy - h.y) <= h.r + 3 ? this.hovered : null;
	}

	private closePicker() {
		this.pickerCleanups.forEach((fn) => fn());
		this.pickerCleanups = [];
		this.pickerEl?.remove();
		this.pickerEl = null;
		this.pickerNode = null;
	}

	private ensureRaster(url: string): HTMLCanvasElement | undefined {
		const cached = this.rasterCache.get(url);
		if (cached) return cached;
		if (this.rasterLoading.has(url)) return undefined;
		this.rasterLoading.add(url);
		const img = new Image();
		img.onload = () => {
			const S = 64;
			const c = document.createElement("canvas");
			c.width = S;
			c.height = S;
			const ictx = c.getContext("2d");
			if (ictx && img.naturalWidth > 0) {
				const s = Math.min(S / img.naturalWidth, S / img.naturalHeight);
				const w = img.naturalWidth * s;
				const h = img.naturalHeight * s;
				ictx.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
				this.rasterCache.set(url, c);
			}
			this.rasterLoading.delete(url);
			this.draw();
		};
		img.onerror = () => {
			this.rasterLoading.delete(url);
		};
		img.src = url;
		return undefined;
	}

	// keep the picker glued to its (possibly still moving) node
	private positionPicker() {
		if (!this.pickerEl || !this.pickerNode) return;
		const p = this.toScreen(this.pickerNode.x, this.pickerNode.y);
		this.pickerEl.style.left = `${Math.max(6, Math.min(p.x - 20, this.width - 250))}px`;
		this.pickerEl.style.top = `${Math.max(6, Math.min(p.y + 16, this.height - 215))}px`;
	}

	// Emoji picker popup anchored at the node (follows it while the
	// simulation moves). Presets or type/paste your own glyph — the
	// input is autofocused, so the OS emoji keyboard (Cmd+Ctrl+Space
	// on macOS, Win+. on Windows) and plain paste work inside it too.
	private openPicker(node: SimNode) {
		this.closePicker();
		this.pickerNode = node;
		const parent = this.canvas.parentElement;
		if (!parent) return;
		const picker = parent.createDiv({ cls: "llm-emoji-picker" });
		this.pickerEl = picker;
		this.positionPicker();

		const title = picker.createDiv({ cls: "llm-emoji-picker-title" });
		title.textContent = node.ref.name.replace(/\.md$/i, "");

		const applyAndClose = (emoji: string | null) => {
			this.callbacks.setNodeIcon(node.ref, emoji);
			this.closePicker();
			this.draw();
		};

		const grid = picker.createDiv({ cls: "llm-emoji-picker-grid" });
		for (const emoji of EMOJI_PRESETS) {
			const btn = grid.createEl("button", { cls: "llm-emoji-picker-btn" });
			btn.textContent = emoji;
			btn.addEventListener("click", () => applyAndClose(emoji));
		}

		const input = picker.createEl("input", {
			type: "text",
			placeholder: "eigenes Emoji…",
			cls: "llm-emoji-picker-input",
		});
		input.addEventListener("keydown", (e) => {
			if (e.key === "Enter") {
				const val = [...input.value.trim()].slice(0, 3).join("");
				if (val) applyAndClose(val);
			} else if (e.key === "Escape") {
				this.closePicker();
			}
		});
		const hint = picker.createDiv({ cls: "llm-emoji-picker-hint" });
		hint.textContent = "System: ⌘⌃+␣ (Mac) · Win+. (Win)";

		const row = picker.createDiv({ cls: "llm-emoji-picker-row" });
		const removeBtn = row.createEl("button", {
			text: "Entfernen",
			cls: "llm-emoji-picker-remove",
		});
		removeBtn.addEventListener("click", () => applyAndClose(null));
		const closeBtn = picker.createEl("button", {
			text: "✖",
			cls: "llm-emoji-picker-close clickable-icon",
		});
		closeBtn.addEventListener("click", () => this.closePicker());

		const onDocPointerDown = (e: PointerEvent) => {
			if (!picker.contains(e.target as HTMLElement)) this.closePicker();
		};
		document.addEventListener("pointerdown", onDocPointerDown, {
			capture: true,
		});
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") this.closePicker();
		};
		document.addEventListener("keydown", onKey, { capture: true });
		this.pickerCleanups = [
			() =>
				document.removeEventListener("pointerdown", onDocPointerDown, {
					capture: true,
				}),
			() =>
				document.removeEventListener("keydown", onKey, { capture: true }),
		];
		window.setTimeout(() => input.focus(), 0);
	}

	resize() {
		const parent = this.canvas.parentElement;
		if (!parent) return;
		const dpr = window.devicePixelRatio || 1;
		this.width = parent.clientWidth;
		this.height = parent.clientHeight;
		this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
		this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
		this.canvas.style.width = `${this.width}px`;
		this.canvas.style.height = `${this.height}px`;
		this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		this.scheduleFit();
		this.draw();
	}

	// Fit once the container has real dimensions. At construction
	// (especially on workspace restore) the leaf is often still
	// 0-sized or mid-layout, and no resize event is guaranteed to
	// follow — poll via rAF until the size is plausible, then fit.
	private fitPending = false;
	private scheduleFit() {
		if (this.fitPending || this.userTransformed || !this.nodes.length)
			return;
		this.fitPending = true;
		let frames = 0;
		const step = () => {
			if (!this.fitPending) return;
			if (this.userTransformed) {
				this.fitPending = false;
				return;
			}
			this.fitPending = false;
			if (this.width >= 400 && this.height >= 300) {
				this.fitView();
				this.draw();
				return;
			}
			if (++frames < 120) {
				this.fitPending = true;
				requestAnimationFrame(step);
			}
		};
		requestAnimationFrame(step);
	}

	setData(graph: Graph) {
		const prev = new Map(this.nodes.map((n) => [n.id, n]));
		const visible = graph.nodes.filter((n) =>
			this.callbacks.showNode(n)
		);
		const visibleIds = new Set(visible.map((n) => n.id));
		const degree = new Map<string, number>();
		const links: SimLink[] = [];
		for (const link of graph.links) {
			if (!this.callbacks.showLink(link)) continue;
			const s = idOf(link.source as string);
			const t = idOf(link.target as string);
			if (!visibleIds.has(s) || !visibleIds.has(t)) continue;
			links.push({ source: s, target: t, ref: link });
			degree.set(s, (degree.get(s) ?? 0) + 1);
			degree.set(t, (degree.get(t) ?? 0) + 1);
		}
		this.nodes = visible.map((node, i) => {
			const deg = degree.get(node.id) ?? 0;
			const p = prev.get(node.id);
			// phyllotaxis start positions (like d3-force init): coincident
			// points would never spread because all force deltas are zero
			const rad = 12 * Math.sqrt(i + 0.5);
			const ang = i * 2.39996;
			return {
				id: node.id,
				ref: node,
				x: p?.x ?? rad * Math.cos(ang),
				y: p?.y ?? rad * Math.sin(ang),
				vx: 0,
				vy: 0,
				// native-like sizing: tiny orphans, moderate mids, big hubs
				r: Math.min(15, 2 + Math.pow(deg, 0.6) * 1.4),
				degree: deg,
				// resolve once per rebuild, not per frame
				badge: this.callbacks.getBadge(node),
			};
		});
		this.byId = new Map(this.nodes.map((n) => [n.id, n]));
		this.links = links;

		const sim = forceSimulation<SimNode>(this.nodes)
			.force(
				"link",
				forceLink<SimNode, SimLink>(this.links)
					.id((d) => d.id)
					.distance(135)
					.strength(0.75)
			)
			.force("charge", forceManyBody<SimNode>().strength(-380))
			.force("center", forceCenter<SimNode>(0, 0).strength(0.1))
			// soft native-like centering so orphans don't fly off to infinity
			.force("x", forceX<SimNode>(0).strength(0.03))
			.force("y", forceY<SimNode>(0).strength(0.03))
			.force(
				"collide",
				forceCollide<SimNode>((d) => d.r + 5).strength(0.9)
			)
			.on("tick", () => this.draw());
		this.sim = sim;
		// settle synchronously so the first frame is already readable,
		// then re-heat so it keeps relaxing live instead of freezing
		for (let i = 0; i < 320; i++) sim.tick();
		sim.alpha(0.35).restart();
		this.scheduleFit();
		// refit once the layout has contracted after a (re)build
		window.setTimeout(() => {
			if (!this.userTransformed && this.nodes.length) {
				this.fitView();
				this.draw();
			}
		}, 1500);
		this.draw();
	}

	public fitView() {
		if (!this.nodes.length || !this.width || !this.height) return;
		const pad = 70;
		// fit on the linked cluster (orphans scattered far away would
		// shrink it to a speck); fall back to all nodes if too few links
		const linked = this.nodes.filter((n) => n.degree > 0);
		const pool = linked.length >= 10 ? linked : this.nodes;
		const sorted = (vals: number[]) => [...vals].sort((a, b) => a - b);
		const xs = sorted(pool.map((n) => n.x));
		const ys = sorted(pool.map((n) => n.y));
		const lo = (arr: number[], f: number) =>
			arr[Math.min(arr.length - 1, Math.floor(arr.length * f))];
		const minX = lo(xs, 0.02), maxX = lo(xs, 0.98);
		const minY = lo(ys, 0.02), maxY = lo(ys, 0.98);
		const w = Math.max(1, maxX - minX);
		const h = Math.max(1, maxY - minY);
		this.scale = Math.min(
			(this.width - pad * 2) / w,
			(this.height - pad * 2) / h
		);
		this.scale = Math.max(0.05, Math.min(this.scale, 2.5));
		this.ox = this.width / 2 - ((minX + maxX) / 2) * this.scale;
		this.oy = this.height / 2 - ((minY + maxY) / 2) * this.scale;
	}

	private toScreen(x: number, y: number) {
		return { x: x * this.scale + this.ox, y: y * this.scale + this.oy };
	}

	private toWorld(x: number, y: number) {
		return { x: (x - this.ox) / this.scale, y: (y - this.oy) / this.scale };
	}

	private screenRadius(n: SimNode) {
		// sub-linear zoom growth like the native graph (points don't
		// balloon when zooming in); display.nodeSize scales the whole
		// sizing (4 = neutral, matching the 3D view's nodeRelSize feel)
		const zoom = Math.min(1.6, Math.max(0.5, Math.pow(this.scale, 0.4)));
		const scale = Math.max(0.25, this.callbacks.nodeSize() / 4);
		const perNode = this.callbacks.nodeScaleFor?.(n.ref) ?? 1;
		return Math.max(
			1.5,
			Math.min(17 * scale * perNode, n.r * zoom * scale * perNode)
		);
	}

	private pick(sx: number, sy: number): SimNode | null {
		let best: SimNode | null = null;
		let bestDist = Infinity;
		for (const n of this.nodes) {
			const p = this.toScreen(n.x, n.y);
			const d = Math.hypot(p.x - sx, p.y - sy);
			if (d <= Math.max(this.screenRadius(n), 9) + 3 && d < bestDist) {
				best = n;
				bestDist = d;
			}
		}
		return best;
	}

	private attachListeners() {
		const opts: AddEventListenerOptions = {
			signal: this.abort.signal,
			passive: false,
		};
		const pos = (e: { clientX: number; clientY: number }) => {
			const r = this.canvas.getBoundingClientRect();
			return { x: e.clientX - r.left, y: e.clientY - r.top };
		};
		this.canvas.addEventListener(
			"pointerdown",
			(e) => {
				if (e.button !== 0) return; // right-click handled by contextmenu
				const p = pos(e);
				this.downPos = p;
				this.lastPos = p;
				this.moved = false;
				const hintHit = this.hitHint(p.x, p.y);
				if (hintHit) {
					e.preventDefault();
					if (e.altKey) {
						// Alt+click the "+" badge removes the node's emoji
						this.callbacks.setNodeIcon(hintHit.ref, null);
						this.draw();
					} else {
						this.openPicker(hintHit);
					}
					return;
				}
				this.closePicker();
				const hit = this.pick(p.x, p.y);
				if (hit) {
					this.dragging = hit;
					hit.fx = hit.x;
					hit.fy = hit.y;
					this.sim?.alphaTarget(0.25).restart();
				} else {
					this.panning = true;
				}
				this.canvas.setPointerCapture(e.pointerId);
				this.canvas.style.cursor = "grabbing";
			},
			opts
		);
		this.canvas.addEventListener(
			"pointermove",
			(e) => {
				const p = pos(e);
				if (this.downPos && this.lastPos) {
					if (
						Math.hypot(p.x - this.downPos.x, p.y - this.downPos.y) > 4
					)
						this.moved = true;
				}
				if (this.dragging) {
					const w = this.toWorld(p.x, p.y);
					this.dragging.fx = w.x;
					this.dragging.fy = w.y;
					this.draw();
					return;
				}
				if (this.panning && this.lastPos) {
					this.ox += p.x - this.lastPos.x;
					this.oy += p.y - this.lastPos.y;
					this.userTransformed = true;
					this.lastPos = p;
					this.draw();
					return;
				}
				this.lastPos = p;
				const hit = this.pick(p.x, p.y);
				if (hit !== this.hovered) {
					this.hovered = hit;
					this.callbacks.onHover(hit?.ref ?? null);
					this.canvas.style.cursor = hit ? "pointer" : "grab";
					this.draw();
				}
			},
			opts
		);
		const release = (e: PointerEvent) => {
			if (e.button !== 0) return;
			const wasDragging = this.dragging;
			if (wasDragging) {
				wasDragging.fx = null;
				wasDragging.fy = null;
				this.sim?.alphaTarget(0);
			}
			this.dragging = null;
			this.panning = false;
			this.canvas.style.cursor = this.hovered ? "pointer" : "grab";
			if (wasDragging && !this.moved) {
				this.callbacks.onClick(wasDragging.ref, e as unknown as MouseEvent);
			}
			this.downPos = null;
			this.lastPos = null;
		};
		this.canvas.addEventListener("pointerup", release, opts);
		this.canvas.addEventListener(
			"pointerleave",
			() => {
				if (!this.dragging && !this.panning && this.hovered) {
					this.hovered = null;
					this.callbacks.onHover(null);
					this.draw();
				}
			},
			opts
		);
		this.canvas.addEventListener(
			"wheel",
			(e) => {
				e.preventDefault();
				const p = pos(e);
				// smooth, magnitude-based zoom (trackpads fire many small
				// events; a fixed factor per event felt wild/jumpy)
				const raw = Math.exp(
					-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)
				);
				const factor = Math.max(0.8, Math.min(1.25, raw));
				// anchor the world point under the cursor:
				// newOffset = cursor - worldPoint * newScale
				const w = this.toWorld(p.x, p.y);
				this.scale = Math.max(0.08, Math.min(6, this.scale * factor));
				this.ox = p.x - w.x * this.scale;
				this.oy = p.y - w.y * this.scale;
				this.userTransformed = true;
				this.closePicker();
				this.draw();
			},
			opts
		);
		this.canvas.addEventListener(
			"contextmenu",
			(e) => {
				e.preventDefault();
				const p = pos(e);
				const hit = this.pick(p.x, p.y);
				if (!hit) return;
				if (e.altKey) {
					this.callbacks.setNodeIcon(hit.ref, null);
					this.draw();
				} else {
					this.openPicker(hit);
				}
			},
			opts
		);
		this.canvas.style.cursor = "grab";
		this.canvas.style.touchAction = "none";
	}

	draw() {
		const ctx = this.ctx;
		if (!ctx || !this.width) return;
		ctx.clearRect(0, 0, this.width, this.height);
		const anyHover = this.hovered !== null;

		// links
		for (const l of this.links) {
			const s = this.byId.get(idOf(l.source));
			const t = this.byId.get(idOf(l.target));
			if (!s || !t) continue;
			const hl = this.callbacks.isHighlightedLink(l.ref);
			if (anyHover && !hl) ctx.globalAlpha = 0.1;
			else ctx.globalAlpha = hl ? 0.95 : 0.38;
			ctx.strokeStyle = this.callbacks.linkColor(l.ref);
			// display.linkThickness (3D world units, default 5) mapped
			// to px: 5 -> 1px neutral, clamped to a readable range
			const linkPx = Math.min(
				2.5,
				Math.max(0.4, this.callbacks.linkThickness() / 5)
			);
			ctx.lineWidth = hl ? linkPx * 1.6 : linkPx;
			const a = this.toScreen(s.x, s.y);
			const b = this.toScreen(t.x, t.y);
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
		}

		// nodes: badges flagged `replace` ARE the node (asset image or
		// emoji centered instead of the circle — no double-circle look);
		// everything else is the usual colored dot
		for (const n of this.nodes) {
			const hl = this.callbacks.isHighlightedNode(n.ref);
			ctx.globalAlpha = anyHover && !hl ? 0.18 : 1;
			const r = this.screenRadius(n);
			const p = this.toScreen(n.x, n.y);
			const badge = n.badge;
			let drawn = false;
			if (badge?.replace && badge.assetUrl) {
				const raster = this.ensureRaster(badge.assetUrl);
				if (raster) {
					const boxW = Math.max(32, r * 2.3);
					const boxH = Math.max(32, r * 2.3);
					const s = Math.min(boxW / raster.width, boxH / raster.height);
					const w = raster.width * s;
					const h = raster.height * s;
					ctx.drawImage(raster, p.x - w / 2, p.y - h / 2, w, h);
					drawn = true;
				}
			}
			if (!drawn && badge?.replace && badge.emoji) {
				ctx.font = `${Math.max(17, r * 1.9)}px system-ui, sans-serif`;
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillText(badge.emoji, p.x, p.y + 1);
				drawn = true;
			}
			if (!drawn) {
				ctx.fillStyle = this.callbacks.colorFor(n.ref);
				ctx.beginPath();
				ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.textBaseline = "alphabetic";

		// manual emoji overlays float above their node as before
		ctx.textAlign = "center";
		ctx.textBaseline = "bottom";
		for (const n of this.nodes) {
			const badge = n.badge;
			if (!badge?.emoji || badge.replace) continue;
			const hl = this.callbacks.isHighlightedNode(n.ref);
			ctx.globalAlpha = anyHover && !hl ? 0.25 : 1;
			const r = this.screenRadius(n);
			const p = this.toScreen(n.x, n.y);
			ctx.font = `${Math.max(15, r * 1.15)}px system-ui, sans-serif`;
			ctx.fillText(badge.emoji, p.x, p.y - r - 1);
		}
		ctx.globalAlpha = 1;

		// hover hint: small "+" badge at the node's top-right corner;
		// clicking it (or right-clicking the node) opens the emoji picker
		if (this.hovered) {
			const h = this.hintCenter(this.hovered);
			ctx.globalAlpha = 0.95;
			ctx.fillStyle = "#ffffff";
			ctx.beginPath();
			ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#222222";
			ctx.font = "bold 12px system-ui, sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText("+", h.x, h.y + 0.5);
			ctx.globalAlpha = 1;
			ctx.textBaseline = "alphabetic";
		}

		// labels (native-like text fade: opacity grows with on-screen node
		// size, so at fit-zoom only hubs/hovered names are readable;
		// filename extension stripped like the native graph)
		ctx.font = "11px system-ui, sans-serif";
		ctx.textAlign = "center";
		for (const n of this.nodes) {
			const hl = this.callbacks.isHighlightedNode(n.ref);
			if (anyHover && !hl) continue;
			const r = this.screenRadius(n);
			const strong = n === this.hovered || hl;
			// readable floor: at fit-zoom most nodes are r<7, where the
			// old curve faded labels to near-invisible (test finding)
			const alpha = strong
				? 1
				: Math.max(0.5, Math.min(0.92, (r - 1.5) / 6));
			if (alpha < 0.06) continue;
			const p = this.toScreen(n.x, n.y);
			ctx.globalAlpha = alpha;
			// Label sits below what was actually drawn: replace-assets
			// are drawn in a box of max(32, r*2.3), replace-emojis at
			// ~r*1.9 — with the plain r+11 offset the text strikes
			// through the bottom of the icon for small nodes.
			let labelDy = r + 11;
			if (n.badge?.replace && n.badge.assetUrl) {
				labelDy = Math.max(32, r * 2.3) / 2 + 12;
			} else if (n.badge?.replace && n.badge.emoji) {
				labelDy = Math.max(14, r * 1.9) / 2 + 12;
			}
			const label = n.ref.name.replace(/\.md$/i, "");
			// dark halo so text stays readable over links/icons
			ctx.strokeStyle = "rgba(24, 24, 27, 0.9)";
			ctx.lineWidth = 3;
			ctx.strokeText(label, p.x, p.y + labelDy);
			ctx.fillStyle = this.callbacks.labelColor(n.ref);
			ctx.fillText(label, p.x, p.y + labelDy);
		}
		ctx.globalAlpha = 1;
		this.positionPicker();
	}
}
