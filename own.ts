import { arr, method, obj, Server, str } from "@earendil-works/pi-roam/v1";
import { themesPlugin } from "./plugin.ts";

/** The font families installed where Pi runs, for its owners: names to offer, which the page then tries for itself. */
export const InstalledFonts = themesPlugin.remote("installed-fonts", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: {},
	methods: { list: method(obj({}), arr(str())) },
});
