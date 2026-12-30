/** @format */

'use client';

import React from 'react';
import { X } from 'lucide-react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'muted' | 'accent' | 'outline' | 'green' | 'orange' | 'red';
export type BadgeSize = 'sm' | 'md' | 'lg';
export type BadgeShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
	children: React.ReactNode;
	variant?: BadgeVariant;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: BadgeSize;
	/** Corner geometry: 'pill' (default), 'square', 'rounded', or 'squircle' */
	shape?: BadgeShape;
	/** Hide outer fill and border at rest while preserving semantic text/dot color */
	ghost?: boolean;
	/** Render badge using the theme's var(--accent-gradient) (or gradient text when ghost=true) */
	gradient?: boolean;
	/** Animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). Defaults to `'linear'` when `gradient` is set, `'glow'` otherwise. */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean (`true` = `'always'`, `false` = `'none'`). */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Optional custom hex/CSS color (ideal for Discord/team role badges) */
	color?: string;
	/** Local accent override: semantic keyword (`'primary'`, `'success'`, ...) OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp<BadgeVariant>;
	icon?: React.ReactNode;
	dot?: boolean;
	/** Adds a subtle ping animation to the status dot */
	pulse?: boolean;
	/** Shows a compact remove (X) button (automatically enabled when onDelete is provided unless explicitly false) */
	deletable?: boolean;
	/** Called when the delete (X) button is clicked */
	onDelete?: (e: React.MouseEvent<HTMLButtonElement>) => void;
	/** Accessible label for the delete button */
	deleteLabel?: string;
	disabled?: boolean;
}

type CanonicalBadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'muted';

const NORMALIZED_VARIANT: Record<BadgeVariant, CanonicalBadgeVariant> = {
	primary: 'primary',
	accent: 'primary',
	secondary: 'secondary',
	outline: 'secondary',
	success: 'success',
	green: 'success',
	warning: 'warning',
	orange: 'warning',
	danger: 'danger',
	red: 'danger',
	muted: 'muted',
};

const VARIANT_CLASSES: Record<CanonicalBadgeVariant, string> = {
	primary: 'bg-(--accent)/12 text-(--accent) border-(--accent)/30',
	secondary: 'bg-(--foreground)/30 text-(--text) border-(--border)/20',
	success: 'bg-(--accent-green)/12 text-(--accent-green) border-(--accent-green)/30',
	warning: 'bg-(--accent-orange)/12 text-(--accent-orange) border-(--accent-orange)/30',
	danger: 'bg-(--accent-red)/12 text-(--accent-red) border-(--accent-red)/30',
	muted: 'bg-(--foreground)/35 text-(--text-muted) border-(--border)/12',
};

const GHOST_VARIANT_CLASSES: Record<CanonicalBadgeVariant, string> = {
	primary: 'bg-transparent border-transparent text-(--accent)',
	secondary: 'bg-transparent border-transparent text-(--text)',
	success: 'bg-transparent border-transparent text-(--accent-green)',
	warning: 'bg-transparent border-transparent text-(--accent-orange)',
	danger: 'bg-transparent border-transparent text-(--accent-red)',
	muted: 'bg-transparent border-transparent text-(--text-muted)',
};

const DOT_CLASSES: Record<CanonicalBadgeVariant, string> = {
	primary: 'bg-(--accent)',
	secondary: 'bg-(--text)',
	success: 'bg-(--accent-green)',
	warning: 'bg-(--accent-orange)',
	danger: 'bg-(--accent-red)',
	muted: 'bg-(--text-muted)',
};

const BADGE_SIZES: Record<BadgeSize, { pill: string; dot: string; deleteBtn: string; deleteIcon: string }> = {
	sm: { pill: 'px-2 py-0.5 text-[0.6875rem] gap-1', dot: 'h-1.5 w-1.5', deleteBtn: 'h-3.5 w-3.5 -mr-0.5', deleteIcon: 'h-2.5 w-2.5' },
	md: { pill: 'px-2.5 py-0.5 text-xs gap-1.5', dot: 'h-2 w-2', deleteBtn: 'h-4 w-4 -mr-0.5', deleteIcon: 'h-3 w-3' },
	lg: { pill: 'px-3 py-1 text-sm gap-2', dot: 'h-2 w-2', deleteBtn: 'h-4.5 w-4.5 -mr-0.5', deleteIcon: 'h-3.5 w-3.5' },
};

const BADGE_SHAPES: Record<BadgeShape, Record<BadgeSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.0625rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.1875rem]', md: 'rounded-[0.25rem]', lg: 'rounded-[0.3125rem]' },
	bevel: { sm: 'rounded-[0.25rem] [corner-shape:bevel]', md: 'rounded-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-[0.375rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
	rounded: { sm: 'rounded-md', md: 'rounded-lg', lg: 'rounded-xl' },
	deep: { sm: 'rounded-[0.5rem]', md: 'rounded-[0.625rem]', lg: 'rounded-[0.875rem]' },
	squircle: {
		sm: 'rounded-[0.4375rem] [corner-shape:squircle]',
		md: 'rounded-[0.5625rem] [corner-shape:squircle]',
		lg: 'rounded-[0.75rem] [corner-shape:squircle]',
	},
};

