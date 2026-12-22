import { oneOf } from "@earendil-works/pi-roam/v1";
import { themesPlugin } from "./plugin.ts";

export const palettes = ["default", "flexoki", "iris", "ember", "leftovers", "bolis"] as const;
type PaletteId = (typeof palettes)[number];

export const Palette = themesPlugin.preference<PaletteId>("palette", {
	version: 1,
	schema: oneOf(...palettes),
	default: "default",
});

export const cacheKey = themesPlugin.id("remembered-palette");
