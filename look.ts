// What a person chooses and what comes of it. A palette is colors alone. A style is everything else (corners, lines,
// type, how a chosen thing looks) with a palette and fonts of its own, which any palette or font chosen here replaces.
import { oneOf, str } from "@earendil-works/pi-roam/v1";
import { themesPlugin } from "./plugin.ts";

export const PALETTES = ["default", "signal", "carbon", "flexoki", "iris", "ember", "leftovers", "bolis"] as const;
export type PaletteId = (typeof PALETTES)[number];
export const STYLES = ["standard", "frame", "instrument"] as const;
export type StyleId = (typeof STYLES)[number];
/** Where a font is used: the interface, navigation, what is said in a chat, and code with terminals. */
export const FONT_ROLES = ["ui", "heading", "chat", "code"] as const;
export type FontRole = (typeof FONT_ROLES)[number];

/** `default`: the style's own. */
export const Palette = themesPlugin.preference<PaletteId>("palette", {
	version: 1,
	schema: oneOf(...PALETTES),
	default: "default",
});
export const Style = themesPlugin.preference<StyleId>("style", {
	version: 1,
	schema: oneOf(...STYLES),
	default: "standard",
});
/** A font family by its name; "": the style's own. Any name may be stored: another device may have the font. */
const font = (role: FontRole) =>
	themesPlugin.preference<string>(`${role}-font`, {
		version: 1,
		schema: str({ max: 100, pattern: '^[^"\\\\\\u0000-\\u001f]*$' }),
		default: "",
	});
export const Fonts = { ui: font("ui"), heading: font("heading"), chat: font("chat"), code: font("code") } as const;

/** Public fonts served from this Pi. Change the path version if replacing a file in place. */
export const FONT_PATH = "/roman.themes/fonts/1";
const PIXEL = "Departure Mono";
const SANS = "Geist";
const MONO = "Geist Mono";
const COCKPIT = "B612";
type Face = {
	readonly family: string;
	readonly file: string;
	readonly weight: string;
	readonly style: "normal" | "italic";
	readonly mono: boolean;
	/** The characters the file is fetched for. */
	readonly range: string;
};
const ALL = "U+0-10FFFF";
/** B612 comes in two files a style: Latin, and the arrows, mathematics, Greek and signs an answer may hold. */
const COCKPIT_RANGES = {
	latin:
		"U+0, U+20-7E, U+A0-FF, U+152-153, U+2C6, U+2DA, U+2DC, U+2013-2014, U+2018-201A, U+201C-201E, " +
		"U+2022, U+2026, U+2032-2033, U+2039-203A, U+20AC, U+2122, U+2191, U+2193, U+2212",
	extra:
		"U+160-161, U+178, U+192, U+2C7, U+2D8-2D9, U+2DB, U+2DD, U+391-39F, U+3A1, U+3A3-3A9, U+3B1-3C0, " +
		"U+3C2-3C9, U+3D1-3D2, U+3D5-3D6, U+2010, U+2015-2016, U+2020-2021, U+2023, U+2030-2031, " +
		"U+2034-2035, U+2042, U+2051, U+2070-2071, U+2074-208E, U+20B9, U+2103, U+2109, U+2111, U+2113, " +
		"U+2118, U+211C, U+2126, U+212B, U+2134-2135, U+2153-216B, U+2170-217B, U+2190, U+2192, U+2194-2199, " +
		"U+21A9-21AA, U+21B3, U+21B5-21B7, U+21D0-21D9, U+21DE-21E3, U+21E7, U+21EA, U+2200-2205, " +
		"U+2207-2209, U+220B-220C, U+2213, U+2218, U+221A, U+221D-221E, U+2222, U+2225, U+2227-222B, U+222E, " +
		"U+2234-2235, U+223C, U+2243, U+2245, U+2248, U+2259, U+2260-2261, U+2264-2265, U+2282-2283, " +
		"U+2286-2287, U+2295-2298, U+22A5, U+22C6, U+22EE, U+2302, U+2308-230B, U+231C-231F, U+25B6-25B9, " +
		"U+25BC-25BF, U+25C9, U+25CE-25D3, U+2600-2603, U+2605, U+260E, U+2610-2612, U+2639-263A, U+263C, " +
		"U+263E, U+2660-2663, U+2690-2691, U+26A0-26A1, U+2708-2709, U+2713, U+2780-2794, U+E000-E007, " +
		"U+E020-E029, U+E040-E043, U+E060-E06E, U+E080-E08E, U+E0A0-E0B2, U+E0D0-E0D1, U+FB00-FB06",
} as const;
const cockpit = (["latin", "extra"] as const).flatMap((part) =>
	(["400", "700"] as const).flatMap((weight) =>
		(["normal", "italic"] as const).map(
			(style): Face => ({
				family: COCKPIT,
				file: `b612-${part}-${weight}-${style}.woff2`,
				weight,
				style,
				mono: false,
				range: COCKPIT_RANGES[part],
			}),
		),
	),
);
export const FACES: readonly Face[] = [
	{ family: PIXEL, file: "DepartureMono-Regular.woff2", weight: "400", style: "normal", mono: true, range: ALL },
	{ family: SANS, file: "geist-latin-wght-normal.woff2", weight: "100 900", style: "normal", mono: false, range: ALL },
	{ family: SANS, file: "geist-latin-wght-italic.woff2", weight: "100 900", style: "italic", mono: false, range: ALL },
	{
		family: MONO,
		file: "geist-mono-latin-wght-normal.woff2",
		weight: "100 900",
		style: "normal",
		mono: true,
		range: ALL,
	},
	...cockpit,
];
/** Pi Roam's own code font: always there. */
const PI_MONO = "Niphra Mono";

