/** @format */

import type React from 'react';

export type AccentSemantic = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'muted' | 'accent' | 'current' | 'default';
export type AccentProp<TSemantic extends string = 'primary' | 'success' | 'warning' | 'danger' | 'muted'> = TSemantic | (string & {});

const KNOWN_SEMANTICS: ReadonlySet<string> = new Set(['primary', 'secondary', 'success', 'warning', 'danger', 'muted', 'accent', 'current', 'default']);

/**
 * Splits a space-separated accent color string while preserving spaces inside CSS functions
 * such as `rgb(255, 120, 0)` or `oklch(0.7 0.2 250)`.
 */
export function splitAccentColors(input: string): string[] {
	const result: string[] = [];
	let current = '';
	let depth = 0;

	for (let i = 0; i < input.length; i++) {
		const ch = input[i];
		if (ch === '(') {
			depth++;
			current += ch;
		} else if (ch === ')') {
			depth = Math.max(0, depth - 1);
			current += ch;
		} else if (/\s/.test(ch) && depth === 0) {
			const trimmed = current.trim();
			if (trimmed) result.push(trimmed);
			current = '';
		} else {
			current += ch;
		}
	}

	const tail = current.trim();
	if (tail) result.push(tail);
	return result;
}

function srgbChannelToLinear(c: number): number {
	const v = c / 255;
	return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function parseHexOrRgb(color: string): [number, number, number] | null {
	const trimmed = color.trim();
	if (trimmed.startsWith('#')) {
		const hex = trimmed.slice(1);
		if (hex.length === 3 || hex.length === 4) {
			const r = parseInt(hex[0] + hex[0], 16);
			const g = parseInt(hex[1] + hex[1], 16);
			const b = parseInt(hex[2] + hex[2], 16);
			return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
		}
		if (hex.length === 6 || hex.length === 8) {
			const r = parseInt(hex.slice(0, 2), 16);
			const g = parseInt(hex.slice(2, 4), 16);
			const b = parseInt(hex.slice(4, 6), 16);
			return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
		}
		return null;
	}
	const rgbMatch = trimmed.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
	if (rgbMatch) {
		const r = Math.min(255, Math.max(0, Number(rgbMatch[1])));
		const g = Math.min(255, Math.max(0, Number(rgbMatch[2])));
		const b = Math.min(255, Math.max(0, Number(rgbMatch[3])));
		return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
	}
	return null;
}

function pickContrastColor(color: string): string | undefined {
	const rgb = parseHexOrRgb(color);
	if (!rgb) return undefined;
	const luminance = 0.2126 * srgbChannelToLinear(rgb[0]) + 0.7152 * srgbChannelToLinear(rgb[1]) + 0.0722 * srgbChannelToLinear(rgb[2]);
	return luminance > 0.42 ? '#09090b' : '#fafafa';
}

export interface ResolvedAccentOverride {
	isCustom: boolean;
	colors: string[];
	semantic?: string;
	style?: React.CSSProperties;
}

/**
 * Resolves an `accent` prop that can be either a semantic keyword (`'primary'`, `'success'`, `'warning'`, `'danger'`, `'muted'`, ...)
 * OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`, `"oklch(...) oklch(...)"`).
 * For custom color values, emits inline CSS custom properties (`--accent`, `--accent-1..n`, `--accent-secondary`,
 * `--accent-gradient`, `--accent-gradient-loop`, `--gradient-from`, `--gradient-to`, and WCAG `--accent-contrast`).
 */
export function resolveAccentOverride(accent: string | undefined): ResolvedAccentOverride {
	if (!accent || typeof accent !== 'string') {
		return { isCustom: false, colors: [] };
	}
	const trimmed = accent.trim();
	if (!trimmed) {
		return { isCustom: false, colors: [] };
	}
	if (KNOWN_SEMANTICS.has(trimmed)) {
		return { isCustom: false, colors: [], semantic: trimmed };
	}

	const colors = splitAccentColors(trimmed);
	if (colors.length === 0) {
		return { isCustom: false, colors: [] };
	}

	const primary = colors[0];
	const secondary = colors[1] ?? primary;
	const last = colors[colors.length - 1];
	const contrast = pickContrastColor(primary);

	const vars: Record<string, string> = {
		'--accent': primary,
		'--accent-readable': primary,
		'--accent-secondary': secondary,
		'--gradient-from': primary,
		'--gradient-to': last,
	};

	colors.forEach((col, i) => {
		vars[`--accent-${i + 1}`] = col;
	});

	if (contrast) {
		vars['--accent-contrast'] = contrast;
	}

	if (colors.length === 1) {
		vars['--accent-gradient'] = `linear-gradient(135deg, ${primary} 0%, ${primary} 100%)`;
		vars['--accent-gradient-loop'] = `linear-gradient(90deg, ${primary} 0%, ${primary} 100%)`;
		vars['--accent-gradient-loop-y'] = `linear-gradient(180deg, ${primary} 0%, ${primary} 100%)`;
		vars['--accent-gradient-soft'] = `linear-gradient(135deg, color-mix(in srgb, ${primary} 18%, transparent) 0%, color-mix(in srgb, ${primary} 10%, transparent) 100%)`;
		vars['--accent-gradient-loop-soft'] = `linear-gradient(90deg, color-mix(in srgb, ${primary} 18%, transparent) 0%, color-mix(in srgb, ${primary} 18%, transparent) 100%)`;
	} else {
		const staticStops = colors.map((col, i) => `${col} ${Math.round((i / (colors.length - 1)) * 100)}%`).join(', ');
		const softStaticStops = colors.map((col, i) => `color-mix(in srgb, ${col} 18%, transparent) ${Math.round((i / (colors.length - 1)) * 100)}%`).join(', ');
		const loopColors = [...colors, primary];
		const loopStops = loopColors.map((col, i) => `${col} ${Math.round((i / (loopColors.length - 1)) * 100)}%`).join(', ');
		const softLoopStops = loopColors.map((col, i) => `color-mix(in srgb, ${col} 18%, transparent) ${Math.round((i / (loopColors.length - 1)) * 100)}%`).join(', ');

		vars['--accent-gradient'] = `linear-gradient(135deg, ${staticStops})`;
		vars['--accent-gradient-soft'] = `linear-gradient(135deg, ${softStaticStops})`;
		vars['--accent-gradient-loop'] = `linear-gradient(90deg, ${loopStops})`;
		vars['--accent-gradient-loop-y'] = `linear-gradient(180deg, ${loopStops})`;
		vars['--accent-gradient-loop-soft'] = `linear-gradient(90deg, ${softLoopStops})`;
	}

	return {
		isCustom: true,
		colors,
		style: vars as React.CSSProperties,
	};
}