export function Badge({
	children,
	variant = 'primary',
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	gradient = false,
	animate = false,
	glow = false,
	border,
	borderVariant,
	accent,
	color,
	icon,
	dot = false,
	pulse = false,
	deletable,
	onDelete,
	deleteLabel = 'Remove',
	disabled = false,
	className = '',
	style,
	...props
}: BadgeProps) {
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const size: BadgeSize = explicitSize && explicitSize in BADGE_SIZES ? explicitSize : controlSize;
	const fallbackShape: BadgeShape = themeShape;
	const shape: BadgeShape = explicitShape && explicitShape in BADGE_SHAPES ? explicitShape : fallbackShape;
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const accentOverride = resolveAccentOverride(accent);
	const semanticFromAccent = !accentOverride.isCustom && accentOverride.semantic && accentOverride.semantic in NORMALIZED_VARIANT ? (accentOverride.semantic as BadgeVariant) : undefined;
	const resolved = semanticFromAccent
		? NORMALIZED_VARIANT[semanticFromAccent]
		: variant && variant in NORMALIZED_VARIANT
			? NORMALIZED_VARIANT[variant]
			: 'primary';
	const resolvedColor = color ?? (accentOverride.isCustom && accentOverride.colors.length === 1 && !effectiveGradient ? accentOverride.colors[0] : undefined);

	const showDelete = deletable !== undefined ? deletable : Boolean(onDelete);
	const sizeSpec = BADGE_SIZES[size];
	const shapeClass = BADGE_SHAPES[shape][size];
	const variantClass = effectiveGradient
		? ghost
			? 'bg-transparent border-transparent'
			: 'border-white/15 text-(--accent-contrast) shadow-xs'
		: resolvedColor
			? ghost
				? 'bg-transparent border-transparent'
				: ''
			: ghost
				? GHOST_VARIANT_CLASSES[resolved]
				: VARIANT_CLASSES[resolved];

	const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });
	const resolvedBorder = resolveXernerxBorder(border, borderVariant);
	const isTextFlow = Boolean(effectiveGradient && ghost && anim.backgroundImage);

	const customColorStyle: React.CSSProperties | undefined = effectiveGradient
		? ghost
			? undefined
			: { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' }
		: resolvedColor
			? ghost
				? { color: resolvedColor }
				: {
						color: resolvedColor,
						backgroundColor: `color-mix(in srgb, ${resolvedColor} 13%, transparent)`,
						borderColor: `color-mix(in srgb, ${resolvedColor} 32%, transparent)`,
					}
			: undefined;

	return (
		<span
			data-xrx-badge=""
			data-animate={anim.mode ?? undefined}
			data-glow={anim.glowMode ?? undefined}
			data-border={resolvedBorder.mode ?? undefined}
			data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
			style={{ ...accentOverride.style, ...customColorStyle, ...style }}
			className={`inline-flex shrink-0 flex-row items-center whitespace-nowrap border font-semibold tracking-wide transition-colors ${variantClass} ${sizeSpec.pill} ${shapeClass} ${
				!isTextFlow ? anim.className : anim.glowClassName
			} ${resolvedBorder.className} ${disabled ? 'opacity-50' : ''} ${className}`.trim()}
			{...props}>
			{dot && (
				<span className={`relative inline-flex shrink-0 ${sizeSpec.dot}`}>
					{pulse && (
						<span
							aria-hidden="true"
							className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${resolvedColor ? '' : DOT_CLASSES[resolved]}`}
							style={resolvedColor ? { backgroundColor: resolvedColor } : undefined}
						/>
					)}
					<span
						className={`relative inline-flex h-full w-full rounded-full ${resolvedColor ? '' : DOT_CLASSES[resolved]}`}
						style={resolvedColor ? { backgroundColor: resolvedColor } : undefined}
					/>
				</span>
			)}
			{icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
			<span
				className={`inline-flex flex-row items-center gap-1 whitespace-nowrap ${effectiveGradient && ghost ? 'bg-clip-text text-transparent' : ''} ${isTextFlow ? anim.motionClassName : ''}`.trim()}
				style={
					effectiveGradient && ghost
						? {
								backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)',
								WebkitBackgroundClip: 'text',
								WebkitTextFillColor: 'transparent',
							}
						: undefined
				}>
				{children}
			</span>
			{showDelete && (
				<button
					type="button"
					disabled={disabled}
					aria-label={deleteLabel}
					onClick={(e) => {
						e.stopPropagation();
						if (!disabled) onDelete?.(e);
					}}
					className={`ml-0.5 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full opacity-70 transition-all hover:bg-current/15 hover:opacity-100 disabled:pointer-events-none disabled:opacity-40 ${sizeSpec.deleteBtn}`}>
					<X className={sizeSpec.deleteIcon} />
				</button>
			)}
		</span>
	);
}
