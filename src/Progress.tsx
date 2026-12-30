/** @format */

'use client';

import React, { useCallback, useId } from 'react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveLabelPosition, type LabelPosition } from './FieldLabel';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';

export type ProgressVariant = 'bar' | 'ring' | 'double-ring';
export type ProgressSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ProgressShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type ProgressAccent = 'primary' | 'success' | 'warning' | 'danger' | 'muted';

export interface ProgressProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
	/** Visual layout: linear `'bar'` (default), circular `'ring'`, or dual concentric `'double-ring'` (Xernerx Panel style) */
	variant?: ProgressVariant;
	/** Primary progress value. Omit (or pass `indeterminate`) for an indeterminate loading indicator. */
	value?: number;
	/** Minimum value (default `0`) */
	min?: number;
	/** Maximum value (default `100`) */
	max?: number;
	/** Explicit indeterminate state (also active when `value` is omitted on `'bar'` or `'ring'`) */
	indeterminate?: boolean;
	/** Inner concentric ring value for `'double-ring'` (also auto-enables inner ring on `'ring'`) */
	secondaryValue?: number;
	/** Minimum value for the inner ring (defaults to `min`) */
	secondaryMin?: number;
	/** Maximum value for the inner ring (defaults to `max`) */
	secondaryMax?: number;
	/** Semantic accent for the inner ring (overrides default secondary color when set), or a custom CSS color */
	secondaryAccent?: AccentProp<ProgressAccent>;
	/** Custom CSS color for the inner ring (defaults to `var(--accent-secondary)` or `#e879f9`) */
	secondaryColor?: string;
	/** Accessible label for the inner ring (used in `aria-valuetext`, default `'Secondary'`) */
	secondaryLabel?: string;
	/** Subtle glow on the inner concentric ring (default `true` on `'double-ring'`) */
	secondaryGlow?: boolean;
	/** Size preset: bar thickness or ring diameter in `rem` (inherits density `controlSize` when omitted) */
	size?: ProgressSize;
	/** Explicit ring diameter (`number` = `rem`, or any CSS length string like `'4.5rem'`) */
	diameter?: number | string;
	/** Custom outer ring stroke width in `0..100` SVG viewBox units */
	strokeWidth?: number;
	/** Custom inner ring stroke width in `0..100` SVG viewBox units (for `'double-ring'`) */
	innerStrokeWidth?: number;
	/** Corner / stroke-cap geometry: `'pill'` (default), `'rounded'`, `'squircle'`, or `'square'` (flat ends) */
	shape?: ProgressShape;
	/** Semantic accent color (default `'primary'`), or 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp<ProgressAccent>;
	/** Custom fill/stroke CSS color (e.g. `'#f97316'` for CPU, `'#06b6d4'` for Network In) */
	color?: string;
	/** Custom track CSS color */
	trackColor?: string;
	/** Paints the primary bar or ring arc using `var(--accent-gradient)` */
	gradient?: boolean;
	/** Animation profile for the active bar or ring (`true` inherits global `--animate`; `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Subtle translucent track appearance */
	ghost?: boolean;
	/** Visible & accessible label (placed via `labelPosition`: `'top'` on bars, `'under'` on rings) */
	label?: React.ReactNode;
	/** Label placement: `'top'`, `'under'`, `'prefix'`, or `'suffix'` */
	labelPosition?: LabelPosition;
	/** Custom center readout inside `'ring'` / `'double-ring'` (e.g. `"68%"`, `"IN"`, or an icon) */
	center?: React.ReactNode;
	/** Shorthand: acts as `label` on `'bar'` and as `center` content on `'ring'` / `'double-ring'` */
	children?: React.ReactNode;
	/** Optional unit suffix (when omitted, defaults to percentage `Math.round(pct)%`) */
	unit?: string;
	/** Custom value formatter for readout and `aria-valuetext` */
	formatValue?: (value: number, percent: number) => string;
	/** Show the formatted value beside the bar label or inside the ring (default `true`) */
	showValue?: boolean;
	/** Show min/max bounds beneath a linear bar (default `false`) */
	showBounds?: boolean;
	/** Explicit accessible label override */
	'aria-label'?: string;
}

