/**
 * Save clip keys with a length of their own: the last 30 seconds, the last
 * 2 minutes. HasteClip saves that much of what it keeps while clipping, or
 * all it keeps when that's less (its Clip length, `clip_secs`). The key
 * shows what it'll save: its length, and when HasteClip keeps less, that
 * length dimmed with what it saves under it.
 *
 * (Only syntax Node can run as it is, and no imports, so the tests run this
 * file directly.)
 */

/** The lengths offered in the key's settings, in seconds. */
export const LENGTHS = [10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 600, 900, 1200, 1800, 3600];

/** A key's length setting (seconds, as its menu keeps it: "30"), or undefined for all HasteClip keeps. */
export function lengthOf(setting: unknown): number | undefined {
	const secs = typeof setting === "number" ? setting : typeof setting === "string" && setting.trim() !== "" ? Number(setting) : NaN;
	return Number.isInteger(secs) && secs > 0 ? secs : undefined;
}

/**
 * How long a clip a key set to `secs` saves while HasteClip keeps `kept`
 * seconds: `secs`, up to `kept`. Undefined while it isn't known (HasteClip
 * not running), or for all it keeps (no length).
 */
export function savedSecs(secs: number | undefined, kept: number | undefined): number | undefined {
	if (secs === undefined) return kept;
	if (kept === undefined || kept <= 0) return undefined;
	return Math.min(secs, kept);
}

/** A length as a clock: 0:30, 2:00, 1:00:00. */
export function clock(secs: number): string {
	const h = Math.floor(secs / 3600);
	const m = Math.floor((secs % 3600) / 60);
	const s = Math.floor(secs % 60);
	const two = (n: number) => String(n).padStart(2, "0");
	return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** The menu of lengths in the key's settings: all it keeps, then each length. */
export function lengthMenu(): { value: string; label: string }[] {
	return [{ value: "", label: "Everything HasteClip keeps" }, ...LENGTHS.map((s) => ({ value: String(s), label: `The last ${words(s)}` }))];
}

/** A length in words: 30 seconds, 1 minute 30 seconds, 1 hour. */
export function words(secs: number): string {
	const parts: string[] = [];
	const add = (n: number, unit: string) => {
		if (n > 0) parts.push(n === 1 ? `1 ${unit}` : `${n} ${unit}s`);
	};
	add(Math.floor(secs / 3600), "hour");
	add(Math.floor((secs % 3600) / 60), "minute");
	add(secs % 60, "second");
	return parts.length > 0 ? parts.join(" ") : "0 seconds";
}

/** The save-clip glyph (as `imgs/actions/save-clip/key.svg` draws it), 256 units square. */
const GLYPH =
	"M216,104H102.09L210,75.51a8,8,0,0,0,5.68-9.84l-8.16-30a15.93,15.93,0,0,0-19.42-11.13L35.81,64.74a15.75,15.75,0,0,0-9.7,7.4,15.51,15.51,0,0,0-1.55,12L32,111.56c0,.14,0,.29,0,.44v88a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V112A8,8,0,0,0,216,104ZM192.16,40l6,22.07L164.57,71,136.44,54.72ZM77.55,70.27l28.12,16.24-59.6,15.73-6-22.08Z";

const BRIGHT = "#ECECEE";
/** As the faint keys are drawn, while there's nothing to save. */
const FAINT = "#4B4D55";
/** A length that's more than HasteClip keeps: readable, but not what's saved. */
const OVER = "#6E7179";

/** What a key set to `secs` shows, HasteClip keeping `kept` (undefined: not running). */
export type LengthLook = {
	/** The length it's set to. */
	set: string;
	/** What it saves instead, when HasteClip keeps less. */
	saves?: string;
	/** Faint: nothing to save now. */
	faint: boolean;
};

/** What a key set to `secs` shows while HasteClip keeps `kept` and can save (`active`). */
export function lengthLook(secs: number, kept: number | undefined, active: boolean): LengthLook {
	const saved = savedSecs(secs, kept);
	return { set: clock(secs), saves: saved !== undefined && saved < secs ? clock(saved) : undefined, faint: !active };
}

/**
 * The key's picture for `look`: the glyph, smaller, and the length under
 * it; a length HasteClip doesn't keep dimmed, with what it saves under it.
 * Made here (the plugin never reads its own files, which Elgato's DRM
 * protects in a Marketplace install), as an SVG data URL.
 */
export function lengthImage(look: LengthLook): string {
	const text = (y: number, size: number, fill: string, words: string) =>
		`<text x="72" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="${size}" fill="${fill}">${words}</text>`;
	const glyph = (y: number, size: number, fill: string) => `<path transform="translate(${72 - size / 2} ${y}) scale(${size / 256})" fill="${fill}" d="${GLYPH}"/>`;
	let body: string;
	if (look.saves === undefined) {
		body = glyph(18, 64, look.faint ? FAINT : BRIGHT) + text(122, 32, look.faint ? FAINT : BRIGHT, look.set);
	} else {
		body = glyph(12, 52, look.faint ? FAINT : BRIGHT) + text(92, 24, look.faint ? FAINT : OVER, look.set) + text(128, 32, look.faint ? FAINT : BRIGHT, look.saves);
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="#000000"/>${body}</svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}
