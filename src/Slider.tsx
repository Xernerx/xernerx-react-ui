/** @format */

'use client';

import React, { useCallback, useId, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveLabelPosition, type LabelPosition } from './FieldLabel';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';

export type SliderVariant = 'single' | 'range';
export type SliderSize = 'sm' | 'md' | 'lg';
export type SliderShape = 'square' | 'sharp' | 'soft' | 'pill' | 'rounded' | 'deep' | 'squircle' | 'bevel' | 'chamfer';
export type SliderAccent = 'primary' | 'success' | 'warning' | 'danger';

export type SliderMark = number | { value: number; label?: React.ReactNode };

interface SliderBaseProps {
	min?: number;
	max?: number;
	step?: number;
	unit?: string;
	/** Label text (can also be passed as children: <Slider ...>Volume</Slider>) */
	label?: React.ReactNode;
	/** Placement of label: 'top' (default), 'under', 'prefix', or 'suffix' */
	labelPosition?: LabelPosition;
	/** Shorthand alias for `label` */
	children?: React.ReactNode;
	formatValue?: (val: number) => string;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: SliderSize;
	/** Track & thumb geometry: 'pill' (default), 'rounded', or 'squircle' */
	shape?: SliderShape;
	/** Fill the track up to the active value (default true; set false for non-quantity settings like px/zoom) */
	fill?: boolean;
	/** Semantic fill/thumb accent color (default 'primary'), or 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #f59e0b"`) */
	accent?: AccentProp<SliderAccent>;
	/** Renders the active track fill using var(--accent-gradient) */
	gradient?: boolean;
	/** Animation profile for the active fill (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Minimal translucent track at rest that highlights on hover/drag */
	ghost?: boolean;
	/** Show the formatted current value beside the label (default true) */
	showValue?: boolean;
	/** Show min/max labels beneath the track (default true) */
	showBounds?: boolean;
	/** Show floating value pill above the active thumb while dragging (default true) */
	showTooltip?: boolean;
	/** Optional step tick marks (pass `true` for evenly spaced marks or an array of values/objects) */
	marks?: boolean | SliderMark[];
	/** Restrict dragging and keyboard stepping strictly to the configured `marks` stops (supports non-uniform mark arrays) */
	snapToMarks?: boolean;
	/** Defer `onChange` until pointer release while keeping the thumb & tooltip smooth during drag (ideal for layout/zoom/scale sliders) */
	commitOnRelease?: boolean;
	/** Native HTML form field name so the value is included automatically in `FormData` / `<form action>` submissions (range emits two entries for `getAll(name)`) */
	name?: string;
	disabled?: boolean;
	required?: boolean;
	/** Explicit invalid state (boolean) or inline error message string */
	error?: boolean | string;
	className?: string;
}

export interface SingleSliderProps extends SliderBaseProps {
	variant?: 'single';
	value: number;
	onChange: (value: number) => void;
	/** Called once when the user finishes dragging or steps via keyboard/mark click */
	onChangeEnd?: (value: number) => void;
}

export interface RangeSliderProps extends SliderBaseProps {
	variant: 'range';
	value: [number, number];
	onChange: (value: [number, number]) => void;
	/** Called once when the user finishes dragging or steps via keyboard/mark click */
	onChangeEnd?: (value: [number, number]) => void;
}

export type SliderProps = SingleSliderProps | RangeSliderProps;

const SLIDER_SIZES: Record<SliderSize, { track: string; thumb: string; hit: string; text: string }> = {
	sm: { track: 'h-1.5', thumb: 'h-4 w-4', hit: 'h-5', text: 'text-xs' },
	md: { track: 'h-2', thumb: 'h-5 w-5', hit: 'h-6', text: 'text-xs' },
	lg: { track: 'h-2.5', thumb: 'h-6 w-6', hit: 'h-7', text: 'text-sm' },
};

const TRACK_SHAPES: Record<SliderShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.1875rem]',
	bevel: 'rounded-[0.25rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]',
	pill: 'rounded-full',
	rounded: 'rounded-md',
	deep: 'rounded-[0.5rem]',
	squircle: 'rounded-[0.375rem] [corner-shape:squircle]',
};

