/**
 * Save clip keys with a length: what they save, given how much HasteClip
 * keeps (its `clip_secs`), and what the key shows for it.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { CUSTOM, clock, lengthImage, lengthLook, lengthMenu, lengthOf, savedSecs, savesLength, words } from "../src/clip-length.ts";

test("a key's length setting: seconds, or all HasteClip keeps", () => {
	assert.equal(lengthOf("30"), 30);
	assert.equal(lengthOf(120), 120);
	for (const none of [undefined, "", " ", "0", "-5", "abc", "1.5", null, {}]) assert.equal(lengthOf(none), undefined, String(none));
});

test("Custom…: the seconds typed beside it, or all HasteClip keeps until there are some", () => {
	assert.equal(lengthOf(CUSTOM, "45"), 45);
	assert.equal(lengthOf(CUSTOM, 90), 90);
	for (const none of [undefined, "", "0", "4x", "1.5"]) assert.equal(lengthOf(CUSTOM, none), undefined, String(none));
	assert.equal(lengthOf("30", "45"), 30, "a length from the menu, whatever was typed for Custom… before");
});

test("a length longer than HasteClip keeps saves all it keeps", () => {
	assert.equal(savedSecs(30, 120), 30);
	assert.equal(savedSecs(120, 120), 120);
	assert.equal(savedSecs(1800, 120), 120, "shortened to what's kept");
	assert.equal(savedSecs(30, undefined), undefined, "not known while HasteClip isn't running");
	assert.equal(savedSecs(undefined, 120), 120, "no length: all it keeps");
});

test("HasteClip 0.8 (protocol 1) saves all it keeps, whatever length is asked", () => {
	assert.equal(savesLength(1), false);
	assert.equal(savesLength(2), true);
	assert.equal(savesLength(3), true);
	assert.equal(savesLength(undefined), true, "not connected: nothing's saved anyway");
	assert.equal(savedSecs(30, 120, false), 120);
	assert.equal(savedSecs(30, undefined, false), undefined);
	// The key says so: its length dimmed, what it saves under it.
	assert.deepEqual(lengthLook(30, 120, true, false), { set: "0:30", saves: "2:00", faint: false });
	assert.deepEqual(lengthLook(120, 120, true, false), { set: "2:00", saves: undefined, faint: false }, "the same either way");
	// And the menu: the lengths under a heading that says why.
	const [all, group] = lengthMenu(false);
	assert.deepEqual(all, { value: "", label: "Everything HasteClip keeps" });
	assert.ok("children" in group && group.label === "These need a newer HasteClip");
	assert.ok("children" in group && group.children.some((m) => m.value === "30") && group.children.at(-1)?.value === CUSTOM);
});

test("the key shows its length, and what it saves when that's less", () => {
	assert.deepEqual(lengthLook(30, 120, true), { set: "0:30", saves: undefined, faint: false });
	assert.deepEqual(lengthLook(1800, 120, true), { set: "30:00", saves: "2:00", faint: false });
	assert.deepEqual(lengthLook(1800, undefined, false), { set: "30:00", saves: undefined, faint: true });
	const svg = (look: ReturnType<typeof lengthLook>) => {
		const url = lengthImage(look);
		assert.ok(url.startsWith("data:image/svg+xml;base64,"));
		return Buffer.from(url.slice(url.indexOf(",") + 1), "base64").toString("utf8");
	};
	const plain = svg(lengthLook(30, 120, true));
	assert.match(plain, />0:30</);
	assert.equal(plain.match(/<text/g)?.length, 1);
	const shortened = svg(lengthLook(1800, 120, true));
	assert.match(shortened, /fill="#6E7179">30:00</, "its own length, dimmed");
	assert.match(shortened, /fill="#ECECEE">2:00</, "what it saves, under it");
	assert.ok(shortened.indexOf(">30:00<") < shortened.indexOf(">2:00<"));
});

test("lengths read as clocks and words", () => {
	assert.equal(clock(30), "0:30");
	assert.equal(clock(90), "1:30");
	assert.equal(clock(3600), "1:00:00");
	assert.equal(words(90), "1 minute 30 seconds");
	assert.equal(words(3600), "1 hour");
	const menu = lengthMenu();
	assert.deepEqual(menu[0], { value: "", label: "Everything HasteClip keeps" });
	assert.ok(menu.some((m) => "value" in m && m.value === "30" && m.label === "The last 30 seconds"));
	assert.deepEqual(menu.at(-1), { value: CUSTOM, label: "Custom…" }, "Custom… last");
});
