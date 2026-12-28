import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { MyPreferences, readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { command, pageHold, useCommand, useHeld } from "@earendil-works/pi-roam/v1/web";
import { preferenceView } from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect, useMemo } from "react";
import { addFonts } from "./fonts.ts";
import "./frame.module.css";
import "./instrument.module.css";
import "./square.module.css";
import {
	type Choices,
	FONT_PROPERTIES,
	FONT_ROLES,
	Fonts,
	type Look,
	lookOf,
	Palette,
	REMEMBERED,
	Style,
} from "./look.ts";
import { messages } from "./messages.ts";
import {
	ChangeFont,
	ChangePalette,
	ChangeStyle,
	FontMenu,
	FontRow,
	PaletteMenu,
	PaletteRow,
	StyleMenu,
	StyleRow,
} from "./pickers.tsx";

const CURRENT = ["current"] as const;

/** A preference once it is known: loading is not its default, and a lost connection keeps what shows. */
function useLive<T extends string>(preference: Parameters<typeof readPreferenceValue<T>>[0]): T | undefined {
	const hold = useHeld(MyPreferences, { key: preference.name }, CURRENT);
	const saved = hold.kind === "ready" ? hold.held.data.current : undefined;
	return saved === undefined ? undefined : readPreferenceValue(preference, saved);
}

function show(look: Look): void {
	const root = document.documentElement;
	const set = (name: "romanStyle" | "romanPalette", value: string | undefined) => {
		if (value === undefined) delete root.dataset[name];
		else root.dataset[name] = value;
	};
	set("romanStyle", look.style);
	set("romanPalette", look.palette);
	for (const role of FONT_ROLES) {
		const value = look[role];
		if (value === undefined) root.style.removeProperty(FONT_PROPERTIES[role]);
		else root.style.setProperty(FONT_PROPERTIES[role], value);
	}
	// Terminals read the page's colors anew when its scheme is set, also to what it was.
	const scheme = root.dataset.colorScheme;
	root.dataset.colorScheme = scheme ?? "light";
	if (scheme === undefined) delete root.dataset.colorScheme;
}

function LookHold() {
	useCommand(ChangeStyle, () => ({ page: <StyleMenu /> }));
	useCommand(ChangePalette, () => ({ page: <PaletteMenu /> }));
	useCommand(ChangeFont.ui, () => ({ page: <FontMenu use="ui" /> }));
	useCommand(ChangeFont.heading, () => ({ page: <FontMenu use="heading" /> }));
	useCommand(ChangeFont.chat, () => ({ page: <FontMenu use="chat" /> }));
	useCommand(ChangeFont.code, () => ({ page: <FontMenu use="code" /> }));
	const style = useLive(Style);
	const palette = useLive(Palette);
	const ui = useLive(Fonts.ui);
	const heading = useLive(Fonts.heading);
	const chat = useLive(Fonts.chat);
	const code = useLive(Fonts.code);
	const look = useMemo(() => {
		if ([style, palette, ui, heading, chat, code].includes(undefined)) return undefined;
		// Just checked: none is undefined.
		return lookOf({ style, palette, fonts: { ui, heading, chat, code } } as Choices);
	}, [style, palette, ui, heading, chat, code]);
	useLayoutEffect(addFonts, []);
	useLayoutEffect(() => {
		if (look === undefined) return;
		show(look);
		try {
			if (Object.keys(look).length === 0) localStorage.removeItem(REMEMBERED);
			else localStorage.setItem(REMEMBERED, JSON.stringify(look));
		} catch {
			// A blocked or full cache doesn't affect the saved preferences.
		}
	}, [look]);
	useLayoutEffect(() => () => show({}), []);
	return null;
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, LookHold);
	const group = messages.message("appearance");
	command(self, ChangeStyle);
	command(self, ChangePalette);
	preferenceView(self, {
		preference: Style,
		title: ChangeStyle.title,
		description: messages.message("styleAbout"),
		group,
		component: StyleRow,
	});
	preferenceView(self, {
		preference: Palette,
		title: ChangePalette.title,
		description: messages.message("paletteAbout"),
		group,
		component: PaletteRow,
	});
	for (const role of FONT_ROLES) {
		command(self, ChangeFont[role]);
		preferenceView(self, {
			preference: Fonts[role],
			title: ChangeFont[role].title,
			...(role === "code" ? { description: messages.message("codeFontAbout") } : {}),
			group,
			component: FontRow[role],
		});
	}
});
