/** @format */

'use client';

import React from 'react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';

export type DividerOrientation = 'horizontal' | 'vertical';
export type DividerVariant = 'primary' | 'gradient' | 'muted' | 'solid' | 'dashed' | 'dotted';
export type DividerLabelPosition = 'left' | 'center' | 'right';
export type DividerSize = 'sm' | 'md' | 'lg';

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
	/** Line direction: 'horizontal' (default) or 'vertical' */
	orientation?: DividerOrientation;
	/** Visual line style: 'primary' (fading accent), 'gradient' (two-stop theme gradient), 'muted', 'solid', 'dashed', or 'dotted' */
	variant?: DividerVariant;
	/** Shorthand for variant="gradient" */
	gradient?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). Defaults to `'linear'` when `gradient` is set, `'glow'` otherwise. */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Optional centered/aligned label text or node (can also be passed as children: <Divider>OR</Divider>) */
	label?: React.ReactNode;
	/** Horizontal placement of the label (default 'center') */
	labelPosition?: DividerLabelPosition;
	/** Line thickness: 'sm' (0.0625rem, default), 'md' (0.125rem), or 'lg' (0.1875rem) */
	size?: DividerSize;
}

const VALID_VARIANTS: ReadonlySet<string> = new Set(['primary', 'gradient', 'muted', 'solid', 'dashed', 'dotted']);

const HORIZONTAL_THICKNESS: Record<DividerSize, { solid: string; border: string }> = {
	sm: { solid: 'h-px', border: 'border-t' },
	md: { solid: 'h-[0.125rem]', border: 'border-t-2' },
	lg: { solid: 'h-[0.1875rem]', border: 'border-t-[0.1875rem]' },
};

const VERTICAL_THICKNESS: Record<DividerSize, { solid: string; border: string }> = {
	sm: { solid: 'w-px', border: 'border-l' },
	md: { solid: 'w-[0.125rem]', border: 'border-l-2' },
	lg: { solid: 'w-[0.1875rem]', border: 'border-l-[0.1875rem]' },
};

const GRADIENT_CLASSES: Record<DividerOrientation, Record<'primary' | 'muted', Record<'both' | 'start' | 'end', string>>> = {
	horizontal: {
		primary: {
			both: 'bg-gradient-to-r from-transparent via-(--accent) to-transparent',
			start: 'bg-gradient-to-r from-transparent to-(--accent)',
			end: 'bg-gradient-to-r from-(--accent) to-transparent',
		},
		muted: {
			both: 'bg-gradient-to-r from-transparent via-(--border)/30 to-transparent',
			start: 'bg-gradient-to-r from-transparent to-(--border)/30',
			end: 'bg-gradient-to-r from-(--border)/30 to-transparent',
		},
	},
	vertical: {
		primary: {
			both: 'bg-gradient-to-b from-transparent via-(--accent) to-transparent',
			start: 'bg-gradient-to-b from-transparent to-(--accent)',
			end: 'bg-gradient-to-b from-(--accent) to-transparent',
		},
		muted: {
			both: 'bg-gradient-to-b from-transparent via-(--border)/30 to-transparent',
			start: 'bg-gradient-to-b from-transparent to-(--border)/30',
			end: 'bg-gradient-to-b from-(--border)/30 to-transparent',
		},
	},
};

function getSegmentStyle(orientation: DividerOrientation, variant: DividerVariant, edge: 'both' | 'start' | 'end' = 'both'): React.CSSProperties | undefined {
	if (variant !== 'gradient') return undefined;
	const dir = orientation === 'vertical' ? '180deg' : '90deg';
	if (edge === 'start') {
		return { backgroundImage: `linear-gradient(${dir}, transparent 0%, var(--accent) 55%, var(--accent-secondary, var(--accent)) 100%)` };
	}
	if (edge === 'end') {
		return { backgroundImage: `linear-gradient(${dir}, var(--accent) 0%, var(--accent-secondary, var(--accent)) 45%, transparent 100%)` };
	}
	return { backgroundImage: `linear-gradient(${dir}, transparent 0%, var(--accent) 30%, var(--accent-secondary, var(--accent)) 70%, transparent 100%)` };
}