const THUMB_SHAPES: Record<SliderShape, Record<SliderSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.0625rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.1875rem]', md: 'rounded-[0.25rem]', lg: 'rounded-[0.25rem]' },
	bevel: { sm: 'rounded-[0.25rem] [corner-shape:bevel]', md: 'rounded-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-[0.375rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
	rounded: { sm: 'rounded-[0.3125rem]', md: 'rounded-md', lg: 'rounded-lg' },
	deep: { sm: 'rounded-[0.4375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.75rem]' },
	squircle: {
		sm: 'rounded-[0.375rem] [corner-shape:squircle]',
		md: 'rounded-[0.5rem] [corner-shape:squircle]',
		lg: 'rounded-[0.625rem] [corner-shape:squircle]',
	},
};

const ACCENT_FILL_CLASSES: Record<SliderAccent, string> = {
	primary: 'bg-(--accent)',
	success: 'bg-(--accent-green)',
	warning: 'bg-(--accent-orange)',
	danger: 'bg-(--accent-red)',
};

const ACCENT_TEXT_CLASSES: Record<SliderAccent, string> = {
	primary: 'text-(--accent)',
	success: 'text-(--accent-green)',
	warning: 'text-(--accent-orange)',
	danger: 'text-(--accent-red)',
};

function getStepPrecision(step: number): number {
	const str = String(step);
	const dot = str.indexOf('.');
	return dot === -1 ? 0 : str.length - dot - 1;
}

function snapValue(raw: number, min: number, max: number, step: number): number {
	const safeStep = step > 0 && Number.isFinite(step) ? step : 1;
	const safeRaw = Number.isFinite(raw) ? raw : min;
	const clamped = Math.min(max, Math.max(min, safeRaw));
	const snapped = min + Math.round((clamped - min) / safeStep) * safeStep;
	const bounded = Math.min(max, Math.max(min, snapped));
	const precision = getStepPrecision(safeStep);
	return precision > 0 ? Number(bounded.toFixed(precision)) : Math.round(bounded);
}

function snapToMarkStops(raw: number, stops: number[]): number {
	let closest = stops[0];
	let bestDist = Math.abs(raw - closest);
	for (let i = 1; i < stops.length; i++) {
		const dist = Math.abs(raw - stops[i]);
		if (dist < bestDist) {
			bestDist = dist;
			closest = stops[i];
		}
	}
	return closest;
}

function valueToPercent(val: number, min: number, max: number): number {
	if (max <= min) return 0;
	return Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100));
}

