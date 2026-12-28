import { themesPlugin } from "./plugin.ts";

export const messages = themesPlugin.messages({
	en: {
		appearance: "Appearance",
		current: "Current",
		style: "Style",
		styleAbout: "Shapes, lines and type, with colors and fonts of its own",
		standard: "Standard",
		frame: "Frame",
		instrument: "Instrument",
		palette: "Color palette",
		paletteAbout: "Colors alone, over any style",
		default: "Default",
		/** A style with a palette or a font of its own: what Default means now. */
		defaultIs: (name: string) => `Default (${name})`,
		carbon: "Carbon",
		signal: "Signal",
		flexoki: "Flexoki",
		iris: "Iris",
		ember: "Ember",
		leftovers: "Leftovers",
		bolis: "Bolis",
		uiFont: "Interface font",
		headingFont: "Section and tab font",
		chatFont: "Chat font",
		codeFont: "Code font",
		codeFontAbout: "Code and terminals",
		/** A font chosen on another device. */
		notHere: (family: string) => `${family} (not on this device)`,
		useFont: (family: string) => `Use “${family}”`,
		notInstalled: "This browser doesn't have it",
		moreFonts: (count: number) => `${count} more: type to find them`,
	},
});
