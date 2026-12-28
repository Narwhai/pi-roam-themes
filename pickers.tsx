// Choosing a style, a palette and the fonts: a page of the command menu each, and a row each in Your settings.
import {
	AutoAwesomeIcon,
	type Command,
	ErrorLine,
	ShapesIcon,
	TitleIcon,
	useAction,
	useHeld,
	useMessages,
	ValueRow,
} from "@earendil-works/pi-roam/v1/web";
import {
	CommandGroup,
	CommandItem,
	useCommandMenuQuery,
	useOpenCommandMenu,
} from "@earendil-works/pi-roam/v1/web/commands";
import {
	PreferenceChoice,
	type PreferenceControlProps,
	usePreference,
} from "@earendil-works/pi-roam/v1/web/preferences";
import { type ComponentType, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { COMMON, canDraw, isMono } from "./fonts.ts";
import {
	FACES,
	FONT_ROLES,
	type FontRole,
	Fonts,
	OWN,
	PALETTES,
	Palette,
	type PaletteId,
	STYLES,
	Style,
} from "./look.ts";
import { messages } from "./messages.ts";
import { InstalledFonts } from "./own.ts";
import styles from "./palettes.module.css";
import { themesPlugin } from "./plugin.ts";

export const ChangeStyle: Command = {
	id: themesPlugin.id("change-style"),
	title: messages.message("style"),
	icon: ShapesIcon,
};
export const ChangePalette: Command = {
	id: themesPlugin.id("change-palette"),
	title: messages.message("palette"),
	icon: AutoAwesomeIcon,
};
const TITLES = { ui: "uiFont", heading: "headingFont", chat: "chatFont", code: "codeFont" } as const;
const fontCommand = (role: FontRole): Command => ({
	id: themesPlugin.id(`change-${role}-font`),
	title: messages.message(TITLES[role]),
	icon: TitleIcon,
});
export const ChangeFont: Readonly<Record<FontRole, Command>> = {
	ui: fontCommand("ui"),
	heading: fontCommand("heading"),
	chat: fontCommand("chat"),
	code: fontCommand("code"),
};

const swatches = PALETTES.map((id) => ({
	id,
	Swatch: () => <span aria-hidden="true" className={styles.swatch} data-roman-palette={id} />,
}));

/** What a choice is called: Default says what the style in use makes of it. */
function usePaletteName(): (id: PaletteId) => string {
	const { t } = useMessages(messages);
	const [style] = usePreference(Style);
	const own = OWN[style].palette;
	return (id) => (id === "default" && own !== "default" ? t("defaultIs", t(own)) : t(id));
}

export function StyleRow(props: PreferenceControlProps) {
	const [value, set] = usePreference(Style);
	const { t } = useMessages(messages);
	return (
		<PreferenceChoice
			{...props}
			data={{ "data-preference-choice": Style.name }}
			onPick={set}
			options={STYLES.map((id) => ({ value: id, label: t(id) }))}
			value={value}
		/>
	);
}

export function PaletteRow(props: PreferenceControlProps) {
	const [value, set] = usePreference(Palette);
	const nameOf = usePaletteName();
	return (
		<PreferenceChoice
			{...props}
			data={{ "data-preference-choice": Palette.name }}
			onPick={set}
			options={PALETTES.map((id) => ({ value: id, label: nameOf(id) }))}
			value={value}
		/>
	);
}

export function StyleMenu() {
	const [value, set] = usePreference(Style);
	const { t } = useMessages(messages);
	const query = useQuery();
	const action = useAction();
	return (
		<CommandGroup title={ChangeStyle.title}>
			{STYLES.filter((id) => t(id).toLowerCase().includes(query)).map((id) => (
				<CommandItem
					hint={id === value ? t("current") : undefined}
					icon={ShapesIcon}
					key={id}
					onPick={() => void action.run((ctx) => set(id, ctx))}
					title={t(id)}
				/>
			))}
		</CommandGroup>
	);
}

export function PaletteMenu() {
	const [value, set] = usePreference(Palette);
	const { t } = useMessages(messages);
	const nameOf = usePaletteName();
	const query = useQuery();
	const action = useAction();
	return (
		<CommandGroup title={ChangePalette.title}>
			{swatches
				.filter(({ id }) => nameOf(id).toLowerCase().includes(query))
				.map(({ id, Swatch }) => (
					<CommandItem
						hint={id === value ? t("current") : undefined}
						icon={Swatch}
						key={id}
						onPick={() => void action.run((ctx) => set(id, ctx))}
						title={nameOf(id)}
					/>
				))}
		</CommandGroup>
	);
}

function useQuery(): string {
	return useCommandMenuQuery().trim().toLowerCase();
}

function useFontDefault(role: FontRole): string {
	const { t } = useMessages(messages);
	const [style] = usePreference(Style);
	const own = OWN[style].fonts[role];
	return own === undefined ? t("default") : t("defaultIs", own);
}

const rowOf = (role: FontRole): ComponentType<PreferenceControlProps> =>
	function FontRow({ label, description }) {
		const { t } = useMessages(messages);
		const [family] = usePreference(Fonts[role]);
		const own = useFontDefault(role);
		const open = useOpenCommandMenu();
		const value = family === "" ? own : canDraw(family) ? family : t("notHere", family);
		return (
			<ValueRow
				data={{ "data-roman-font": role }}
				description={description}
				label={label}
				{...(open === undefined ? {} : { onChoose: () => open({ title: label, page: <FontMenu use={role} /> }) })}
				value={value}
			/>
		);
	};
export const FontRow = Object.fromEntries(FONT_ROLES.map((role) => [role, rowOf(role)])) as Readonly<
	Record<FontRole, ComponentType<PreferenceControlProps>>
>;

const NOTHING = [] as const;
/** How many fonts are drawn at once: each is a file the browser reads. */
const SHOWN = 40;

/** The families this browser can draw, from what is installed where Pi runs and common names. */
function useFamilies(role: FontRole): readonly string[] {
	const hold = useHeld(InstalledFonts, {}, NOTHING);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const { overlap } = useAction(held);
	const [installed, setInstalled] = useState<readonly string[]>([]);
	useEffect(() => {
		if (held === undefined) return;
		let stopped = false;
		void overlap((ctx) => held.plain.list({}, ctx)).then((reply) => {
			if (!stopped && reply.kind === "done") setInstalled(reply.value);
		});
		return () => {
			stopped = true;
		};
	}, [held, overlap]);
	return useMemo(() => {
		const names = [...new Set([...FACES.map((face) => face.family), ...installed, ...COMMON])].filter(canDraw);
		const fitting = role === "code" ? names.filter(isMono) : names;
		return fitting.sort((a, b) => a.localeCompare(b));
	}, [installed, role]);
}

/** Draws each listed name in its own font: the menu draws a choice's title itself, and marks its row with it. */
function useNamesInTheirFonts(families: readonly string[]): void {
	const css = families
		.map((family) => {
			const name = JSON.stringify(family);
			return `[data-command-row=${name}] [data-command-label] { font-family: ${name}; }`;
		})
		.join("\n");
	useLayoutEffect(() => {
		// A stylesheet made by script: the page's content policy refuses a <style>.
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(css);
		document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
		return () => {
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((each) => each !== sheet);
		};
	}, [css]);
}

export function FontMenu({ use: role }: { readonly use: FontRole }) {
	const { t } = useMessages(messages);
	const [value, set] = usePreference(Fonts[role]);
	const own = useFontDefault(role);
	const typed = useCommandMenuQuery().trim();
	const query = typed.toLowerCase();
	const action = useAction();
	const families = useFamilies(role);
	const found = families.filter((name) => name.toLowerCase().includes(query));
	const listed = found.slice(0, SHOWN);
	useNamesInTheirFonts(listed);
	const pick = (family: string) => () => void action.run((ctx) => set(family, ctx));
	const hint = (family: string) => (family === value ? t("current") : undefined);
	const exact = families.some((name) => name.toLowerCase() === query);
	return (
		<>
			<ErrorLine text={action.error} />
			<CommandGroup title={ChangeFont[role].title}>
				{own.toLowerCase().includes(query) ? (
					<CommandItem hint={hint("")} icon={TitleIcon} onPick={pick("")} title={own} />
				) : null}
				{listed.map((family) => (
					<CommandItem hint={hint(family)} key={family} onPick={pick(family)} title={family} />
				))}
				{/* A name no list has: a font of this computer Pi doesn't know, or of another device of the reader's. */}
				{typed === "" || exact || /["\\]/.test(typed) ? null : (
					<CommandItem
						hint={canDraw(typed) ? undefined : t("notInstalled")}
						icon={TitleIcon}
						onPick={pick(typed)}
						title={t("useFont", typed)}
					/>
				)}
			</CommandGroup>
			{found.length > SHOWN ? <p className={styles.more}>{t("moreFonts", found.length - SHOWN)}</p> : null}
		</>
	);
}
