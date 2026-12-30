/** @format */

'use client';

import React from 'react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type KbdVariant = 'default' | 'primary' | 'muted';
export type KbdSize = 'sm' | 'md' | 'lg';
export type KbdShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
	/** Optional array of key labels rendered as a joined shortcut sequence (e.g. ['Ctrl', 'K']) */
	keys?: string[];
	/** Optional per-keycap accent colors aligned with `keys` (e.g. ROYGBIV hex codes for `'R + A + I + N + B + O + W'`) */
	keyColors?: string[];
	/** Separator rendered between `keys` items (default '+'; set to null/false for none) */
	separator?: React.ReactNode;
	/** Surface tone (default 'default') */
	variant?: KbdVariant;
	/** Keycap size (default 'sm') */
	size?: KbdSize;
	/** Corner geometry matching Button, Badge & Tabs (default 'rounded') */
	shape?: KbdShape;
	/** Hide outer border & surface fill */
	ghost?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#8b7cf6 #ec4899"`) */
	accent?: AccentProp<KbdVariant>;
	/** Render keycap with var(--accent-gradient) (or gradient text when ghost=true) */
	gradient?: boolean;
	/** Animation profile (`true` inherits global `--animate`, `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean (`true` = `'always'`, `false` = `'none'`). */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	children?: React.ReactNode;
}

const KBD_VARIANTS: Record<KbdVariant, string> = {
	default:
		'border-(--border)/20 bg-(--background)/80 text-(--text-muted) shadow-[inset_0_-0.0625rem_0_color-mix(in_srgb,var(--border)_25%,transparent)]',
	primary:
		'border-(--accent)/35 bg-(--accent)/12 text-(--accent) shadow-[inset_0_-0.0625rem_0_color-mix(in_srgb,var(--accent)_25%,transparent)]',
	muted:
		'border-(--border)/12 bg-(--foreground)/55 text-(--text-muted)',
};

const KBD_GHOST_VARIANTS: Record<KbdVariant, string> = {
	default: 'border-transparent bg-transparent text-(--text-muted)',
	primary: 'border-transparent bg-transparent text-(--accent)',
	muted: 'border-transparent bg-transparent text-(--text-muted)/80',
};

const KBD_SIZES: Record<KbdSize, string> = {
	sm: 'min-h-5 min-w-5 px-1.5 py-0.5 text-[0.625rem]',
	md: 'min-h-6 min-w-6 px-2 py-0.5 text-xs',
	lg: 'min-h-7 min-w-7 px-2.5 py-1 text-xs',
};

