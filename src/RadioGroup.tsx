/** @format */

'use client';

import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { Selector, type SelectorOption } from './Selector';
import { Tooltip } from './Tooltip';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const COLLAPSE_HYSTERESIS_PX = 16;

export type RadioGroupVariant = 'radio' | 'pill' | 'segmented' | 'card';
export type RadioGroupSize = 'sm' | 'md' | 'lg';
export type RadioGroupShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type RadioGroupOrientation = 'horizontal' | 'vertical';

export interface RadioOption<T extends string = string> {
	value: T;
	label: React.ReactNode;
	description?: React.ReactNode;
	icon?: React.ReactNode;
	badge?: React.ReactNode;
	/** Optional swatch/accent hex or CSS color for this choice */
	color?: string;
	disabled?: boolean;
}

export interface RadioGroupProps<T extends string = string> {
	/** Selectable mutually exclusive choices */
	options: readonly RadioOption<T>[];
	/** Controlled active option value */
	value?: T;
	/** Initial value when uncontrolled */
	defaultValue?: T;
	/** Fired whenever the user picks a different option */
	onChange?: (value: T) => void;
	/** Native HTML form field name (participates directly in FormData / Server Actions) */
	name?: string;
	/** Visual presentation: `'radio'` (classic dot), `'pill'` (wrap chips), `'segmented'` (connected sliding track), or `'card'` (rich option cards) */
	variant?: RadioGroupVariant;
	/** Control density; inherits `controlSize` from ThemeProvider when omitted */
	size?: RadioGroupSize;
	/** Corner geometry; inherits `--shape` from ThemeProvider when omitted */
	shape?: RadioGroupShape;
	/** Layout axis (defaults to `'horizontal'` for `pill`/`segmented` and `'vertical'` for `radio`/`card`) */
	orientation?: RadioGroupOrientation;
	/** Optional fixed grid column count (ideal for `variant="card"` or compact grids) */
	columns?: 1 | 2 | 3 | 4;
	/** Stretch `segmented` track or grid full width */
	fullWidth?: boolean;
	/** Hide outer fill/border at rest while preserving hover & active state */
	ghost?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Render compact icon-only options with Xernerx `<Tooltip>` labels (best on `segmented` / `pill`) */
	iconOnly?: boolean;
	/** Automatically collapse horizontal non-icon `segmented` groups into a `<Selector>` when too narrow to fit cleanly. */
	collapseToSelector?: boolean;
	/** Paint active `segmented` / `pill` indicator using `var(--accent-gradient)` */
	gradient?: boolean;
	/** Animation profile for active gradient indicator (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`) */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility for `segmented`, `pill`, or `card` variants: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Accessible fieldset legend / visible group label */
	label?: React.ReactNode;
	/** Supporting copy shown below the group label */
	description?: React.ReactNode;
	/** Accessible name fallback when `label` is omitted */
	ariaLabel?: string;
	'aria-label'?: string;
	required?: boolean;
	disabled?: boolean;
	/** Explicit invalid state (boolean) or inline error message string */
	error?: boolean | string;
	className?: string;
	optionClassName?: string;
}

const VALID_VARIANTS: ReadonlySet<string> = new Set(['radio', 'pill', 'segmented', 'card']);
const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);
const VALID_SIZES: ReadonlySet<string> = new Set(['sm', 'md', 'lg']);

const SEGMENTED_CONTAINER_SIZES: Record<RadioGroupSize, { pad: string; height: string; item: string; iconItem: string }> = {
	sm: { pad: 'p-1 gap-1', height: 'h-8', item: 'h-full px-3 text-xs gap-1.5', iconItem: 'h-full aspect-square p-0 shrink-0' },
	md: { pad: 'p-1 gap-1', height: 'h-10', item: 'h-full px-4 text-sm gap-2', iconItem: 'h-full aspect-square p-0 shrink-0' },
	lg: { pad: 'p-1.5 gap-1.5', height: 'h-12', item: 'h-full px-5 text-base gap-2.5', iconItem: 'h-full aspect-square p-0 shrink-0' },
};

