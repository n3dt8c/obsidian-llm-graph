import { DisplaySettings } from "./categories/DisplaySettings";
import { FilterSettings } from "./categories/FilterSettings";
import { GroupSettings } from "./categories/GroupSettings";

export default class GraphSettings {
	filters: FilterSettings;
	groups: GroupSettings;
	display: DisplaySettings;
	// LLM-Wiki layer: per-file emoji badge shown on the node in 2D mode,
	// keyed by vault path. Persisted via toObject()/fromStore below.
	nodeIcons: Record<string, string> = {};
	// LLM-Wiki layer: agent key (from a page's `agent:` frontmatter) ->
	// brand-logo asset path (vault-relative). User-editable in data.json;
	// code defaults in ForceGraph apply when a key is missing here.
	agentAssets: Record<string, string> = {};
	// LLM-Wiki layer: per-file node color override (vault path -> hex),
	// wins over color-group matches. Edited in the "Node editor"
	// settings section; persisted like the fields above.
	nodeColors: Record<string, string> = {};
	// LLM-Wiki layer: per-file node size scale (vault path -> multiplier
	// on the computed radius, 2D renderer). Edited in the Node editor.
	nodeSizes: Record<string, number> = {};

	constructor(
		filterOptions: FilterSettings,
		groupOptions: GroupSettings,
		displayOptions: DisplaySettings,
		nodeIcons?: Record<string, string>,
		agentAssets?: Record<string, string>,
		nodeColors?: Record<string, string>,
		nodeSizes?: Record<string, number>
	) {
		this.filters = filterOptions;
		this.groups = groupOptions;
		this.display = displayOptions;
		this.nodeIcons = nodeIcons ?? {};
		this.agentAssets = agentAssets ?? {};
		this.nodeColors = nodeColors ?? {};
		this.nodeSizes = nodeSizes ?? {};
	}

	public static fromStore(store: any) {
		return new GraphSettings(
			FilterSettings.fromStore(store?.filters),
			GroupSettings.fromStore(store?.groups),
			DisplaySettings.fromStore(store?.display),
			store?.nodeIcons ?? {},
			store?.agentAssets ?? {},
			store?.nodeColors ?? {},
			store?.nodeSizes ?? {}
		);
	}

	public reset() {
		Object.assign(this.filters, new FilterSettings());
		Object.assign(this.groups, new GroupSettings());
		Object.assign(this.display, new DisplaySettings());
	}

	public toObject() {
		return {
			filters: this.filters.toObject(),
			groups: this.groups.toObject(),
			display: this.display.toObject(),
			nodeIcons: this.nodeIcons,
			agentAssets: this.agentAssets,
			nodeColors: this.nodeColors,
			nodeSizes: this.nodeSizes,
		};
	}
}
