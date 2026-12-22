import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { MyPreferences, readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import {
	AutoAwesomeIcon,
	command,
	pageHold,
	useAction,
	useCommand,
	useHeld,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { CommandGroup, CommandItem, useCommandMenuQuery } from "@earendil-works/pi-roam/v1/web/commands";
import {
	PreferenceChoice,
	type PreferenceControlProps,
	preferenceView,
	usePreference,
} from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect } from "react";
import { messages } from "./messages.ts";
import { cacheKey, Palette, palettes } from "./palette.ts";
import { themesPlugin } from "./plugin.ts";
import styles from "./themes.module.css";

const changePalette = {
	id: themesPlugin.id("change-palette"),
	title: messages.message("palette"),
	icon: AutoAwesomeIcon,
};

const choices = palettes.map((id) => ({
	id,
	Swatch: () => <span aria-hidden="true" className={styles.swatch} data-roman-palette={id} />,
}));

function PaletteMenu() {
	const [value, set] = usePreference(Palette);
	const { t } = useMessages(messages);
	const query = useCommandMenuQuery().trim().toLowerCase();
	const action = useAction();
	return (
		<CommandGroup title={changePalette.title}>
			{choices
				.filter(({ id }) => t(id).toLowerCase().includes(query))
				.map(({ id, Swatch }) => (
					<CommandItem
						key={id}
						icon={Swatch}
						title={t(id)}
						hint={id === value ? t("current") : undefined}
						onPick={() => action.run((ctx) => set(id, ctx))}
					/>
				))}
		</CommandGroup>
	);
}

function PalettePicker(props: PreferenceControlProps) {
	const [value, set] = usePreference(Palette);
	const { t } = useMessages(messages);
	return (
		<PreferenceChoice
			{...props}
			data={{ "data-preference-choice": Palette.name }}
			onPick={set}
			options={palettes.map((id) => ({ value: id, label: t(id) }))}
			value={value}
		/>
	);
}

const current = ["current"] as const;

function PaletteHold() {
	useCommand(changePalette, () => ({ page: <PaletteMenu /> }));
	// Unlike the picker, distinguish loading from Default. Keep the last palette during reconnects.
	const hold = useHeld(MyPreferences, { key: Palette.name }, current);
	const saved = hold.kind === "ready" ? hold.held.data.current : undefined;
	const live = saved === undefined ? undefined : readPreferenceValue(Palette, saved);
	useLayoutEffect(() => {
		if (live === undefined) return;
		const { dataset } = document.documentElement;
		if (live === Palette.default) delete dataset.romanPalette;
		else dataset.romanPalette = live;
		try {
			if (live === Palette.default) localStorage.removeItem(cacheKey);
			else localStorage.setItem(cacheKey, live);
		} catch {
			// A blocked or full cache doesn't affect the saved preference.
		}
	}, [live]);
	useLayoutEffect(
		() => () => {
			delete document.documentElement.dataset.romanPalette;
		},
		[],
	);
	return null;
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	command(self, changePalette);
	pageHold(self, PaletteHold);
	preferenceView(self, {
		preference: Palette,
		title: messages.message("palette"),
		group: messages.message("appearance"),
		component: PalettePicker,
	});
});