const BAR_HEIGHTS: Record<ProgressSize, { track: string; text: string }> = {
	xs: { track: 'h-1', text: 'text-[0.6875rem]' },
	sm: { track: 'h-1.5', text: 'text-xs' },
	md: { track: 'h-2', text: 'text-xs' },
	lg: { track: 'h-2.5', text: 'text-sm' },
	xl: { track: 'h-3.5', text: 'text-sm' },
};

const RING_SIZES: Record<ProgressSize, { diameter: string; centerText: string; labelText: string }> = {
	xs: { diameter: '2.5rem', centerText: 'text-[0.5625rem]', labelText: 'text-[0.6875rem]' },
	sm: { diameter: '3.5rem', centerText: 'text-[0.625rem]', labelText: 'text-xs' },
	md: { diameter: '4.75rem', centerText: 'text-xs', labelText: 'text-xs' },
	lg: { diameter: '6.25rem', centerText: 'text-sm', labelText: 'text-sm' },
	xl: { diameter: '8rem', centerText: 'text-base', labelText: 'text-sm' },
};

const BAR_RADII: Record<ProgressShape, string> = {
	square: '0rem',
	sharp: '0.0625rem',
	soft: '0.1875rem',
	bevel: '0.25rem',
	chamfer: '0 0.25rem 0 0.25rem',
	rounded: '0.375rem',
	deep: '0.625rem',
	squircle: '0.375rem',
	pill: '624.9375rem',
};

const ACCENT_COLORS: Record<ProgressAccent, string> = {
	primary: 'var(--accent)',
	success: 'var(--accent-green)',
	warning: 'var(--accent-orange)',
	danger: 'var(--accent-red)',
	muted: 'var(--text-muted)',
};

const ACCENT_TEXT_CLASSES: Record<ProgressAccent, string> = {
	primary: 'text-(--accent)',
	success: 'text-(--accent-green)',
	warning: 'text-(--accent-orange)',
	danger: 'text-(--accent-red)',
	muted: 'text-(--text-muted)',
};

function toPercent(value: number, min: number, max: number): number {
	if (!Number.isFinite(value) || max <= min) return 0;
	return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
}

function clamp(value: number, min: number, max: number): number {
	if (!Number.isFinite(value)) return min;
	return Math.min(max, Math.max(min, value));
}

