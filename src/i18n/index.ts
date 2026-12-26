import { moment } from "obsidian";
import en from "./locales/en.json";
import de from "./locales/de.json";

// Minimal i18n for this plugin's own strings (settings panel, node
// editor, commands). Language follows Obsidian's UI locale
// (moment.locale()); unknown locales fall back to English. Upstream
// strings outside our layer stay as they are.
const locales: Record<string, Record<string, string>> = {
	en: en as Record<string, string>,
	de: de as Record<string, string>,
};

export function getLocale(): string {
	try {
		return (moment.locale() || "en").split("-")[0];
	} catch {
		return "en";
	}
}

export function t(
	key: string,
	vars?: Record<string, string | number>
): string {
	let text = locales[getLocale()]?.[key] ?? locales.en[key] ?? key;
	if (vars) {
		for (const [name, value] of Object.entries(vars)) {
			text = text.replace(`{${name}}`, String(value));
		}
	}
	return text;
}
