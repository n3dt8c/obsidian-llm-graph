import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { buildSync } from "esbuild";

const demo = "_template/demo-vault";
const preset = "_template/demo-settings.json";
const plugin = ".obsidian/plugins/obsidian-llm-graph";

// Exercise the installer in a disposable checkout, never in the open vault.
function fixture(t) {
	const cwd = mkdtempSync(join(tmpdir(), "graph demo "));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	mkdirSync(join(cwd, demo), { recursive: true });
	for (const file of ["main.js", "manifest.json", "styles.css"]) {
		writeFileSync(join(cwd, file), "build artifact");
	}
	if (existsSync(preset)) copyFileSync(preset, join(cwd, preset));
	return {
		cwd,
		install(vault) {
			execFileSync(resolve("scripts/copy_to_vault.sh"), [vault], { cwd });
			return join(cwd, vault, plugin, "data.json");
		},
	};
}

async function loadDemo(t) {
	const { cwd, install } = fixture(t);
	const data = install(demo);
	assert.ok(existsSync(data), "missing initial demo settings");
	const outfile = join(cwd, "settings.mjs");
	buildSync({
		stdin: {
			contents: `export { default as GraphSettings } from "./src/settings/GraphSettings";
				export { NodeGroup } from "./src/settings/categories/GroupSettings";`,
			resolveDir: process.cwd(),
		},
		bundle: true, format: "esm", outfile,
	});
	const { GraphSettings, NodeGroup } = await import(outfile);
	return { settings: GraphSettings.fromStore(JSON.parse(readFileSync(data, "utf8"))), NodeGroup };
}

test("a fresh demo matches visibility and AI paths using the plugin's group rules", async (t) => {
	const { settings, NodeGroup } = await loadDemo(t);
	assert.equal(settings.nodeIcons["Home.md"], "🧠");
	assert.deepEqual(settings.nodeColors, {});
	for (const [path, colors] of [
		["wiki/mensch/privat/Diary Entries.md", ["#F85149"]],
		["wiki/mensch/public/About Me.md", ["#3FB950"]],
		["wiki/ai/concepts/Embeddings.md", ["#38BDF8"]],
		["projects/Mobile App.md", []],
		["ideas/Travel Plans.md", []],
		["wiki/air/Weather.md", []],
	]) {
		const matches = settings.groups.groups.filter(group => NodeGroup.matches(group.query, { path, tags: [] }));
		assert.deepEqual(matches.map(group => group.color), colors, path);
	}
});

test("tagged custom agents take precedence over general AI, including new user notes", async (t) => {
	const { settings, NodeGroup } = await loadDemo(t);
	const color = (path, tags) => settings.groups.groups
		.filter(group => NodeGroup.matches(group.query, { path, tags })).at(-1)?.color;
	assert.equal(color("wiki/ai/My assistant.md", ["custom-agent"]), "#A371F7");
	assert.equal(color("wiki/ai/My assistant.md", ["agent"]), "#38BDF8");
	for (const path of ["AGENTS.md", "SCHEMA.md", "wiki/ai/agents/Agent Scout.md",
		"wiki/ai/agents/Agent Scribe.md", "wiki/ai/agents/Agent Atlas.md"]) {
		const text = readFileSync(join(demo, path), "utf8");
		const tags = [...text.matchAll(/^#([\w-]+)$/gm)].map(match => match[1]);
		assert.equal(color(path, tags), "#A371F7", path);
	}
	const scout = readFileSync(join(demo, "wiki/ai/agents/Agent Scout.md"), "utf8");
	const key = scout.match(/^agent: (\S+)$/m)?.[1];
	assert.equal(settings.agentAssets[key], "agents/custom-robo-shades.svg");
	assert.ok(existsSync(join("assets", settings.agentAssets[key])));
});

test("the installer preserves local changes and never seeds another vault", (t) => {
	const { cwd, install } = fixture(t);
	const other = "another folder/demo-vault";
	mkdirSync(join(cwd, other), { recursive: true });
	assert.equal(existsSync(install(other)), false);
	for (const vault of [demo, other]) {
		const data = install(vault);
		const edited = '{"nodeIcons":{"Home.md":"📌"}}\n';
		writeFileSync(data, edited);
		assert.equal(readFileSync(install(vault), "utf8"), edited);
	}
});

test("demo links resolve, all notes are browsable from Home and groups have visible examples", () => {
	const paths = readdirSync(demo, { recursive: true }).filter(p => p.endsWith(".md"));
	const names = new Set(paths.map(p => p.split("/").pop().slice(0, -3)));
	assert.equal(names.size, paths.length, "ambiguous demo note names");
	const links = new Map();
	for (const path of paths) {
		const text = readFileSync(join(demo, path), "utf8");
		const targets = [];
		for (const [, target] of text.matchAll(/\[\[([^\]|#]+)/g)) {
			assert.ok(names.has(target), `${path} → ${target}`);
			targets.push(target);
		}
		links.set(path.split("/").pop().slice(0, -3), targets);
	}
	const reachable = new Set(["Home"]);
	for (const note of reachable) {
		for (const target of links.get(note)) reachable.add(target);
	}
	assert.deepEqual([...names].filter(name => !reachable.has(name)), [], "unreachable from Home");
	for (const folder of ["wiki/mensch/privat/", "wiki/mensch/public/", "wiki/ai/concepts/"]) {
		const examples = paths.filter(p => p.startsWith(folder) && !p.includes("/agent-skills/")
			&& !/^agent:/m.test(readFileSync(join(demo, p), "utf8")));
		assert.ok(examples.length >= 2, `not enough visible examples in ${folder}`);
	}
});

test("gallery generator uses checked-in panels when ignored raw captures are absent", (t) => {
	const cwd = mkdtempSync(join(tmpdir(), "graph gallery "));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	mkdirSync(join(cwd, "scripts"), { recursive: true });
	mkdirSync(join(cwd, "docs/res"), { recursive: true });
	mkdirSync(join(cwd, "docs/en"), { recursive: true });
	mkdirSync(join(cwd, "docs/de"), { recursive: true });
	copyFileSync(resolve("scripts/generate-gallery.py"), join(cwd, "scripts/generate-gallery.py"));
	const panels = [
		"graph-demo-v9.png",
		"graph-demo-3d-v4.png",
		"graph-demo-groups-v1.png",
		"graph-demo-agents-v1.png",
	];
	for (const panel of panels) {
		copyFileSync(join("docs/res", panel), join(cwd, "docs/res", panel));
	}
	for (const readme of ["README.md", "docs/en/README.en.md", "docs/de/README.de.md"]) {
		writeFileSync(join(cwd, readme), panels.join("\n"));
	}
	const output = execFileSync("python3", ["scripts/generate-gallery.py"], {
		cwd,
		encoding: "utf8",
	});
	assert.match(output, /README references ok: True/);
});