export function Progress({
	variant: explicitVariant = 'bar',
	value,
	min = 0,
	max = 100,
	indeterminate = false,
	secondaryValue,
	secondaryMin,
	secondaryMax,
	secondaryAccent,
	secondaryColor,
	secondaryLabel = 'Secondary',
	secondaryGlow = true,
	size: explicitSize,
	diameter,
	strokeWidth,
	innerStrokeWidth,
	shape: explicitShape,
	accent: explicitAccent = 'primary',
	color,
	trackColor,
	gradient = false,
	animate = false,
	glow = false,
	ghost = false,
	label,
	labelPosition,
	center,
	children,
	unit,
	formatValue,
	showValue = true,
	showBounds = false,
	className = '',
	style,
	'aria-label': ariaLabel,
	...rest
}: ProgressProps) {
	const gradientId = useId();
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();

	const variant: ProgressVariant = explicitVariant === 'ring' || explicitVariant === 'double-ring' || explicitVariant === 'bar' ? explicitVariant : 'bar';
	const isRing = variant === 'ring' || variant === 'double-ring';
	const hasSecondaryRing = variant === 'double-ring' || (isRing && secondaryValue !== undefined);

	const size: ProgressSize = explicitSize && explicitSize in BAR_HEIGHTS ? explicitSize : controlSize;
	const fallbackShape: ProgressShape = themeShape;
	const shape: ProgressShape = explicitShape && explicitShape in BAR_RADII ? explicitShape : fallbackShape;
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });
	const accentOverride = resolveAccentOverride(explicitAccent);
	const secondaryAccentOverride = resolveAccentOverride(secondaryAccent);
	const accent: ProgressAccent = !accentOverride.isCustom && explicitAccent && explicitAccent in ACCENT_COLORS ? (explicitAccent as ProgressAccent) : 'primary';

	const isIndeterminate = Boolean(indeterminate || (value === undefined && !hasSecondaryRing));
	const safeMax = max > min ? max : min + 100;
	const clampedVal = value !== undefined ? clamp(value, min, safeMax) : min;
	const pct = isIndeterminate ? 0 : toPercent(clampedVal, min, safeMax);

	const secMin = secondaryMin ?? min;
	const secMax = (secondaryMax ?? safeMax) > secMin ? (secondaryMax ?? safeMax) : secMin + 100;
	const clampedSec = secondaryValue !== undefined ? clamp(secondaryValue, secMin, secMax) : 0;
	const secPct = secondaryValue !== undefined ? toPercent(clampedSec, secMin, secMax) : 0;

	const format = useCallback(
		(val: number, percent: number) => {
			if (formatValue) return formatValue(val, percent);
			if (unit !== undefined) return `${val}${unit}`;
			return `${Math.round(percent)}%`;
		},
		[formatValue, unit]
	);

	const primaryText = isIndeterminate ? 'Loading…' : format(clampedVal, pct);
	const secondaryText = secondaryValue !== undefined ? format(clampedSec, secPct) : undefined;

	const resolvedBarLabel = label ?? children;
	const resolvedRingCenter = center ?? children;

	const primaryStrokeColor = color ?? (accentOverride.isCustom ? accentOverride.colors[0] : ACCENT_COLORS[accent]);
	const resolvedSecondaryColor =
		secondaryColor ??
		(secondaryAccentOverride.isCustom
			? secondaryAccentOverride.colors[0]
			: secondaryAccent && secondaryAccent in ACCENT_COLORS
				? ACCENT_COLORS[secondaryAccent as ProgressAccent]
				: 'var(--accent-secondary, #e879f9)');
	const resolvedTrackColor = trackColor ?? (ghost ? 'color-mix(in srgb, var(--border) 11%, transparent)' : 'color-mix(in srgb, var(--border) 18%, transparent)');

	const accessibleLabel =
		ariaLabel ??
		(typeof (isRing ? label : resolvedBarLabel) === 'string'
			? String(isRing ? label : resolvedBarLabel)
			: typeof resolvedRingCenter === 'string' && isRing
				? resolvedRingCenter
				: 'Progress');

	const ariaValueText = isIndeterminate
		? undefined
		: hasSecondaryRing && secondaryText !== undefined
			? `${primaryText} (${secondaryLabel}: ${secondaryText})`
			: primaryText;

	const nativeMax = safeMax - min;
	const nativeValue = isIndeterminate ? undefined : clampedVal - min;

	// ── Linear Bar Variant (Native <progress>) ────────────────────────────
	if (!isRing) {
		const sizeSpec = BAR_HEIGHTS[size];
		const pos = resolveLabelPosition(labelPosition, 'top');
		const isHorizontal = pos === 'prefix' || pos === 'suffix';

		const barStyle = {
			'--xrx-progress-radius': BAR_RADII[shape],
			'--xrx-progress-fill': effectiveGradient ? (anim.backgroundImage ?? 'var(--accent-gradient)') : primaryStrokeColor,
			'--xrx-progress-track': resolvedTrackColor,
		} as React.CSSProperties;

		const labelNode =
			resolvedBarLabel !== undefined ? <span className={`shrink-0 select-none font-semibold text-(--text-muted) ${sizeSpec.text}`}>{resolvedBarLabel}</span> : null;

		const valueNode =
			showValue && !isIndeterminate ? (
				<span className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${color ? '' : ACCENT_TEXT_CLASSES[accent]}`} style={color ? { color } : undefined}>
					{primaryText}
				</span>
			) : null;

		const barElement = (
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<progress
					value={nativeValue}
					max={nativeMax}
					aria-label={accessibleLabel}
					aria-valuetext={ariaValueText}
					data-progress-variant="bar"
					data-progress-fill={effectiveGradient ? 'gradient' : accent}
					data-animate={!isIndeterminate ? (anim.mode ?? undefined) : undefined}
					data-glow={anim.glowMode ?? undefined}
					style={barStyle}
					className={`xrx-progress ${sizeSpec.track} ${shape === 'squircle' ? '[corner-shape:squircle]' : ''} ${anim.glowClassName}`.trim()}
				/>
				{showBounds && !isIndeterminate && (
					<div className="flex items-center justify-between px-0.5 font-mono text-[0.625rem] text-(--text-muted)">
						<span>{format(min, 0)}</span>
						<span>{format(safeMax, 100)}</span>
					</div>
				)}
			</div>
		);

		const mergedBarOuterStyle = accentOverride.style ? { ...accentOverride.style, ...style } : style;

		return (
			<div className={`flex w-full flex-col gap-1.5 ${className}`.trim()} style={mergedBarOuterStyle} {...rest}>
				{isHorizontal ? (
					<div className="flex w-full items-center gap-3">
						{pos === 'prefix' && labelNode}
						{barElement}
						{pos === 'suffix' && labelNode}
						{valueNode}
					</div>
				) : (
					<>
						{pos === 'top' && (labelNode || valueNode) && (
							<div className="flex items-center justify-between gap-2">
								{labelNode ?? <span />}
								{valueNode}
							</div>
						)}
						{barElement}
						{pos === 'under' && (labelNode || valueNode) && (
							<div className="flex items-center justify-between gap-2">
								{labelNode ?? <span />}
								{valueNode}
							</div>
						)}
					</>
				)}
			</div>
		);
	}

	// ── Circular Ring & Double-Ring Variants (Crea-Accent Studio & Xernerx Panel) ──
	const ringSpec = RING_SIZES[size];
	const resolvedDiameter = diameter !== undefined ? (typeof diameter === 'number' ? `${diameter}rem` : diameter) : ringSpec.diameter;
	const outerStroke = strokeWidth ?? (hasSecondaryRing ? 8.5 : 9);
	const outerRadius = (100 - outerStroke) / 2;
	const outerCircumference = 2 * Math.PI * outerRadius;
	const outerOffset = isIndeterminate ? outerCircumference * 0.72 : outerCircumference - (pct / 100) * outerCircumference;

	const innerStroke = innerStrokeWidth ?? 6;
	const ringGap = 3.5;
	const innerRadius = Math.max(12, outerRadius - outerStroke / 2 - ringGap - innerStroke / 2);
	const innerCircumference = 2 * Math.PI * innerRadius;
	const innerOffset = innerCircumference - (secPct / 100) * innerCircumference;

	const linecap: 'butt' | 'round' = shape === 'square' ? 'butt' : 'round';
	const outerStrokeRef = effectiveGradient ? `url(#${gradientId})` : primaryStrokeColor;
	const ringMotionClass =
		!isIndeterminate && anim.mode && anim.mode !== 'glow'
			? anim.mode === 'enter'
				? 'xrx-animate-enter'
				: 'xrx-animate-pulse'
			: '';
	const pos = resolveLabelPosition(labelPosition, 'under');
	const isHorizontal = pos === 'prefix' || pos === 'suffix';

	const labelNode = label !== undefined ? <span className={`select-none font-semibold text-(--text-muted) ${ringSpec.labelText}`}>{label}</span> : null;

	const centerContent =
		resolvedRingCenter !== undefined ? (
			resolvedRingCenter
		) : showValue && !isIndeterminate ? (
			<span className={`font-mono font-bold tabular-nums text-(--text) ${ringSpec.centerText}`}>{primaryText}</span>
		) : null;

	const ringNode = (
		<div
			data-progress-variant={hasSecondaryRing ? 'double-ring' : 'ring'}
			data-animate={!isIndeterminate ? (anim.mode ?? undefined) : undefined}
			data-glow={anim.glowMode ?? undefined}
			className="relative inline-flex shrink-0 items-center justify-center"
			style={{ width: resolvedDiameter, height: resolvedDiameter }}>
			<progress value={nativeValue} max={nativeMax} aria-label={accessibleLabel} aria-valuetext={ariaValueText} className="sr-only" />
			<svg
				viewBox="0 0 100 100"
				aria-hidden="true"
				className={`xrx-progress-ring-svg h-full w-full overflow-visible ${isIndeterminate ? 'xrx-progress-ring-indeterminate' : '-rotate-90'}`}>
				{effectiveGradient && (
					<defs>
						<linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
							{accentOverride.colors.length >= 2 ? (
								accentOverride.colors.map((stopColor, idx) => (
									<stop key={`${stopColor}-${idx}`} offset={`${Math.round((idx / (accentOverride.colors.length - 1)) * 100)}%`} stopColor={stopColor} />
								))
							) : (
								<>
									<stop offset="0%" stopColor="var(--accent)" />
									<stop offset="100%" stopColor="var(--accent-secondary)" />
								</>
							)}
						</linearGradient>
					</defs>
				)}

				{/* Outer Track */}
				<circle cx="50" cy="50" r={outerRadius} fill="none" stroke={resolvedTrackColor} strokeWidth={outerStroke} className="xrx-progress-track" />

				{/* Outer Primary Arc */}
				<circle
					cx="50"
					cy="50"
					r={outerRadius}
					fill="none"
					stroke={outerStrokeRef}
					strokeWidth={outerStroke}
					strokeLinecap={linecap}
					strokeDasharray={outerCircumference}
					strokeDashoffset={outerOffset}
					data-progress-ring="primary"
					className={`xrx-progress-arc ${ringMotionClass} ${anim.glowClassName}`.trim()}
				/>

				{/* Inner Secondary Overlay Ring (Xernerx Panel double-circular style) */}
				{hasSecondaryRing && (
					<>
						<circle
							cx="50"
							cy="50"
							r={innerRadius}
							fill="none"
							stroke={trackColor ?? 'color-mix(in srgb, var(--border) 12%, transparent)'}
							strokeWidth={innerStroke}
							className="xrx-progress-track"
						/>
						<circle
							cx="50"
							cy="50"
							r={innerRadius}
							fill="none"
							stroke={resolvedSecondaryColor}
							strokeWidth={innerStroke}
							strokeLinecap={linecap}
							strokeDasharray={innerCircumference}
							strokeDashoffset={innerOffset}
							data-progress-ring="secondary"
							className="xrx-progress-arc"
							style={
								secondaryGlow && secPct > 0
									? { filter: `drop-shadow(0 0 0.1875rem color-mix(in srgb, ${resolvedSecondaryColor} 55%, transparent))` }
									: undefined
							}
						/>
					</>
				)}
			</svg>

			{centerContent !== null && (
				<div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center text-center leading-none">
					{centerContent}
				</div>
			)}
		</div>
	);

	const mergedRingOuterStyle = accentOverride.style ? { ...accentOverride.style, ...style } : style;

	return (
		<div
			className={`inline-flex items-center ${isHorizontal ? 'flex-row gap-3' : 'flex-col gap-2'} ${className}`.trim()}
			style={mergedRingOuterStyle}
			{...rest}>
			{(pos === 'top' || pos === 'prefix') && labelNode}
			{ringNode}
			{(pos === 'under' || pos === 'suffix') && labelNode}
		</div>
	);
}
