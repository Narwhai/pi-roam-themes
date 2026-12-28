// Which fonts this browser can draw, whatever the names came from: a phone lacks what the computer running Pi has.
import { FACES, FONT_PATH } from "./look.ts";

/** A page already open while the plugin was installed or updated missed the new head script. */
export function addFonts(): void {
	const known = [...document.fonts];
	for (const { family, file, weight, style, range } of FACES) {
		if (known.some((face) => face.family.replaceAll('"', "") === family && face.style === style)) continue;
		document.fonts.add(
			new FontFace(family, `url("${FONT_PATH}/${file}") format("woff2")`, {
				display: "swap",
				weight,
				style,
				unicodeRange: range,
			}),
		);
	}
}

let pen: CanvasRenderingContext2D | null | undefined;
function widthOf(font: string, text: string): number {
	pen ??= document.createElement("canvas").getContext("2d");
	if (!pen) return 0;
	pen.font = `72px ${font}`;
	return pen.measureText(text).width;
}

const BASES = ["monospace", "serif", "sans-serif"];
const SAMPLE = "mmmmmmmmlli10OQ@&g";

/** Whether the browser has `family`: a name it doesn't know is drawn in each of the fallbacks instead. */
export function canDraw(family: string): boolean {
	if (FACES.some((face) => face.family === family)) return true;
	return BASES.some((base) => widthOf(`${JSON.stringify(family)}, ${base}`, SAMPLE) !== widthOf(base, SAMPLE));
}

/** Whether every letter of `family` is as wide as the next, as code and terminals need. */
export function isMono(family: string): boolean {
	const bundled = FACES.find((face) => face.family === family);
	if (bundled) return bundled.mono;
	const font = `${JSON.stringify(family)}, serif`;
	return Math.abs(widthOf(font, "iiiiiiii") - widthOf(font, "MMMMMMMM")) < 0.5;
}

/** Offered beside what is installed where Pi runs, for a browser on another computer. */
export const COMMON = [
	"Arial",
	"Atkinson Hyperlegible",
	"Avenir Next",
	"Berkeley Mono",
	"Cascadia Code",
	"Charter",
	"Consolas",
	"Fira Code",
	"Georgia",
	"Helvetica Neue",
	"IBM Plex Mono",
	"IBM Plex Sans",
	"Inter",
	"Iosevka",
	"JetBrains Mono",
	"Menlo",
	"Monaco",
	"SF Mono",
	"SF Pro Text",
	"Segoe UI",
	"Verdana",
];