const KBD_SHAPES: Record<KbdShape, Record<KbdSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.0625rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.1875rem]', md: 'rounded-[0.25rem]', lg: 'rounded-[0.3125rem]' },
	bevel: { sm: 'rounded-[0.25rem] [corner-shape:bevel]', md: 'rounded-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-[0.375rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-md', md: 'rounded-lg', lg: 'rounded-lg' },
	deep: { sm: 'rounded-[0.5rem]', md: 'rounded-[0.625rem]', lg: 'rounded-[0.75rem]' },
	squircle: {
		sm: 'rounded-[0.4375rem] [corner-shape:squircle]',
		md: 'rounded-[0.5625rem] [corner-shape:squircle]',
		lg: 'rounded-[0.6875rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

export function Kbd({
	keys,
	keyColors,
	separator = '+',
	variant: explicitVariant = 'default',
	size: explicitSize = 'sm',
	shape: explicitShape,
	ghost = false,
	accent,
	gradient = false,
	animate = false,
	glow = false,
	border,
	borderVariant,
	className = '',
	style,
	children,
	...props
}: KbdProps) {
	const { shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const accentOverride = resolveAccentOverride(accent);
	const semanticFromAccent =
		!accentOverride.isCustom && accentOverride.semantic && accentOverride.semantic in KBD_VARIANTS ? (accentOverride.semantic as KbdVariant) : undefined;
	const variant: KbdVariant = semanticFromAccent ?? (explicitVariant && explicitVariant in KBD_VARIANTS ? explicitVariant : 'default');
	const size: KbdSize = explicitSize && explicitSize in KBD_SIZES ? explicitSize : 'sm';
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: KbdShape = resolvedShapeInput && resolvedShapeInput in KBD_SHAPES ? resolvedShapeInput : 'squircle';
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const resolvedColor = accentOverride.isCustom && accentOverride.colors.length === 1 && !effectiveGradient ? accentOverride.colors[0] : undefined;

	const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });
	const isTextFlow = Boolean(effectiveGradient && ghost && anim.backgroundImage);
	const resolvedBorder = resolveXernerxBorder(border, borderVariant);

	const variantClass = effectiveGradient
		? ghost
			? 'border-transparent bg-transparent'
			: 'border-white/15 text-(--accent-contrast) shadow-xs'
		: resolvedColor
			? ghost
				? 'border-transparent bg-transparent'
				: ''
			: ghost
				? KBD_GHOST_VARIANTS[variant]
				: KBD_VARIANTS[variant];

	const keyStyle: React.CSSProperties | undefined = effectiveGradient
		? ghost
			? accentOverride.style
			: { ...accentOverride.style, backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' }
		: resolvedColor
			? ghost
				? { ...accentOverride.style, color: resolvedColor }
				: {
						...accentOverride.style,
						color: resolvedColor,
						backgroundColor: `color-mix(in srgb, ${resolvedColor} 13%, transparent)`,
						borderColor: `color-mix(in srgb, ${resolvedColor} 35%, transparent)`,
					}
			: accentOverride.style;

	const keyClasses = `inline-flex shrink-0 select-none items-center justify-center border font-mono font-bold leading-none transition-colors ${variantClass} ${KBD_SIZES[size]} ${KBD_SHAPES[shape][size]} ${
		!isTextFlow ? anim.className : anim.glowClassName
	} ${resolvedBorder.className}`.trim();

	const renderKeyContent = (content: React.ReactNode) =>
		effectiveGradient && ghost ? (
			<span
				className={`inline-block bg-clip-text text-transparent ${isTextFlow ? anim.motionClassName : ''}`.trim()}
				style={{
					backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)',
					WebkitBackgroundClip: 'text',
					WebkitTextFillColor: 'transparent',
				}}>
				{content}
			</span>
		) : (
			content
		);

	if (Array.isArray(keys) && keys.length > 0) {
		return (
			<span className={`inline-flex shrink-0 items-center gap-1 ${className}`.trim()} style={style} {...props}>
				{keys.map((keyLabel, idx) => {
					const customColor = keyColors?.[idx];
					const perKeyStyle: React.CSSProperties | undefined = customColor
						? {
								...keyStyle,
								color: customColor,
								borderColor: `color-mix(in srgb, ${customColor} 55%, transparent)`,
								backgroundColor: `color-mix(in srgb, ${customColor} 16%, var(--foreground))`,
								boxShadow: `0 0 0.5rem color-mix(in srgb, ${customColor} 28%, transparent), inset 0 -0.0625rem 0 color-mix(in srgb, ${customColor} 35%, transparent)`,
							}
						: keyStyle;
					return (
						<React.Fragment key={`${keyLabel}-${idx}`}>
							{idx > 0 && separator !== null && separator !== false && (
								<span aria-hidden="true" className="select-none font-mono text-[0.625rem] font-semibold text-(--text-muted)/60">
									{separator}
								</span>
							)}
							<kbd
								data-animate={anim.mode ?? undefined}
								data-glow={anim.glowMode ?? undefined}
								data-border={resolvedBorder.mode ?? undefined}
								data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
								style={perKeyStyle}
								className={keyClasses}>
								{renderKeyContent(keyLabel)}
							</kbd>
						</React.Fragment>
					);
				})}
			</span>
		);
	}

	return (
		<kbd
			data-animate={anim.mode ?? undefined}
			data-glow={anim.glowMode ?? undefined}
			data-border={resolvedBorder.mode ?? undefined}
			data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
			style={keyStyle || style ? { ...keyStyle, ...style } : undefined}
			className={`${keyClasses} ${className}`.trim()}
			{...props}>
			{renderKeyContent(children)}
		</kbd>
	);
}
