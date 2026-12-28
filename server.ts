import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { pluginFile } from "@earendil-works/chord/plugins";
import { contribute, defineFacet } from "@earendil-works/pi-roam/v1";
import { admitOwner, Http, type HttpRouteOptions, PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { FACES, FONT_PATH, FONT_PROPERTIES, Fonts, PALETTES, Palette, REMEMBERED, STYLES, Style } from "./look.ts";
import { InstalledFonts } from "./own.ts";
import { themesPlugin } from "./plugin.ts";

// Before the first paint: the look of the last visit, until the person's preferences arrive. Every page knows the
// plugin's fonts. The browser fetches each file only when it needs the face.
const head = `(() => {
	for (const { family, file, weight, style, range } of ${JSON.stringify(FACES)}) {
		document.fonts.add(new FontFace(family, 'url("${FONT_PATH}/' + file + '") format("woff2")', { display: "swap", weight, style, unicodeRange: range }));
	}
	try {
		const look = JSON.parse(localStorage.getItem(${JSON.stringify(REMEMBERED)}) ?? "{}");
		const root = document.documentElement;
		if (${JSON.stringify(STYLES)}.includes(look.style)) root.dataset.romanStyle = look.style;
		if (${JSON.stringify(PALETTES)}.includes(look.palette)) root.dataset.romanPalette = look.palette;
		for (const [role, property] of Object.entries(${JSON.stringify(FONT_PROPERTIES)}))
			if (typeof look[role] === "string") root.style.setProperty(property, look[role]);
	} catch { /* Storage may be unavailable, or hold anything. */ }
})();`;

const run = promisify(execFile);

/** The families fontconfig knows that can write English; none where there is no fontconfig (a Mac, Windows). */
async function installedFonts(): Promise<string[]> {
	try {
		const { stdout } = await run("fc-list", [":lang=en", "family"], { timeout: 5000, maxBuffer: 4_000_000 });
		// A family's names in several languages come comma-separated, the usual one first.
		const names = stdout.split("\n").map((line) => line.split(",")[0]?.trim() ?? "");
		return [...new Set(names)].filter((name) => name !== "").sort((a, b) => a.localeCompare(b));
	} catch {
		return [];
	}
}

export default defineFacet((host, self) => {
	self.contribute(Preferences, [Palette, Style, ...Object.values(Fonts)]);
	self.contribute(PageHeadScripts, { source: head, when: "always" });
	host.serve(InstalledFonts, () => ({ list: () => installedFonts() }), { admit: admitOwner });
	// Only the listed open fonts, not files from the machine's font collection.
	const routes: Record<string, HttpRouteOptions> = {};
	for (const { file } of FACES) {
		routes[`GET ${FONT_PATH}/${file}`] = {
			public: true,
			handler: async () => {
				const bytes = await readFile(pluginFile(`fonts/${file}`));
				return {
					kind: "bytes",
					mime: "font/woff2",
					size: bytes.length,
					inline: true,
					read: async (offset, length) => bytes.subarray(offset, offset + length),
					headers: { "Cache-Control": "public, max-age=31536000, immutable" },
				};
			},
		};
	}
	contribute(host, themesPlugin.id("fonts"), (fonts) => fonts.contribute(Http, { routes }));
});