type Own = { readonly palette: PaletteId; readonly fonts: Readonly<Partial<Record<FontRole, string>>> };
export const OWN: Readonly<Record<StyleId, Own>> = {
	standard: { palette: "default", fonts: {} },
	frame: { palette: "carbon", fonts: { ui: SANS, heading: MONO } },
	instrument: { palette: "signal", fonts: { ui: PIXEL, chat: COCKPIT, code: PI_MONO } },
};

export type Choices = {
	readonly style: StyleId;
	readonly palette: PaletteId;
	readonly fonts: Readonly<Record<FontRole, string>>;
};

/** What the page's root carries: two names for the stylesheets, and the CSS value of each font that isn't Pi's own. */
export type Look = { readonly style?: StyleId; readonly palette?: PaletteId } & Readonly<
	Partial<Record<FontRole, string>>
>;

export const FONT_PROPERTIES: Readonly<Record<FontRole, string>> = {
	ui: "--semantic-font-family-ui",
	heading: "--roman-font-heading",
	chat: "--roman-font-chat",
	code: "--semantic-font-family-code",
};
const FALLBACKS: Readonly<Record<FontRole, string>> = {
	ui: "var(--primitive-font-family-sans-serif)",
	heading: "var(--semantic-font-family-ui)",
	// Not the interface font: in Instrument that is the pixel font, a poor stand-in for a letter in a sentence.
	chat: "var(--primitive-font-family-sans-serif)",
	code: "var(--primitive-font-family-mono)",
};

export function lookOf({ style, palette, fonts }: Choices): Look {
	const own = OWN[style];
	const colors = palette === "default" ? own.palette : palette;
	const look: { -readonly [K in keyof Look]: Look[K] } = {};
	if (style !== "standard") look.style = style;
	if (colors !== "default") look.palette = colors;
	for (const role of FONT_ROLES) {
		const family = fonts[role] || own.fonts[role];
		if (family !== undefined) look[role] = `${JSON.stringify(family)}, ${FALLBACKS[role]}`;
	}
	return look;
}

/** The last look of this browser, for the next page's first paint. */
export const REMEMBERED = themesPlugin.id("remembered-look");
