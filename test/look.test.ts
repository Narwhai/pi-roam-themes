// The rules of a look: what a style brings, and what a palette or a font chosen by itself replaces.
import assert from "node:assert/strict";
import { it } from "node:test";
import { type Choices, lookOf } from "../look.ts";

const choose = (some: Partial<Choices>): Choices => ({
	style: "standard",
	palette: "default",
	...some,
	fonts: { ui: "", heading: "", chat: "", code: "", ...some.fonts },
});

it("changes nothing by default", () => assert.deepEqual(lookOf(choose({})), {}));

it("gives a style its own colors and fonts, each replaced by a choice", () => {
	const own = lookOf(choose({ style: "instrument" }));
	assert.equal(own.palette, "signal");
	assert.match(own.ui ?? "", /^"Departure Mono", /);
	// What the chat font lacks must not come from the pixel font.
	assert.equal(own.chat, '"B612", var(--primitive-font-family-sans-serif)');
	assert.match(own.code ?? "", /^"Niphra Mono", /);
	const mixed = lookOf(
		choose({ style: "instrument", palette: "ember", fonts: { ui: "Inter", heading: "", chat: "", code: "" } }),
	);
	assert.equal(mixed.palette, "ember");
	assert.match(mixed.ui ?? "", /^"Inter", /);
	assert.equal(mixed.chat, own.chat);
});

it("keeps Frame's geometry independent of Carbon and the reader's type", () => {
	assert.deepEqual(lookOf(choose({ style: "frame" })), {
		style: "frame",
		palette: "carbon",
		ui: '"Geist", var(--primitive-font-family-sans-serif)',
		heading: '"Geist Mono", var(--semantic-font-family-ui)',
	});
	assert.deepEqual(lookOf(choose({ palette: "carbon" })), { palette: "carbon" });
	const fonts = { ui: "Inter", heading: "Work Sans", chat: "Charter", code: "JetBrains Mono" };
	assert.deepEqual(lookOf(choose({ style: "frame", palette: "iris", fonts })), {
		...lookOf(choose({ palette: "iris", fonts })),
		style: "frame",
	});
});

it("takes a palette or a font without a style", () => {
	assert.deepEqual(lookOf(choose({ palette: "signal" })), { palette: "signal" });
	assert.deepEqual(lookOf(choose({ fonts: { ui: "", heading: "", chat: "Charter", code: "" } })), {
		chat: '"Charter", var(--primitive-font-family-sans-serif)',
	});
});