function getSegmentClasses(orientation: DividerOrientation, variant: DividerVariant, size: DividerSize, edge: 'both' | 'start' | 'end' = 'both'): string {
	const isVertical = orientation === 'vertical';
	const thick = isVertical ? VERTICAL_THICKNESS[size] : HORIZONTAL_THICKNESS[size];

	if (variant === 'gradient') {
		return thick.solid;
	}
	if (variant === 'dashed') {
		return `${thick.border} border-dashed border-(--border)/25`;
	}
	if (variant === 'dotted') {
		return `${thick.border} border-dotted border-(--border)/35`;
	}
	if (variant === 'solid') {
		return `${thick.solid} bg-(--border)/18`;
	}

	return `${thick.solid} ${GRADIENT_CLASSES[orientation][variant][edge]}`;
}

export function Divider({
	orientation: explicitOrientation = 'horizontal',
	variant: explicitVariant = 'primary',
	gradient = false,
	accent,
	animate = false,
	glow = false,
	label,
	children,
	labelPosition: explicitLabelPosition = 'center',
	size: explicitSize = 'sm',
	className = '',
	style,
	...props
}: DividerProps) {
	const { animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const orientation: DividerOrientation = explicitOrientation === 'vertical' ? 'vertical' : 'horizontal';
	const rawVariant: DividerVariant = gradient ? 'gradient' : explicitVariant && VALID_VARIANTS.has(explicitVariant) ? explicitVariant : 'primary';
	const variant: DividerVariant = rawVariant === 'gradient' && !gradientsEnabled ? 'primary' : rawVariant;
	const labelPosition: DividerLabelPosition =
		explicitLabelPosition === 'left' || explicitLabelPosition === 'right' || explicitLabelPosition === 'center' ? explicitLabelPosition : 'center';
	const size: DividerSize = explicitSize === 'md' || explicitSize === 'lg' || explicitSize === 'sm' ? explicitSize : 'sm';

	const resolvedLabel = label ?? children;
	const isVertical = orientation === 'vertical';
	const accentOverride = resolveAccentOverride(accent);
	const mergedStyle = accentOverride.style ? { ...accentOverride.style, ...style } : style;
	const anim = resolveXernerxAnimation(animate, { isGradient: variant === 'gradient', vertical: isVertical, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });

	const segmentAnimStyle = (edge: 'both' | 'start' | 'end' = 'both'): React.CSSProperties | undefined => {
		if (variant === 'gradient' && anim.backgroundImage) {
			return { backgroundImage: anim.backgroundImage };
		}
		return getSegmentStyle(orientation, variant, edge);
	};

	if (isVertical) {
		return (
			<div
				role="separator"
				aria-orientation="vertical"
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				style={{ ...segmentAnimStyle(), ...mergedStyle }}
				className={`shrink-0 self-stretch ${getSegmentClasses('vertical', variant, size)} ${anim.className} ${className}`.trim()}
				{...props}
			/>
		);
	}

	if (resolvedLabel !== undefined) {
		const leftClass = labelPosition === 'left' ? 'w-6 shrink-0' : 'flex-1';
		const rightClass = labelPosition === 'right' ? 'w-6 shrink-0' : 'flex-1';
		const isFade = variant === 'primary' || variant === 'muted' || variant === 'gradient';

		return (
			<div
				role="separator"
				aria-orientation="horizontal"
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				style={mergedStyle}
				className={`flex w-full shrink-0 items-center gap-3 ${className}`.trim()}
				{...props}>
				<span
					aria-hidden="true"
					style={segmentAnimStyle(isFade ? 'start' : 'both')}
					className={`${leftClass} ${getSegmentClasses('horizontal', variant, size, isFade ? 'start' : 'both')} ${anim.className}`.trim()}
				/>
				<span className="shrink-0 select-none text-[0.6875rem] font-bold uppercase tracking-wider text-(--text-muted)">{resolvedLabel}</span>
				<span
					aria-hidden="true"
					style={segmentAnimStyle(isFade ? 'end' : 'both')}
					className={`${rightClass} ${getSegmentClasses('horizontal', variant, size, isFade ? 'end' : 'both')} ${anim.className}`.trim()}
				/>
			</div>
		);
	}

	return (
		<div
			role="separator"
			aria-orientation="horizontal"
			data-animate={anim.mode ?? undefined}
			data-glow={anim.glowMode ?? undefined}
			style={{ ...segmentAnimStyle(), ...mergedStyle }}
			className={`w-full shrink-0 ${getSegmentClasses('horizontal', variant, size)} ${anim.className} ${className}`.trim()}
			{...props}
		/>
	);
}
