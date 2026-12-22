import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { cacheKey, Palette, palettes } from "./palette.ts";

// Before first paint, use a known palette from the last visit until the person's preference arrives.
const custom = palettes.filter((id) => id !== Palette.default);
const paletteHead = `(() => {
	try {
		const id = localStorage.getItem(${JSON.stringify(cacheKey)});
		if (${JSON.stringify(custom)}.includes(id)) document.documentElement.dataset.romanPalette = id;
	} catch { /* Storage may be unavailable. */ }
})();`;

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [Palette]);
	self.contribute(PageHeadScripts, { source: paletteHead, when: "always" });
});
