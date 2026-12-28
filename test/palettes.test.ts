import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { chromium } from "playwright";

it("switches from Preferences and Commands, follows Theme, persists per account and resets", async () => {
	const dir = mkdtempSync(join(tmpdir(), "pi-themes-"));
	const pi = (...args: string[]) => execFileSync("pi-roam", ["--dir", dir, ...args], { encoding: "utf8" });
	const browser = await chromium.launch();
	try {
		const start = pi("start", "--port", "0");
		pi("plugin", "install", process.cwd(), "--yes");
		const link = start.match(/https?:\/\/\S+/)?.[0];
		assert.ok(link, "Expected an owner link for the temporary Pi");
		const page = await browser.newPage({ colorScheme: "light", locale: "en-US" });
		page.setDefaultTimeout(8000);
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		await page.goto(link);
		await page.waitForFunction(() => !location.hash);
		await page.goto(new URL("/?modal=pi.chrome.me/preferences", link).href);
		const row = (key: string) => page.locator(`[data-preference-choice="${key}"]`);
		const palette = row("roman.themes.palette");
		const theme = row("pi.chrome.theme");
		const pick = async (control: typeof palette, label: string) => {
			await control.click();
			await page.locator("[role^=menuitem]").getByText(label, { exact: true }).click();
			await control.getByText(label, { exact: true }).waitFor();
		};
		const canvas = (color: string) =>
			page.waitForFunction((expected) => getComputedStyle(document.body).backgroundColor === expected, color);
		await palette.getByText("Default", { exact: true }).waitFor();
		const stock = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
		await pick(palette, "Iris");
		await canvas("rgb(248, 248, 255)");
		await page.emulateMedia({ colorScheme: "dark" });
		await canvas("rgb(23, 22, 41)");
		await pick(theme, "Light");
		await canvas("rgb(248, 248, 255)");
		await pick(palette, "Flexoki");
		await canvas("rgb(255, 252, 240)");
		await pick(theme, "Dark");
		await canvas("rgb(16, 15, 15)");
		// Even with stale browser data, the saved preference wins after reconnecting.
		const key = "roman.themes.remembered-look";
		assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), '{"palette":"flexoki"}');
		await page.evaluate((k) => localStorage.setItem(k, '{"palette":"iris"}'), key);
		await page.reload();
		await palette.getByText("Flexoki").waitFor();
		await canvas("rgb(16, 15, 15)");
		await page.keyboard.press("Escape");
		await palette.waitFor({ state: "hidden" });
		await page.keyboard.press("ControlOrMeta+k");
		await page.keyboard.type("Color palette");
		await page.getByText("Color palette", { exact: true }).first().waitFor();
		await page.keyboard.press("Enter");
		for (const id of ["leftovers", "bolis"]) {
			const swatch = page.locator(`span[data-roman-palette="${id}"]`);
			await swatch.waitFor();
			assert.match(await swatch.evaluate((el) => getComputedStyle(el).backgroundImage), /linear-gradient/);
		}
		await page.getByText("Ember", { exact: true }).click();
		await canvas("rgb(32, 24, 23)");
		await page.goto(new URL("/?modal=pi.chrome.me/preferences", link).href);
		await palette.getByText("Ember").waitFor();
		await pick(theme, "Light");
		await canvas("rgb(255, 248, 243)");
		// Check resolved colors, not the custom properties' unevaluated light-dark() expressions.
		const checkColors = async (background: string, ink: string, link: string, keyword: string, label: string) => {
			await canvas(background);
			const colors = await page.evaluate(() => {
				const probe = document.createElement("span");
				document.body.append(probe);
				const resolved = ["primary", "link", "code-keyword", "on-primary-fill"].map((role) => {
					probe.style.color = `var(--semantic-color-text-${role})`;
					return getComputedStyle(probe).color;
				});
				probe.remove();
				return resolved;
			});
			assert.deepEqual(colors, [ink, link, keyword, label]);
		};
		await pick(palette, "Leftovers");
		await checkColors(
			"rgb(255, 250, 246)",
			"rgb(27, 35, 36)",
			"rgb(0, 92, 87)",
			"rgb(141, 19, 110)",
			"rgb(255, 255, 255)",
		);
		await pick(theme, "Dark");
		await checkColors(
			"rgb(36, 38, 39)",
			"rgb(228, 236, 237)",
			"rgb(85, 225, 209)",
			"rgb(255, 172, 230)",
			"rgb(0, 42, 38)",
		);
		await pick(palette, "Bolis");
		await checkColors(
			"rgb(11, 11, 12)",
			"rgb(237, 238, 239)",
			"rgb(61, 133, 243)",
			"rgb(227, 66, 132)",
			"rgb(11, 11, 12)",
		);
		await pick(theme, "Light");
		await checkColors(
			"rgb(237, 238, 239)",
			"rgb(11, 11, 12)",
			"rgb(21, 95, 202)",
			"rgb(191, 21, 103)",
			"rgb(237, 238, 239)",
		);
		await pick(palette, "Default");
		await canvas(stock);
		assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), null);
		assert.deepEqual(errors, []);
	} finally {
		await browser.close();
		pi("stop");
		rmSync(dir, { recursive: true, force: true });
	}
});