export function Slider(props: SliderProps) {
	const {
		variant: explicitVariant = 'single',
		min = 0,
		max = 100,
		step = 1,
		unit = '',
		label,
		labelPosition,
		children,
		formatValue,
		size: explicitSize,
		shape: explicitShape,
		fill = true,
		accent: explicitAccent = 'primary',
		gradient = false,
		animate = false,
		glow = false,
		ghost = false,
		showValue = true,
		showBounds = true,
		showTooltip = true,
		marks,
		snapToMarks = false,
		commitOnRelease = false,
		name,
		disabled = false,
		required = false,
		error,
		className = '',
	} = props;

	const errorId = useId();
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const trackRef = useRef<HTMLDivElement>(null);
	const activeThumbRef = useRef<0 | 1 | null>(null);
	const draftRef = useRef<number | [number, number] | null>(null);
	const [draggingThumb, setDraggingThumb] = useState<0 | 1 | null>(null);
	const [draftValue, setDraftValue] = useState<number | [number, number] | null>(null);

	const variant: SliderVariant = explicitVariant === 'range' || explicitVariant === 'single' ? explicitVariant : 'single';
	const isRange = variant === 'range';
	const isInteractive = !disabled;
	const showFill = Boolean(fill);

	const size: SliderSize = explicitSize && explicitSize in SLIDER_SIZES ? explicitSize : controlSize;
	const fallbackShape: SliderShape = themeShape;
	const shape: SliderShape = explicitShape && explicitShape in TRACK_SHAPES ? explicitShape : fallbackShape;
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const accentOverride = resolveAccentOverride(explicitAccent);
	const accent: SliderAccent = !accentOverride.isCustom && explicitAccent && explicitAccent in ACCENT_FILL_CLASSES ? (explicitAccent as SliderAccent) : 'primary';
	const pos = resolveLabelPosition(labelPosition, 'top');
	const resolvedLabel = label ?? children;
	const showInvalid = Boolean(error);
	const errorText = typeof error === 'string' && error.trim() ? error : null;

	const format = useCallback((val: number) => (formatValue ? formatValue(val) : `${val}${unit}`), [formatValue, unit]);

	const resolvedMarks: Array<{ value: number; label?: React.ReactNode }> = (() => {
		if (!marks) return [];
		if (marks === true) {
			const span = max - min;
			if (span <= 0) return [];
			const rawCount = Math.round(span / (step || 1));
			if (rawCount > 0 && rawCount <= 10) {
				return Array.from({ length: rawCount + 1 }, (_, i) => ({ value: snapValue(min + i * step, min, max, step) }));
			}
			return [0, 0.25, 0.5, 0.75, 1].map((t) => ({ value: snapValue(min + t * span, min, max, step) }));
		}
		return marks.map((m) => (typeof m === 'number' ? { value: m } : m));
	})();

	const snapStops: number[] =
		snapToMarks && resolvedMarks.length > 0
			? Array.from(new Set(resolvedMarks.map((m) => Math.min(max, Math.max(min, m.value))))).sort((a, b) => a - b)
			: [];

	const normalizeValue = useCallback(
		(raw: number) => (snapStops.length > 0 ? snapToMarkStops(raw, snapStops) : snapValue(raw, min, max, step)),
		[max, min, snapStops, step]
	);

	const activeSourceValue = draftValue !== null ? draftValue : props.value;

	const rangeTuple: [number, number] = isRange
		? (() => {
				const raw = Array.isArray(activeSourceValue) ? activeSourceValue : [min, max];
				const a = normalizeValue(Number(raw[0] ?? min));
				const b = normalizeValue(Number(raw[1] ?? max));
				return a <= b ? [a, b] : [b, a];
			})()
		: [min, normalizeValue(typeof activeSourceValue === 'number' ? activeSourceValue : min)];

	const singleVal = rangeTuple[1];
	const lowPct = isRange ? valueToPercent(rangeTuple[0], min, max) : 0;
	const highPct = valueToPercent(rangeTuple[1], min, max);

	const emitThumbValue = useCallback(
		(thumbIndex: 0 | 1, rawValue: number, mode: 'drag' | 'commit' = 'commit') => {
			if (!isInteractive) return;
			const snapped = normalizeValue(rawValue);
			if (isRange) {
				const [low, high] = rangeTuple;
				const next: [number, number] = thumbIndex === 0 ? [Math.min(snapped, high), high] : [low, Math.max(snapped, low)];
				if (next[0] !== low || next[1] !== high) {
					if (mode === 'drag' && commitOnRelease) {
						draftRef.current = next;
						setDraftValue(next);
					} else {
						(props.onChange as (val: [number, number]) => void)?.(next);
						if (mode === 'commit') (props.onChangeEnd as ((val: [number, number]) => void) | undefined)?.(next);
					}
				}
			} else if (snapped !== singleVal) {
				if (mode === 'drag' && commitOnRelease) {
					draftRef.current = snapped;
					setDraftValue(snapped);
				} else {
					(props.onChange as ((val: number) => void) | undefined)?.(snapped);
					if (mode === 'commit') (props.onChangeEnd as ((val: number) => void) | undefined)?.(snapped);
				}
			}
		},
		[commitOnRelease, isInteractive, isRange, normalizeValue, props.onChange, props.onChangeEnd, rangeTuple, singleVal]
	);

	const clientXToValue = useCallback(
		(clientX: number): number => {
			const el = trackRef.current;
			if (!el) return min;
			const rect = el.getBoundingClientRect();
			if (rect.width <= 0) return min;
			const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
			return min + ratio * (max - min);
		},
		[max, min]
	);

	const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!isInteractive) return;
		e.preventDefault();
		const targetVal = clientXToValue(e.clientX);
		let thumbIdx: 0 | 1 = 1;
		if (isRange) {
			const distLow = Math.abs(targetVal - rangeTuple[0]);
			const distHigh = Math.abs(targetVal - rangeTuple[1]);
			thumbIdx = distLow < distHigh || (distLow === distHigh && targetVal < rangeTuple[0]) ? 0 : 1;
		}
		activeThumbRef.current = thumbIdx;
		setDraggingThumb(thumbIdx);
		e.currentTarget.setPointerCapture?.(e.pointerId);
		emitThumbValue(thumbIdx, targetVal, 'drag');
	};

	const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!isInteractive || activeThumbRef.current === null) return;
		emitThumbValue(activeThumbRef.current, clientXToValue(e.clientX), 'drag');
	};

	const handleTrackPointerUp = () => {
		const wasDragging = activeThumbRef.current !== null;
		activeThumbRef.current = null;
		setDraggingThumb(null);

		if (draftRef.current !== null) {
			const committed = draftRef.current;
			draftRef.current = null;
			setDraftValue(null);
			if (isRange && Array.isArray(committed)) {
				const propArr = Array.isArray(props.value) ? props.value : [min, max];
				if (committed[0] !== propArr[0] || committed[1] !== propArr[1]) {
					(props.onChange as (val: [number, number]) => void)?.(committed);
				}
				(props.onChangeEnd as ((val: [number, number]) => void) | undefined)?.(committed);
			} else if (!isRange && typeof committed === 'number') {
				if (committed !== props.value) {
					(props.onChange as ((val: number) => void) | undefined)?.(committed);
				}
				(props.onChangeEnd as ((val: number) => void) | undefined)?.(committed);
			}
			return;
		}

		if (wasDragging && !commitOnRelease) {
			if (isRange) {
				(props.onChangeEnd as ((val: [number, number]) => void) | undefined)?.(rangeTuple);
			} else {
				(props.onChangeEnd as ((val: number) => void) | undefined)?.(singleVal);
			}
		}
	};

	const handleThumbKeyDown = (thumbIdx: 0 | 1) => (e: React.KeyboardEvent<HTMLDivElement>) => {
		if (!isInteractive) return;
		const current = isRange ? rangeTuple[thumbIdx] : singleVal;
		let next: number | null = null;
		if (snapStops.length > 0) {
			const currentIdx = snapStops.indexOf(current);
			const safeIdx = currentIdx >= 0 ? currentIdx : snapStops.indexOf(snapToMarkStops(current, snapStops));
			const bigJump = Math.max(1, Math.round(snapStops.length / 4));
			if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = snapStops[Math.min(snapStops.length - 1, safeIdx + 1)];
			else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = snapStops[Math.max(0, safeIdx - 1)];
			else if (e.key === 'PageUp') next = snapStops[Math.min(snapStops.length - 1, safeIdx + bigJump)];
			else if (e.key === 'PageDown') next = snapStops[Math.max(0, safeIdx - bigJump)];
			else if (e.key === 'Home') next = isRange && thumbIdx === 1 ? rangeTuple[0] : snapStops[0];
			else if (e.key === 'End') next = isRange && thumbIdx === 0 ? rangeTuple[1] : snapStops[snapStops.length - 1];
		} else {
			const bigStep = step * 10;
			if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + step;
			else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - step;
			else if (e.key === 'PageUp') next = current + bigStep;
			else if (e.key === 'PageDown') next = current - bigStep;
			else if (e.key === 'Home') next = isRange && thumbIdx === 1 ? rangeTuple[0] : min;
			else if (e.key === 'End') next = isRange && thumbIdx === 0 ? rangeTuple[1] : max;
		}

		if (next !== null) {
			e.preventDefault();
			emitThumbValue(thumbIdx, next);
		}
	};

	const sizeSpec = SLIDER_SIZES[size];
	const trackShape = TRACK_SHAPES[shape];
	const thumbShape = THUMB_SHAPES[shape][size];
	const fillColorClass = showInvalid ? 'bg-(--accent-red)' : ACCENT_FILL_CLASSES[accent];
	const valueColorClass = showInvalid ? 'text-(--accent-red)' : ACCENT_TEXT_CLASSES[accent];
	const thumbRingClass = showInvalid
		? 'border-(--accent-red) focus-visible:ring-(--accent-red)'
		: 'border-(--background) ring-1 ring-(--accent)/40 focus-visible:ring-(--accent)';

	const displayValue = isRange ? `${format(rangeTuple[0])} – ${format(rangeTuple[1])}` : format(singleVal);
	const displayMin = format(min);
	const displayMax = format(max);

	const labelText =
		resolvedLabel !== undefined ? (
			<span className={`shrink-0 select-none font-semibold ${sizeSpec.text} ${showInvalid ? 'text-(--accent-red)' : 'text-(--text-muted)'}`}>
				{resolvedLabel}
				{required && (
					<span className="ml-0.5 text-(--accent-red)" aria-hidden="true">
						*
					</span>
				)}
			</span>
		) : null;

	const valueBadge = showValue ? (
		<span className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${valueColorClass}`}>{displayValue}</span>
	) : null;

	const renderThumb = (thumbIdx: 0 | 1, val: number, pct: number) => {
		const isDragging = draggingThumb === thumbIdx;
		const thumbLabel =
			typeof resolvedLabel === 'string'
				? isRange
					? `${resolvedLabel} (${thumbIdx === 0 ? 'minimum' : 'maximum'})`
					: resolvedLabel
				: isRange
					? thumbIdx === 0
						? 'Minimum value'
						: 'Maximum value'
					: 'Slider';

		return (
			<div
				key={thumbIdx}
				role="slider"
				tabIndex={disabled ? -1 : 0}
				aria-label={thumbLabel}
				aria-valuemin={isRange && thumbIdx === 1 ? rangeTuple[0] : min}
				aria-valuemax={isRange && thumbIdx === 0 ? rangeTuple[1] : max}
				aria-valuenow={val}
				aria-valuetext={format(val)}
				aria-disabled={disabled || undefined}
				aria-invalid={showInvalid ? 'true' : 'false'}
				aria-describedby={errorText ? errorId : undefined}
				onKeyDown={handleThumbKeyDown(thumbIdx)}
				onPointerDown={(e) => {
					if (!isInteractive) return;
					e.stopPropagation();
					activeThumbRef.current = thumbIdx;
					setDraggingThumb(thumbIdx);
					trackRef.current?.setPointerCapture?.(e.pointerId);
				}}
				style={{ left: `${pct}%` }}
				className={`absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 border-2 shadow-md transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-(--background) ${sizeSpec.thumb} ${thumbShape} ${fillColorClass} ${thumbRingClass} ${
					isDragging ? 'scale-115 shadow-[0_0_1rem_color-mix(in_srgb,var(--accent)_55%,transparent)]' : 'group-hover/slider:scale-105'
				} ${disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'}`}>
				{showTooltip && isDragging && (
					<span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-(--border)/15 bg-(--background)/95 px-2 py-0.5 font-mono text-[0.6875rem] font-bold text-(--text) shadow-lg backdrop-blur-md">
						{format(val)}
					</span>
				)}
			</div>
		);
	};

	const trackArea = (
		<div className="flex min-w-0 flex-1 flex-col gap-1.5">
			<div
				ref={trackRef}
				onPointerDown={handleTrackPointerDown}
				onPointerMove={handleTrackPointerMove}
				onPointerUp={handleTrackPointerUp}
				onPointerCancel={handleTrackPointerUp}
				className={`group/slider relative flex w-full select-none items-center touch-none ${sizeSpec.hit} ${
					disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
				}`}>
				{/* Track Background */}
				{(() => {
					const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient && !showInvalid, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });
					return (
						<div
							data-glow={anim.glowMode ?? undefined}
							className={`relative w-full overflow-hidden transition-colors ${sizeSpec.track} ${trackShape} ${
								ghost
									? 'bg-(--border)/12 group-hover/slider:bg-(--border)/20'
									: 'border border-(--border)/10 bg-(--border)/18 shadow-inner'
							} ${anim.glowClassName}`.trim()}>
							{/* Active Fill */}
							{showFill && (
								<div
									data-slider-fill="true"
									data-animate={anim.mode ?? undefined}
									data-glow={anim.glowMode ?? undefined}
									className={`absolute inset-y-0 transition-[background-color] ${trackShape} ${effectiveGradient && !showInvalid ? '' : fillColorClass} ${anim.motionClassName}`.trim()}
									style={{
										left: `${lowPct}%`,
										width: `${Math.max(0, highPct - lowPct)}%`,
										...(effectiveGradient && !showInvalid ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' } : undefined),
									}}
								/>
							)}
						</div>
					);
				})()}

				{/* Tick Marks */}
				{resolvedMarks.map((mark, idx) => {
					const pct = valueToPercent(mark.value, min, max);
					const isInFill = showFill && pct >= lowPct && pct <= highPct;
					return (
						<span
							key={`${mark.value}-${idx}`}
							aria-hidden="true"
							style={{ left: `${pct}%` }}
							className={`pointer-events-none absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors ${
								isInFill ? 'bg-(--accent-contrast)/75' : 'bg-(--border)/40'
							}`}
						/>
					);
				})}

				{/* Thumbs */}
				{isRange && renderThumb(0, rangeTuple[0], lowPct)}
				{renderThumb(1, rangeTuple[1], highPct)}
			</div>

			{/* Custom Mark Labels OR Min/Max Bounds */}
			{resolvedMarks.some((m) => m.label !== undefined) ? (
				<div className="relative h-4 w-full">
					{resolvedMarks.map((mark, idx) => {
						if (mark.label === undefined) return null;
						const pct = valueToPercent(mark.value, min, max);
						return (
							<button
								key={`${mark.value}-${idx}`}
								type="button"
								disabled={!isInteractive}
								onClick={() => emitThumbValue(isRange && Math.abs(mark.value - rangeTuple[0]) < Math.abs(mark.value - rangeTuple[1]) ? 0 : 1, mark.value)}
								style={{ left: `${pct}%` }}
								className="absolute top-0 -translate-x-1/2 cursor-pointer font-mono text-[0.625rem] font-medium text-(--text-muted) transition-colors hover:text-(--accent) disabled:pointer-events-none">
								{mark.label}
							</button>
						);
					})}
				</div>
			) : (
				showBounds && (
					<div className="flex items-center justify-between px-0.5 font-mono text-[0.625rem] text-(--text-muted)">
						<span>{displayMin}</span>
						<span>{displayMax}</span>
					</div>
				)
			)}
		</div>
	);

	const isHorizontal = pos === 'prefix' || pos === 'suffix';

	return (
		<div style={accentOverride.style} className={`flex w-full flex-col gap-1.5 ${className}`.trim()}>
			{name &&
				(isRange ? (
					<>
						<input type="hidden" name={name} value={String(rangeTuple[0])} disabled={disabled} />
						<input type="hidden" name={name} value={String(rangeTuple[1])} disabled={disabled} />
					</>
				) : (
					<input type="hidden" name={name} value={String(singleVal)} disabled={disabled} />
				))}
			{isHorizontal ? (
				<div className="flex w-full items-center gap-3">
					{pos === 'prefix' && labelText}
					{trackArea}
					{pos === 'suffix' && labelText}
					{valueBadge}
				</div>
			) : (
				<>
					{pos === 'top' && (labelText || valueBadge) && (
						<div className="flex items-center justify-between gap-2">
							{labelText ?? <span />}
							{valueBadge}
						</div>
					)}
					{trackArea}
					{pos === 'under' && (labelText || valueBadge) && (
						<div className="flex items-center justify-between gap-2">
							{labelText ?? <span />}
							{valueBadge}
						</div>
					)}
				</>
			)}
			{errorText && (
				<p id={errorId} className="flex items-center gap-1.5 px-1 text-xs font-medium text-(--accent-red)">
					<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
					<span>{errorText}</span>
				</p>
			)}
		</div>
	);
}
