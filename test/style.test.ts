// Styles and fonts in a temporary Pi: chosen in Preferences, drawn before the next page's scripts, reset.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { chromium } from "playwright";

it("applies a style, lets fonts and palettes replace its own, and shows them from the first paint", async () => {
	const dir = mkdtempSync(join(tmpdir(), "pi-styles-"));
	const pi = (...args: string[]) => execFileSync("pi-roam", ["--dir", dir, ...args], { encoding: "utf8" });
	const browser = await chromium.launch();
	try {
		const link = pi("start", "--port", "0").match(/https?:\/\/\S+/)?.[0];
		assert.ok(link, "Expected an owner link for the temporary Pi");
		pi("plugin", "install", process.cwd(), "--yes");
		const page = await browser.newPage({ colorScheme: "light", locale: "en-US" });
		page.setDefaultTimeout(8000);
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		page.on("console", (said) => {
			if (said.type() === "error" && said.text().includes("Content Security Policy")) errors.push(said.text());
		});
		await page.goto(link);
		await page.waitForFunction(() => !location.hash);
		const preferences = new URL("/?modal=pi.chrome.me/preferences", link).href;
		await page.goto(preferences);
		const style = page.locator('[data-preference-choice="roman.themes.style"]');
		const palette = page.locator('[data-preference-choice="roman.themes.palette"]');
		const font = (role: string) => page.locator(`[data-roman-font="${role}"]`);
		const pick = (label: string) => page.locator("[role^=menuitem]").getByText(label, { exact: true }).click();
		const menu = page.locator("[data-command-menu] input[role=combobox]");
		const shown = () =>
			page.evaluate(() => {
				const body = getComputedStyle(document.body);
				const root = getComputedStyle(document.documentElement);
				const first = (value: string) => value.split(",")[0]?.replaceAll('"', "").trim();
				return {
					canvas: body.backgroundColor,
					ui: first(root.getPropertyValue("--semantic-font-family-ui")),
					code: first(root.getPropertyValue("--semantic-font-family-code")),
					corner: root.getPropertyValue("--semantic-dimension-radius-medium").trim(),
				};
			});
		await style.getByText("Standard").waitFor();
		const stock = await shown();

		await style.click();
		await pick("Instrument");
		await palette.getByText("Default (Signal)").waitFor();
		await page.waitForFunction(() => document.documentElement.dataset.romanStyle === "instrument");
		assert.deepEqual(await shown(), {
			canvas: "rgb(214, 214, 216)",
			ui: "Departure Mono",
			code: "Niphra Mono",
			corner: "0rem",
		});
		// The font came from Pi, and draws.
		await page.waitForFunction(() =>
			[...document.fonts].some(({ family, status }) => family.includes("Departure Mono") && status === "loaded"),
		);

		// The chat's own font, with the arrows from its second file.
		await font("chat").getByText("Default (B612)").waitFor();
		assert.deepEqual(
			await page.evaluate(async () => {
				const loaded = await Promise.all(["a", "→"].map((text) => document.fonts.load('14px "B612"', text)));
				return loaded.map((faces) => faces.map(({ status, weight }) => [status, weight]));
			}),
			[[["loaded", "400"]], [["loaded", "400"]]],
		);

		// A font by a name typed, one this browser lacks said so; the style keeps the rest.
		await font("ui").click();
		await menu.fill("Nowhere Grotesk");
		await page.getByText("Use “Nowhere Grotesk”").waitFor();
		await page.getByText("This browser doesn't have it").waitFor();
		await page.keyboard.press("Enter");
		await font("ui").getByText("Nowhere Grotesk (not on this device)").waitFor();
		assert.equal((await shown()).ui, "Nowhere Grotesk");
		await palette.click();
		await pick("Flexoki");
		await palette.getByText("Flexoki").waitFor();
		assert.equal((await shown()).canvas, "rgb(255, 252, 240)");
		assert.equal((await shown()).corner, "0rem");

		// The next page shows all of it before any plugin's script ran.
		await page.route("**/_chord/web/**", (route) => route.abort());
		await page.goto(preferences);
		const early = await page.evaluate(() => ({
			style: document.documentElement.dataset.romanStyle,
			palette: document.documentElement.dataset.romanPalette,
			ui: document.documentElement.style.getPropertyValue("--semantic-font-family-ui"),
		}));
		assert.deepEqual(early, {
			style: "instrument",
			palette: "flexoki",
			ui: '"Nowhere Grotesk", var(--primitive-font-family-sans-serif)',
		});
		await page.unroute("**/_chord/web/**");
		errors.length = 0;
		await page.goto(preferences);

		// Back to Pi's own, piece by piece.
		await font("ui").click();
		await page.locator("[data-command-menu]").getByText("Default (Departure Mono)").click();
		await palette.click();
		await pick("Default (Signal)");
		await palette.getByText("Default (Signal)").waitFor();
		// A switch away from Instrument restores normal reading type, not just the UI font.
		await style.click();
		await pick("Frame");
		await palette.getByText("Default (Carbon)").waitFor();
		assert.deepEqual(await shown(), { ...stock, ui: "Geist", corner: "0rem", canvas: "rgb(252, 252, 251)" });
		assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--roman-font-chat")), "");
		assert.equal(
			await page
				.locator("[data-preferences] > section")
				.evaluateAll(
					(sections) =>
						sections.length > 1 &&
						sections.every((section) => getComputedStyle(section).borderTopWidth === "0px"),
				),
			true,
		);
		const heading = page.locator("[data-preferences] > section > h3").first();
		const face = () => heading.evaluate((el) => getComputedStyle(el).fontFamily.split(",")[0]?.replaceAll('"', ""));
		assert.equal(await face(), "Geist Mono");
		await page.waitForFunction(() =>
			["Geist", "Geist Mono"].every((name) =>
				[...document.fonts].some(
					({ family, status }) => family.replaceAll('"', "") === name && status === "loaded",
				),
			),
		);
		// Section and tab type can be replaced independently, and the style restores it by default.
		await font("heading").click();
		await menu.fill("Departure Mono");
		await page.locator('[data-command-row="Departure Mono"]').click();
		await font("heading").getByText("Departure Mono", { exact: true }).waitFor();
		assert.equal(await face(), "Departure Mono");
		assert.equal((await shown()).ui, "Geist");
		await font("heading").click();
		await page.locator("[data-command-menu]").getByText("Default (Geist Mono)").click();
		await font("heading").getByText("Default (Geist Mono)").waitFor();
		assert.equal(await face(), "Geist Mono");
		await page.emulateMedia({ colorScheme: "dark" });
		assert.equal((await shown()).canvas, "rgb(24, 26, 29)");
		await page.emulateMedia({ colorScheme: "light" });

		// Pi's own footer, even without Threads. The strip must work in both orientations.
		await page.goto(new URL("/?app=pi.coding.app", link).href);
		const footer = page.locator("[data-coding-rail-foot]");
		const collapse = footer.locator("[data-coding-rail-collapse]");
		const inbox = footer.locator("[data-coding-inbox-entry]");
		await collapse.waitFor();
		const keys = () =>
			footer.evaluate((foot) => {
				const style = getComputedStyle(foot);
				return [style.display, style.gridAutoFlow, style.borderTopWidth, style.borderRadius];
			});
		assert.deepEqual(await keys(), ["grid", "column", "0px", "0px"]);
		await collapse.click();
		await page.locator("[data-coding-sidebar][data-collapsed]").waitFor();
		assert.deepEqual(await keys(), ["grid", "row", "0px", "0px"]);
		await inbox.click();
		await page.locator("[data-coding-inbox]").waitFor();
		assert.deepEqual(
			await inbox.evaluate((button) => {
				const { color, backgroundColor } = getComputedStyle(button);
				return [color, backgroundColor];
			}),
			["rgb(255, 255, 255)", "rgb(32, 79, 174)"],
		);
		await collapse.click();
		await page.locator("[data-coding-sidebar]:not([data-collapsed])").waitFor();
		await page.goto(preferences);
		await style.click();
		await pick("Standard");
		await palette.getByText("Default", { exact: true }).waitFor();
		assert.deepEqual(await shown(), stock);
		assert.equal(
			await page.evaluate(() => document.documentElement.style.getPropertyValue("--roman-font-heading")),
			"",
		);
		assert.equal(await page.evaluate(() => localStorage.getItem("roman.themes.remembered-look")), null);
		assert.deepEqual(errors, []);
	} finally {
		await browser.close();
		pi("stop");
		rmSync(dir, { recursive: true, force: true });
	}
});
