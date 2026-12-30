/** @format */

import type { XernerxAnimate, XernerxGlow } from '@xernerx/react-providers';

export type XernerxAnimation = 'linear' | 'reverse' | 'ping-pong' | 'pulse' | 'glow' | 'enter';
export type XernerxGlowMode = 'static' | 'pulse' | 'soft' | 'ambient' | 'hover';

export const SEAMLESS_ACCENT_GRADIENT =
	'var(--accent-gradient-loop, linear-gradient(90deg, var(--gradient-from, var(--accent)) 0%, var(--gradient-to, var(--accent-secondary, var(--accent))) 50%, var(--gradient-from, var(--accent)) 100%))';
export const SEAMLESS_ACCENT_GRADIENT_VERTICAL =
	'var(--accent-gradient-loop-y, linear-gradient(180deg, var(--gradient-from, var(--accent)) 0%, var(--gradient-to, var(--accent-secondary, var(--accent))) 50%, var(--gradient-from, var(--accent)) 100%))';
export const SEAMLESS_ACCENT_GRADIENT_SOFT =
	'var(--accent-gradient-loop-soft, linear-gradient(90deg, color-mix(in srgb, var(--gradient-from, var(--accent)) 16%, transparent) 0%, color-mix(in srgb, var(--gradient-to, var(--accent-secondary, var(--accent))) 20%, transparent) 50%, color-mix(in srgb, var(--gradient-from, var(--accent)) 16%, transparent) 100%))';

const VALID_ANIMATIONS: ReadonlySet<string> = new Set(['linear', 'reverse', 'ping-pong', 'pulse', 'glow', 'enter']);

export interface ResolveAnimationOptions {
	isGradient?: boolean;
	soft?: boolean;
	vertical?: boolean;
	defaultNonGradient?: XernerxAnimation;
	/** Global animation profile from ThemeProvider (`--animate`). Used when `animate={true}`; `'none'` disables opt-in animations. */
	globalAnimate?: XernerxAnimate;
	/** Composable glow aura (`true` inherits global `--glow`, `'static'` steady aura, `'pulse'` breathing aura, `false`/`'none'` off). Combines cleanly with `gradient` & `animate`. */
	glow?: boolean | XernerxGlow;
	/** Global glow profile from ThemeProvider (`--glow`). Used when `glow={true}`; `'none'` disables opt-in glows globally. */
	globalGlow?: XernerxGlow;
	/** Use `box-shadow` glow classes instead of `filter: drop-shadow` (for large surfaces/cards with `backdrop-filter`). */
	surface?: boolean;
}

export interface ResolvedXernerxAnimation {
	mode: XernerxAnimation | null;
	glowMode: XernerxGlowMode | null;
	motionClassName: string;
	glowClassName: string;
	className: string;
	backgroundImage?: string;
}

const VALID_GLOW_MODES: ReadonlySet<string> = new Set(['static', 'pulse', 'soft', 'ambient', 'hover']);

export function resolveXernerxGlow(glow: boolean | XernerxGlow | undefined, globalGlow: XernerxGlow = 'pulse'): XernerxGlowMode | null {
	if (glow === false || glow === undefined || glow === 'none') return null;
	if (glow === true) {
		if (globalGlow === 'none') return null;
		return VALID_GLOW_MODES.has(globalGlow) ? (globalGlow as XernerxGlowMode) : 'pulse';
	}
	if (VALID_GLOW_MODES.has(glow)) return glow as XernerxGlowMode;
	return null;
}

export function resolveXernerxAnimation(
	animate: boolean | XernerxAnimation | undefined,
	{
		isGradient = false,
		soft = false,
		vertical = false,
		defaultNonGradient = 'glow',
		globalAnimate = 'linear',
		glow,
		globalGlow = 'pulse',
		surface = false,
	}: ResolveAnimationOptions = {}
): ResolvedXernerxAnimation {
	let requested: XernerxAnimation | null = null;

	if (animate === true) {
		if (globalAnimate !== 'none') {
			requested = VALID_ANIMATIONS.has(globalAnimate) ? (globalAnimate as XernerxAnimation) : isGradient ? 'linear' : defaultNonGradient;
		}
	} else if (typeof animate === 'string' && VALID_ANIMATIONS.has(animate)) {
		requested = animate as XernerxAnimation;
	}

	const mode: XernerxAnimation | null = requested
		? !isGradient && (requested === 'linear' || requested === 'reverse' || requested === 'ping-pong')
			? defaultNonGradient
			: requested
		: null;

	const explicitGlowMode = resolveXernerxGlow(glow, globalGlow);
	const glowMode: XernerxGlowMode | null = explicitGlowMode ?? (mode === 'glow' ? 'pulse' : null);

	let motionClassName = '';
	if (mode && mode !== 'glow') {
		if (vertical && (mode === 'linear' || mode === 'reverse')) {
			motionClassName = mode === 'linear' ? 'xrx-animate-linear-y' : 'xrx-animate-reverse-y';
		} else {
			motionClassName = `xrx-animate-${mode}`;
		}
	}

	let glowClassName = '';
	if (explicitGlowMode) {
		if (surface) {
			glowClassName =
				explicitGlowMode === 'pulse'
					? 'xrx-glow-surface-pulse'
					: explicitGlowMode === 'static'
						? 'xrx-glow-surface'
						: `xrx-glow-surface-${explicitGlowMode}`;
		} else {
			glowClassName =
				explicitGlowMode === 'pulse'
					? 'xrx-glow-pulse'
					: explicitGlowMode === 'static'
						? 'xrx-glow'
						: `xrx-glow-${explicitGlowMode}`;
		}
	} else if (mode === 'glow') {
		glowClassName = surface ? 'xrx-glow-surface-pulse' : 'xrx-animate-glow';
	}

	const isFlow = isGradient && (mode === 'linear' || mode === 'reverse' || mode === 'ping-pong');
	const backgroundImage = isFlow
		? soft
			? SEAMLESS_ACCENT_GRADIENT_SOFT
			: vertical
				? SEAMLESS_ACCENT_GRADIENT_VERTICAL
				: SEAMLESS_ACCENT_GRADIENT
		: undefined;

	const className = `${motionClassName} ${glowClassName}`.trim();

	return { mode, glowMode, motionClassName, glowClassName, className, backgroundImage };
}
