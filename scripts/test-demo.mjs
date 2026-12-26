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

test("a fresh demo matches visibility and AI paths using the plugin's group rules", async (t) => {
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
	const settings = GraphSettings.fromStore(JSON.parse(readFileSync(data, "utf8")));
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

test("demo links resolve and each group has visible examples beyond brand icons", () => {
	const paths = readdirSync(demo, { recursive: true }).filter(p => p.endsWith(".md"));
	const names = new Set(paths.map(p => p.split("/").pop().slice(0, -3)));
	assert.equal(names.size, paths.length, "ambiguous demo note names");
	for (const path of paths) {
		const text = readFileSync(join(demo, path), "utf8");
		for (const [, target] of text.matchAll(/\[\[([^\]|#]+)/g)) {
			assert.ok(names.has(target), `${path} → ${target}`);
		}
	}
	for (const folder of ["wiki/mensch/privat/", "wiki/mensch/public/", "wiki/ai/concepts/"]) {
		const examples = paths.filter(p => p.startsWith(folder) && !p.includes("/agent-skills/")
			&& !/^agent:/m.test(readFileSync(join(demo, p), "utf8")));
		assert.ok(examples.length >= 2, `not enough visible examples in ${folder}`);
	}
});