const SEGMENTED_CONTAINER_SHAPES: Record<RadioGroupShape, Record<RadioGroupSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[1rem] rounded-bl-[1rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-xl', md: 'rounded-2xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[1rem]', md: 'rounded-[1.25rem]', lg: 'rounded-[1.5rem]' },
	squircle: {
		sm: 'rounded-[0.875rem] [corner-shape:squircle]',
		md: 'rounded-[1.125rem] [corner-shape:squircle]',
		lg: 'rounded-[1.375rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

const SEGMENTED_ITEM_SHAPES: Record<RadioGroupShape, Record<RadioGroupSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.25rem]', md: 'rounded-[0.375rem]', lg: 'rounded-[0.375rem]' },
	bevel: { sm: 'rounded-[0.375rem] [corner-shape:bevel]', md: 'rounded-[0.5rem] [corner-shape:bevel]', lg: 'rounded-[0.5rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-lg', md: 'rounded-xl', lg: 'rounded-xl' },
	deep: { sm: 'rounded-[0.75rem]', md: 'rounded-[1rem]', lg: 'rounded-[1rem]' },
	squircle: {
		sm: 'rounded-[0.625rem] [corner-shape:squircle]',
		md: 'rounded-[0.8125rem] [corner-shape:squircle]',
		lg: 'rounded-[1rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

const PILL_SIZES: Record<RadioGroupSize, { base: string; iconOnly: string }> = {
	sm: { base: 'h-8 px-3 text-xs gap-1.5', iconOnly: 'h-8 w-8 p-0' },
	md: { base: 'h-10 px-4 text-sm gap-2', iconOnly: 'h-10 w-10 p-0' },
	lg: { base: 'h-12 px-5 text-base gap-2.5', iconOnly: 'h-12 w-12 p-0' },
};

const PILL_SHAPES: Record<RadioGroupShape, Record<RadioGroupSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.25rem]', md: 'rounded-[0.375rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.375rem] [corner-shape:bevel]', md: 'rounded-[0.5rem] [corner-shape:bevel]', lg: 'rounded-[0.625rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-lg', md: 'rounded-xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[0.75rem]', md: 'rounded-[1rem]', lg: 'rounded-[1.25rem]' },
	squircle: {
		sm: 'rounded-[0.6875rem] [corner-shape:squircle]',
		md: 'rounded-[0.9375rem] [corner-shape:squircle]',
		lg: 'rounded-[1.25rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

const CARD_SIZES: Record<RadioGroupSize, { pad: string; title: string }> = {
	sm: { pad: 'p-3 gap-2.5', title: 'text-xs' },
	md: { pad: 'p-4 gap-3', title: 'text-sm' },
	lg: { pad: 'p-5 gap-3.5', title: 'text-base' },
};

const CARD_SHAPES: Record<RadioGroupShape, Record<RadioGroupSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[1rem] rounded-bl-[1rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-xl', md: 'rounded-2xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[1rem]', md: 'rounded-[1.25rem]', lg: 'rounded-[1.5rem]' },
	squircle: {
		sm: 'rounded-[0.875rem] [corner-shape:squircle]',
		md: 'rounded-[1.125rem] [corner-shape:squircle]',
		lg: 'rounded-[1.375rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-2xl', md: 'rounded-2xl', lg: 'rounded-3xl' },
};

const DOT_SIZES: Record<RadioGroupSize, { outer: string; inner: string; text: string }> = {
	sm: { outer: 'h-4 w-4', inner: 'h-2 w-2', text: 'text-xs' },
	md: { outer: 'h-5 w-5', inner: 'h-2.5 w-2.5', text: 'text-sm' },
	lg: { outer: 'h-6 w-6', inner: 'h-3 w-3', text: 'text-base' },
};

const GRID_COLUMNS: Record<1 | 2 | 3 | 4, string> = {
	1: 'grid-cols-1',
	2: 'grid-cols-1 sm:grid-cols-2',
	3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
	4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

function getOptionText(label: React.ReactNode, fallback: string): string {
	if (typeof label === 'string') return label;
	if (typeof label === 'number') return String(label);
	return fallback;
}

/**
 * Accessible mutually exclusive choice group powered by native `<input type="radio">` elements inside a `<fieldset role="radiogroup">`.
 * Supports native `FormData` (`name`), constraint validation (`required`, `error`), arrow-key roving focus, form reset,
 * and 4 unified Xernerx variants: `'radio'`, `'pill'`, `'segmented'`, and `'card'`.
 */
export function RadioGroup<T extends string = string>({
	options,
	value: controlledValue,
	defaultValue,
	onChange,
	name,
	variant: explicitVariant = 'radio',
	size: explicitSize,
	shape: explicitShape,
	orientation: explicitOrientation,
	columns,
	fullWidth = false,
	ghost = false,
	accent,
	iconOnly = false,
	collapseToSelector,
	gradient = false,
	animate = false,
	glow = false,
	border,
	borderVariant,
	label,
	description,
	ariaLabel,
	'aria-label': ariaLabelAttr,
	required = false,
	disabled = false,
	error,
	className = '',
	optionClassName = '',
}: RadioGroupProps<T>) {
	const groupId = useId();
	const descId = `${groupId}-desc`;
	const errorId = `${groupId}-err`;
	const fieldsetRef = useRef<HTMLFieldSetElement>(null);
	const trackRef = useRef<HTMLDivElement>(null);
	const firstRadioRef = useRef<HTMLInputElement | null>(null);
	const requiredWidthRef = useRef(0);
	const collapsedAtRowWidthRef = useRef(0);
	const [isCollapsed, setIsCollapsed] = useState(false);
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();

	const variant: RadioGroupVariant = explicitVariant && VALID_VARIANTS.has(explicitVariant) ? explicitVariant : 'radio';
	const size: RadioGroupSize = explicitSize && VALID_SIZES.has(explicitSize) ? explicitSize : controlSize;
	const defaultShape: RadioGroupShape = themeShape;
	const shape: RadioGroupShape = explicitShape && VALID_SHAPES.has(explicitShape) ? explicitShape : defaultShape;
	const orientation: RadioGroupOrientation =
		explicitOrientation === 'horizontal' || explicitOrientation === 'vertical'
			? explicitOrientation
			: variant === 'pill' || variant === 'segmented'
				? 'horizontal'
				: 'vertical';

	const isControlled = controlledValue !== undefined;
	const [internalValue, setInternalValue] = useState<string>(defaultValue ?? '');
	const [interacted, setInteracted] = useState(false);

	const activeValue = isControlled ? controlledValue : internalValue;
	const resolvedName = name ?? `xrx-radio-${groupId}`;
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const accentOverride = resolveAccentOverride(accent);
	const isRequiredMissing = Boolean(required && !activeValue);
	const showInvalid = Boolean(error) || (interacted && isRequiredMissing);
	const errorText = typeof error === 'string' && error.trim() ? error : null;
	const resolvedDescribedBy = [description ? descId : undefined, errorText ? errorId : undefined].filter(Boolean).join(' ') || undefined;
	const canCollapse = (collapseToSelector ?? (variant === 'segmented' && orientation === 'horizontal' && !iconOnly)) && variant === 'segmented' && orientation === 'horizontal' && !columns && options.length > 1;

	const optionsSignature = useMemo(
		() => `${size}|${variant}|${fullWidth ? '1' : '0'}|${iconOnly ? '1' : '0'}|${options.map((o) => `${o.value}:${typeof o.label === 'string' ? o.label : ''}:${o.icon ? '1' : '0'}`).join(',')}`,
		[options, size, variant, fullWidth, iconOnly]
	);

	const selectorOptions: SelectorOption<T>[] = useMemo(
		() =>
			options.map((option) => ({
				value: option.value,
				label: option.label,
				icon: option.icon,
				badge: option.badge,
				color: option.color,
				disabled: Boolean(disabled || option.disabled),
			})),
		[options, disabled]
	);

	useIsomorphicLayoutEffect(() => {
		requiredWidthRef.current = 0;
		collapsedAtRowWidthRef.current = 0;
		setIsCollapsed(false);
	}, [optionsSignature, canCollapse]);

	useIsomorphicLayoutEffect(() => {
		if (!canCollapse) {
			if (isCollapsed) setIsCollapsed(false);
			return;
		}
		const fieldsetEl = fieldsetRef.current;
		if (!fieldsetEl) return;

		const getRowEl = (): HTMLElement => {
			const parentEl = fieldsetEl.parentElement;
			if (!parentEl) return fieldsetEl;
			const parentStyle = window.getComputedStyle(parentEl);
			const parentIsFlex = parentStyle.display === 'flex' || parentStyle.display === 'inline-flex';
			const parentIsCol = parentIsFlex && (parentStyle.flexDirection === 'column' || parentStyle.flexDirection === 'column-reverse');
			const parentIsSingleWrapper = !parentIsFlex && parentEl.children.length === 1;
			if ((parentIsCol || parentIsSingleWrapper) && parentEl.parentElement) return parentEl.parentElement;
			return parentEl;
		};

		const getAvailableWidth = (): number => {
			if (!isCollapsed) {
				return trackRef.current ? Math.min(fieldsetEl.clientWidth, trackRef.current.clientWidth) : fieldsetEl.clientWidth;
			}
			if (fullWidth) return fieldsetEl.clientWidth;
			const parentEl = fieldsetEl.parentElement;
			if (!parentEl) return fieldsetEl.clientWidth;
			const parentStyle = window.getComputedStyle(parentEl);
			const parentIsFlex = parentStyle.display === 'flex' || parentStyle.display === 'inline-flex';
			const parentIsCol = parentIsFlex && (parentStyle.flexDirection === 'column' || parentStyle.flexDirection === 'column-reverse');
			const parentIsSingleWrapper = !parentIsFlex && parentEl.children.length === 1;
			const parentPadX = (parseFloat(parentStyle.paddingLeft) || 0) + (parseFloat(parentStyle.paddingRight) || 0);
			let available = parentIsFlex && !parentIsCol && parentStyle.flexWrap !== 'wrap' ? fieldsetEl.clientWidth : Math.max(fieldsetEl.clientWidth, parentEl.clientWidth - parentPadX);

			// When a collapsed control sits inside a shrink-to-fit column or single-child wrapper of a flex row (e.g. toolbar or Card headerActions), inspect the row's free space.
			const rowEl = (parentIsCol || parentIsSingleWrapper) && parentEl.parentElement ? parentEl.parentElement : parentEl;
			const rowItem = (parentIsCol || parentIsSingleWrapper) && parentEl.parentElement ? parentEl : fieldsetEl;
			if (rowEl) {
				const rowStyle = window.getComputedStyle(rowEl);
				const rowIsFlex = rowStyle.display === 'flex' || rowStyle.display === 'inline-flex';
				const rowIsHorizontal = rowIsFlex && rowStyle.flexDirection !== 'column' && rowStyle.flexDirection !== 'column-reverse';
				if (rowIsHorizontal) {
					const rowPadX = (parseFloat(rowStyle.paddingLeft) || 0) + (parseFloat(rowStyle.paddingRight) || 0);
					const rowInner = Math.max(0, rowEl.clientWidth - rowPadX);
					const gap = parseFloat(rowStyle.columnGap || rowStyle.gap) || 0;
					const siblings = Array.from(rowEl.children).filter((child) => {
						if (child === rowItem || !(child instanceof HTMLElement)) return false;
						return window.getComputedStyle(child).display !== 'none';
					}) as HTMLElement[];
					const siblingsWidth = siblings.reduce((sum, child) => sum + child.getBoundingClientRect().width, 0);
					const freeInRow = rowInner - siblingsWidth - gap * siblings.length;
					if (rowStyle.flexWrap === 'wrap') {
						available = Math.max(available, rowInner);
					} else {
						available = Math.max(available, freeInRow);
					}
				}
			}

			return available;
		};

		const measure = (allowExpand: boolean) => {
			const available = getAvailableWidth();
			if (available <= 0) return;

			if (!isCollapsed) {
				const trackEl = trackRef.current;
				if (!trackEl) return;
				const needed = Math.ceil(trackEl.scrollWidth);
				if (needed > available + 1) {
					requiredWidthRef.current = needed;
					collapsedAtRowWidthRef.current = getRowEl().clientWidth;
					setIsCollapsed(true);
				}
				return;
			}

			if (!allowExpand) return;
			const currentRowWidth = getRowEl().clientWidth;
			const rowActuallyGrew = collapsedAtRowWidthRef.current <= 0 || currentRowWidth > collapsedAtRowWidthRef.current + 12;
			if (rowActuallyGrew && requiredWidthRef.current > 0 && available >= requiredWidthRef.current + COLLAPSE_HYSTERESIS_PX) {
				setIsCollapsed(false);
			}
		};

		// Collapse synchronously before paint so overflow never flashes; only re-expand after an actual resize.
		if (!isCollapsed) measure(false);

		let rafId: number | null = null;
		const scheduleMeasure = () => {
			if (rafId !== null) window.cancelAnimationFrame(rafId);
			rafId = window.requestAnimationFrame(() => {
				rafId = null;
				measure(true);
			});
		};

		const observers: ResizeObserver[] = [];
		if (typeof ResizeObserver !== 'undefined') {
			const ro = new ResizeObserver(scheduleMeasure);
			ro.observe(fieldsetEl);
			if (!fullWidth && fieldsetEl.parentElement) {
				ro.observe(fieldsetEl.parentElement);
				if (fieldsetEl.parentElement.parentElement) ro.observe(fieldsetEl.parentElement.parentElement);
			}
			observers.push(ro);
		}
		window.addEventListener('resize', scheduleMeasure);
		const fontsReady = typeof document !== 'undefined' ? document.fonts?.ready : undefined;
		let cancelled = false;
		fontsReady?.then(() => {
			if (!cancelled) scheduleMeasure();
		});

		return () => {
			cancelled = true;
			if (rafId !== null) window.cancelAnimationFrame(rafId);
			for (const ro of observers) ro.disconnect();
			window.removeEventListener('resize', scheduleMeasure);
		};
	}, [canCollapse, isCollapsed, fullWidth, optionsSignature]);

	const anim = resolveXernerxAnimation(animate, {
		isGradient: effectiveGradient,
		defaultNonGradient: 'glow',
		globalAnimate: themeAnimate,
		glow,
		globalGlow: themeGlow,
	});
	const resolvedBorder = resolveXernerxBorder(border, borderVariant);

	useEffect(() => {
		const el = firstRadioRef.current;
		if (!el || typeof el.setCustomValidity !== 'function') return;
		const customMsg = typeof error === 'string' && error.trim() ? error : error ? 'Invalid selection' : '';
		el.setCustomValidity(customMsg);
	}, [error]);

	useEffect(() => {
		const form = fieldsetRef.current?.closest('form');
		if (!form) return;
		const handleReset = () => {
			setInteracted(false);
			if (!isControlled) setInternalValue(defaultValue ?? '');
		};
		form.addEventListener('reset', handleReset);
		return () => form.removeEventListener('reset', handleReset);
	}, [isControlled, defaultValue]);

	const handleSelect = (next: T, optionDisabled?: boolean) => {
		if (disabled || optionDisabled) return;
		setInteracted(true);
		if (!isControlled) setInternalValue(next);
		onChange?.(next);
	};

	const handleInvalid = (e: React.FormEvent<HTMLInputElement>) => {
		e.preventDefault();
		setInteracted(true);
	};

	const firstEnabledIdx = options.findIndex((o) => !o.disabled);

	const layoutClass = columns
		? `grid ${GRID_COLUMNS[columns]} gap-3`
		: variant === 'segmented'
			? orientation === 'vertical'
				? 'flex flex-col items-stretch'
				: canCollapse
					? 'inline-flex items-center overflow-hidden max-w-full'
					: fullWidth
						? 'inline-flex items-center overflow-x-auto overflow-y-hidden no-scrollbar'
						: 'inline-flex items-center overflow-hidden shrink-0'
			: orientation === 'horizontal'
				? 'flex flex-wrap items-center gap-2'
				: 'flex flex-col gap-2';

	const renderRadioDot = (checked: boolean, invalid: boolean, color?: string) => {
		const dotSpec = DOT_SIZES[size];
		return (
			<span
				aria-hidden="true"
				style={checked && color ? { borderColor: color } : undefined}
				className={`relative inline-flex shrink-0 items-center justify-center rounded-full border-2 transition-all duration-150 ${dotSpec.outer} ${
					invalid
						? 'border-(--accent-red)'
						: checked
							? 'border-(--accent) bg-(--accent)/12 shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent)_28%,transparent)]'
							: 'border-(--border)/35 bg-(--background)/70 group-hover/radio:border-(--accent)/55'
				}`}>
				<span
					style={checked && color ? { backgroundColor: color } : undefined}
					className={`rounded-full transition-transform duration-150 ${dotSpec.inner} ${
						invalid ? 'bg-(--accent-red)' : 'bg-(--accent)'
					} ${checked ? 'scale-100' : 'scale-0'}`}
				/>
			</span>
		);
	};

	const renderOptionInput = (option: RadioOption<T>, idx: number, checked: boolean, isOptionDisabled: boolean) => (
		<input
			ref={idx === (firstEnabledIdx >= 0 ? firstEnabledIdx : 0) ? firstRadioRef : undefined}
			type="radio"
			name={resolvedName}
			value={option.value}
			checked={checked}
			disabled={isOptionDisabled}
			required={required}
			aria-invalid={showInvalid ? 'true' : 'false'}
			aria-label={iconOnly ? getOptionText(option.label, option.value) : undefined}
			onChange={() => handleSelect(option.value, option.disabled)}
			onBlur={() => setInteracted(true)}
			onInvalid={handleInvalid}
			className="peer sr-only"
		/>
	);

	const wrapTooltip = (option: RadioOption<T>, node: React.ReactElement, isOptionDisabled: boolean) => {
		if (!iconOnly) return node;
		return (
			<Tooltip key={option.value} content={option.label} position={orientation === 'vertical' ? 'right' : 'bottom'} shape={shape} disabled={isOptionDisabled} className={variant === 'segmented' && orientation === 'horizontal' ? 'h-full shrink-0' : ''}>
				{node}
			</Tooltip>
		);
	};

	const segSpec = SEGMENTED_CONTAINER_SIZES[size];
	const segContainerRadius = variant === 'segmented' ? (orientation === 'vertical' && shape === 'pill' ? 'rounded-3xl' : SEGMENTED_CONTAINER_SHAPES[shape][size]) : '';
	const segItemRadius = variant === 'segmented' ? SEGMENTED_ITEM_SHAPES[shape][size] : '';
	const segContainerSurface =
		variant === 'segmented'
			? ghost
				? `border ${showInvalid ? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/20' : 'border-transparent'} bg-transparent`
				: `border ${showInvalid ? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/20' : 'border-(--border)/12'} bg-(--foreground)/30 backdrop-blur-md`
			: '';

	const groupBody = isCollapsed ? (
		<Selector<T>
			variant="single"
			size={size}
			shape={shape}
			ghost={ghost}
			accent={accent}
			gradient={gradient}
			animate={animate}
			glow={glow}
			border={border}
			borderVariant={borderVariant}
			name={name}
			required={required}
			error={showInvalid}
			disabled={disabled}
			value={activeValue as T}
			onChange={(next) => handleSelect(next)}
			options={selectorOptions}
			className="w-full"
		/>
	) : (
		<div
			ref={trackRef}
			data-border={variant === 'segmented' ? resolvedBorder.mode ?? undefined : undefined}
			data-border-variant={variant === 'segmented' && resolvedBorder.mode ? resolvedBorder.variant : undefined}
			className={`${layoutClass} ${
				variant === 'segmented'
					? `${segSpec.pad} ${orientation === 'horizontal' ? segSpec.height : ''} ${segContainerRadius} ${segContainerSurface} ${resolvedBorder.className} ${fullWidth ? 'flex w-full' : canCollapse ? 'w-fit max-w-full' : 'w-fit shrink-0'}`
					: fullWidth
						? 'w-full'
						: ''
			}`.trim()}>
			{options.map((option, idx) => {
				const isChecked = activeValue === option.value;
				const isOptionDisabled = Boolean(disabled || option.disabled);
				const hasColor = Boolean(option.color);

				if (variant === 'segmented') {
					const labelEl = (
						<label
							key={iconOnly ? undefined : option.value}
							data-checked={isChecked ? 'true' : undefined}
							className={`group/radio relative z-10 ${fullWidth && orientation === 'horizontal' && !iconOnly ? 'flex-1' : ''} inline-flex cursor-pointer select-none items-center ${
								orientation === 'vertical' && !iconOnly ? 'justify-start text-left' : 'justify-center'
							} whitespace-nowrap font-bold transition-colors duration-200 has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-(--accent) ${segItemRadius} ${
								orientation === 'vertical'
									? iconOnly
										? size === 'sm'
											? 'h-8 w-8 p-0'
											: size === 'lg'
												? 'h-12 w-12 p-0'
												: 'h-10 w-10 p-0'
										: size === 'sm'
											? 'px-3 py-1.5 text-xs gap-1.5'
											: size === 'lg'
												? 'px-5 py-2.5 text-base gap-2.5'
												: 'px-4 py-2 text-sm gap-2'
									: iconOnly
										? segSpec.iconItem
										: segSpec.item
							} ${
								isChecked
									? 'text-(--accent-contrast)'
									: 'text-(--text-muted) hover:bg-(--border)/8 hover:text-(--text)'
							} ${isOptionDisabled ? 'cursor-not-allowed opacity-40' : ''} ${optionClassName}`.trim()}>
							{renderOptionInput(option, idx, isChecked, isOptionDisabled)}
							{isChecked && (
								<motion.span
									aria-hidden="true"
									layoutId={`xrx-radio-seg-${groupId}`}
									data-animate={effectiveGradient ? anim.mode ?? undefined : undefined}
									data-glow={anim.glowMode ?? undefined}
									style={effectiveGradient ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' } : undefined}
									className={`pointer-events-none absolute inset-0 -z-10 ${segItemRadius} ${
										effectiveGradient ? '' : 'bg-(--accent)'
									} shadow-[0_0_0.9375rem_color-mix(in_srgb,var(--accent)_30%,transparent)] ${effectiveGradient ? anim.className : anim.glowClassName}`.trim()}
									transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
								/>
							)}
							{hasColor && !iconOnly && (
								<span
									aria-hidden="true"
									className={`relative z-10 h-2 w-2 shrink-0 rounded-full ${isChecked ? 'ring-1 ring-white/60' : ''}`}
									style={{ backgroundColor: option.color }}
								/>
							)}
							{option.icon && <span className="relative z-10 flex shrink-0 items-center justify-center">{option.icon}</span>}
							{!iconOnly && <span className="relative z-10">{option.label}</span>}
							{!iconOnly && option.badge && <span className="relative z-10 flex shrink-0 items-center">{option.badge}</span>}
						</label>
					);
					return wrapTooltip(option, labelEl, isOptionDisabled);
				}

				if (variant === 'pill') {
					const pillSize = iconOnly ? PILL_SIZES[size].iconOnly : PILL_SIZES[size].base;
					const pillRadius = PILL_SHAPES[shape][size];
					const pillStyle: React.CSSProperties | undefined =
						isChecked && effectiveGradient
							? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' }
							: isChecked && hasColor
								? {
										color: option.color,
										borderColor: option.color,
										backgroundColor: `color-mix(in srgb, ${option.color} 15%, transparent)`,
									}
								: undefined;
					const pillSurface = isChecked
						? effectiveGradient
							? `border-white/15 text-(--accent-contrast) shadow-xs ${anim.className}`
							: hasColor
								? 'shadow-xs'
								: `border-(--accent) bg-(--accent) text-(--accent-contrast) shadow-[0_0_0.875rem_color-mix(in_srgb,var(--accent)_30%,transparent)] ${anim.glowClassName}`
						: ghost
							? 'border-transparent bg-transparent text-(--text-muted) hover:bg-(--border)/10 hover:text-(--text)'
							: showInvalid
								? 'border-(--accent-red)/50 bg-(--foreground)/25 text-(--text) hover:border-(--accent-red)'
								: 'border-(--border)/15 bg-(--foreground)/25 text-(--text-muted) hover:border-(--accent)/45 hover:text-(--text)';

					const labelEl = (
						<label
							key={iconOnly ? undefined : option.value}
							data-checked={isChecked ? 'true' : undefined}
							data-glow={isChecked ? anim.glowMode ?? undefined : undefined}
							data-border={resolvedBorder.mode ?? undefined}
							data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
							style={pillStyle}
							className={`group/radio relative inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap border font-semibold transition-all duration-150 has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-(--accent) has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-(--background) ${pillSize} ${pillRadius} ${pillSurface} ${resolvedBorder.className} ${
								isOptionDisabled ? 'cursor-not-allowed opacity-45' : 'active:scale-[0.98]'
							} ${optionClassName}`.trim()}>
							{renderOptionInput(option, idx, isChecked, isOptionDisabled)}
							{hasColor && !isChecked && !iconOnly && (
								<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
							)}
							{hasColor && isChecked && !effectiveGradient && !iconOnly && (
								<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
							)}
							{option.icon && <span className="flex shrink-0 items-center justify-center">{option.icon}</span>}
							{!iconOnly && <span>{option.label}</span>}
							{!iconOnly && option.badge && <span className="flex shrink-0 items-center">{option.badge}</span>}
						</label>
					);
					return wrapTooltip(option, labelEl, isOptionDisabled);
				}

				if (variant === 'card') {
					const cardSize = CARD_SIZES[size];
					const cardRadius = CARD_SHAPES[shape][size];
					const cardSurface = isChecked
						? showInvalid
							? 'border-(--accent-red)/75 bg-(--accent-red)/8 ring-2 ring-(--accent-red)/20'
							: 'border-(--accent)/55 bg-(--accent)/10 ring-1 ring-(--accent)/25 shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent)_14%,transparent)]'
						: ghost
							? 'border-transparent bg-transparent hover:bg-(--border)/8'
							: showInvalid
								? 'border-(--accent-red)/55 bg-(--foreground)/25 hover:border-(--accent-red)'
								: 'border-(--border)/12 bg-(--foreground)/25 hover:border-(--accent)/40 hover:bg-(--foreground)/40';

					return (
						<label
							key={option.value}
							data-checked={isChecked ? 'true' : undefined}
							data-border={resolvedBorder.mode ?? undefined}
							data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
							className={`group/radio relative flex w-full cursor-pointer select-none items-start border text-left transition-all duration-150 has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-(--accent) has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-(--background) ${cardSize.pad} ${cardRadius} ${cardSurface} ${resolvedBorder.className} ${
								isOptionDisabled ? 'cursor-not-allowed opacity-45' : ''
							} ${optionClassName}`.trim()}>
							{renderOptionInput(option, idx, isChecked, isOptionDisabled)}
							<span className="mt-0.5 flex shrink-0 items-center">{renderRadioDot(isChecked, showInvalid && isChecked, option.color)}</span>
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<div className="flex flex-wrap items-center gap-2">
									{option.icon && (
										<span className={`flex shrink-0 items-center ${isChecked ? 'text-(--accent)' : 'text-(--text-muted)'}`}>{option.icon}</span>
									)}
									{hasColor && !option.icon && (
										<span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
									)}
									<span className={`font-semibold text-(--text) ${cardSize.title}`}>{option.label}</span>
									{option.badge && <span className="flex shrink-0 items-center">{option.badge}</span>}
								</div>
								{option.description && <p className="text-xs leading-relaxed text-(--text-muted)">{option.description}</p>}
							</div>
						</label>
					);
				}

				// Default: classic 'radio' variant
				const dotSpec = DOT_SIZES[size];
				return (
					<label
						key={option.value}
						data-checked={isChecked ? 'true' : undefined}
						className={`group/radio relative inline-flex cursor-pointer select-none items-start gap-2.5 rounded-lg py-1 transition-colors has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-(--accent) has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-(--background) ${
							orientation === 'horizontal' ? 'pr-2' : ''
						} ${isOptionDisabled ? 'cursor-not-allowed opacity-45' : ''} ${optionClassName}`.trim()}>
						{renderOptionInput(option, idx, isChecked, isOptionDisabled)}
						<span className="mt-0.5 flex shrink-0 items-center">{renderRadioDot(isChecked, showInvalid, option.color)}</span>
						<span className="flex min-w-0 flex-col gap-0.5">
							<span className={`inline-flex flex-wrap items-center gap-2 font-medium leading-snug ${showInvalid && !isChecked ? 'text-(--accent-red)' : 'text-(--text)'} ${dotSpec.text}`}>
								{option.icon && <span className="flex shrink-0 items-center opacity-80">{option.icon}</span>}
								{hasColor && !option.icon && <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />}
								<span>{option.label}</span>
								{option.badge && <span className="flex shrink-0 items-center">{option.badge}</span>}
							</span>
							{option.description && <span className="text-xs leading-relaxed text-(--text-muted)">{option.description}</span>}
						</span>
					</label>
				);
			})}
		</div>
	);

	const resolvedAriaLabel = label === undefined ? (ariaLabel ?? ariaLabelAttr) : undefined;

	return (
		<fieldset
			ref={fieldsetRef}
			role="radiogroup"
			data-xrx-radio-collapsed={isCollapsed ? 'true' : undefined}
			disabled={disabled}
			aria-label={resolvedAriaLabel}
			aria-required={required || undefined}
			aria-invalid={showInvalid ? 'true' : 'false'}
			aria-describedby={resolvedDescribedBy}
			style={accentOverride.style}
			className={`m-0 flex min-w-0 max-w-full flex-col border-0 p-0 ${fullWidth || isCollapsed ? 'w-full' : ''} ${className}`.trim()}>
			{label !== undefined && (
				<legend className={`mb-1.5 select-none p-0 text-xs font-semibold leading-snug ${showInvalid ? 'text-(--accent-red)' : 'text-(--text-muted)'}`}>
					{label}
					{required && (
						<span className="ml-0.5 text-(--accent-red)" aria-hidden="true">
							*
						</span>
					)}
				</legend>
			)}
			{description && (
				<p id={descId} className="mb-2 text-xs leading-relaxed text-(--text-muted)">
					{description}
				</p>
			)}
			{groupBody}
			{errorText && (
				<p id={errorId} className="mt-1.5 flex items-center gap-1.5 px-1 text-xs font-medium text-(--accent-red)">
					<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
					<span>{errorText}</span>
				</p>
			)}
		</fieldset>
	);
}
