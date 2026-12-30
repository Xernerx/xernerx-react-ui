/** @format */

'use client';

import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Check as CheckIcon, Minus } from 'lucide-react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveLabelPosition, type LabelPosition } from './FieldLabel';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type ToggleVariant = 'switch' | 'check' | 'circle';
export type ToggleSize = 'sm' | 'md' | 'lg';
export type ToggleShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export type ToggleLinkedItem =
	| boolean
	| readonly [checked: boolean, onCheckedChange?: (next: boolean) => void]
	| { checked: boolean; onCheckedChange?: (next: boolean) => void };

export interface ToggleProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
	checked?: boolean;
	/** Visual & semantic control style: 'switch' (on/off setting), 'check' (checkbox), or 'circle' (circular checkbox) */
	variant?: ToggleVariant;
	size?: ToggleSize;
	shape?: ToggleShape;
	/** Renders a horizontal dash for partial selection on variant="check" / "circle" */
	indeterminate?: boolean;
	/** Link this toggle to child toggles (`[state, setter]`, `{ checked, onCheckedChange }`, or `boolean[]`) to automatically derive checked/indeterminate and sync/invert all on click */
	linked?: readonly ToggleLinkedItem[];
	/** Render inside a full-width glass settings card (defaults to true when description is set, or on variant="switch" with label) */
	card?: boolean;
	/** Hide the outer card fill/border at rest while keeping hover feedback (applies in card mode) */
	ghost?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Renders the active switch track or check/circle box using var(--accent-gradient) */
	gradient?: boolean;
	/** Animation profile for the active control (`true` inherits global `--animate`, `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility for card mode or control box: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Disable toggling and show a compact inline spinner */
	loading?: boolean;
	isLoading?: boolean;
	/** Explicit invalid state (boolean) or inline error message string */
	error?: boolean | string;
	/** Primary label (can also be passed as children: <Toggle>Accept terms</Toggle>) */
	label?: React.ReactNode;
	/** Placement of label relative to control: 'prefix', 'top', 'suffix', or 'under' (defaults to 'prefix' in card mode, 'suffix' inline) */
	labelPosition?: LabelPosition;
	/** Shorthand alias for `label` */
	children?: React.ReactNode;
	description?: React.ReactNode;
	onCheckedChange?: (checked: boolean) => void;
}

const SWITCH_DIMS: Record<ToggleSize, { track: string; thumb: string; translateOn: string; spinner: string; text: string; row: string }> = {
	sm: {
		track: 'h-5 w-9',
		thumb: 'h-4 w-4 top-[0.0625rem] left-[0.125rem]',
		translateOn: 'translate-x-4',
		spinner: 'h-2.5 w-2.5',
		text: 'text-xs',
		row: 'px-3 py-2',
	},
	md: {
		track: 'h-6 w-11',
		thumb: 'h-5 w-5 top-[0.0625rem] left-[0.125rem]',
		translateOn: 'translate-x-5',
		spinner: 'h-3 w-3',
		text: 'text-sm',
		row: 'px-4 py-3',
	},
	lg: {
		track: 'h-7 w-13',
		thumb: 'h-6 w-6 top-[0.0625rem] left-[0.125rem]',
		translateOn: 'translate-x-6',
		spinner: 'h-3.5 w-3.5',
		text: 'text-base',
		row: 'px-5 py-3.5',
	},
};

const SWITCH_SHAPES: Record<ToggleShape, Record<ToggleSize, { track: string; thumb: string }>> = {
	square: {
		sm: { track: 'rounded-none', thumb: 'rounded-none' },
		md: { track: 'rounded-none', thumb: 'rounded-none' },
		lg: { track: 'rounded-none', thumb: 'rounded-none' },
	},
	sharp: {
		sm: { track: 'rounded-[0.0625rem]', thumb: 'rounded-[0.0625rem]' },
		md: { track: 'rounded-[0.0625rem]', thumb: 'rounded-[0.0625rem]' },
		lg: { track: 'rounded-[0.125rem]', thumb: 'rounded-[0.0625rem]' },
	},
	soft: {
		sm: { track: 'rounded-[0.25rem]', thumb: 'rounded-[0.1875rem]' },
		md: { track: 'rounded-[0.25rem]', thumb: 'rounded-[0.1875rem]' },
		lg: { track: 'rounded-[0.375rem]', thumb: 'rounded-[0.25rem]' },
	},
	bevel: {
		sm: { track: 'rounded-[0.3125rem] [corner-shape:bevel]', thumb: 'rounded-[0.1875rem] [corner-shape:bevel]' },
		md: { track: 'rounded-[0.375rem] [corner-shape:bevel]', thumb: 'rounded-[0.25rem] [corner-shape:bevel]' },
		lg: { track: 'rounded-[0.4375rem] [corner-shape:bevel]', thumb: 'rounded-[0.3125rem] [corner-shape:bevel]' },
	},
	chamfer: {
		sm: { track: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', thumb: 'rounded-tl-none rounded-br-none rounded-tr-[0.1875rem] rounded-bl-[0.1875rem] [corner-shape:bevel]' },
		md: { track: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', thumb: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]' },
		lg: { track: 'rounded-tl-none rounded-br-none rounded-tr-[0.4375rem] rounded-bl-[0.4375rem] [corner-shape:bevel]', thumb: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]' },
	},
	pill: {
		sm: { track: 'rounded-full', thumb: 'rounded-full' },
		md: { track: 'rounded-full', thumb: 'rounded-full' },
		lg: { track: 'rounded-full', thumb: 'rounded-full' },
	},
	rounded: {
		sm: { track: 'rounded-md', thumb: 'rounded-[0.25rem]' },
		md: { track: 'rounded-lg', thumb: 'rounded-[0.375rem]' },
		lg: { track: 'rounded-xl', thumb: 'rounded-lg' },
	},
	deep: {
		sm: { track: 'rounded-[0.5rem]', thumb: 'rounded-[0.375rem]' },
		md: { track: 'rounded-[0.625rem]', thumb: 'rounded-[0.5rem]' },
		lg: { track: 'rounded-[0.8125rem]', thumb: 'rounded-[0.6875rem]' },
	},
	squircle: {
		sm: { track: 'rounded-[0.5rem] [corner-shape:squircle]', thumb: 'rounded-[0.375rem] [corner-shape:squircle]' },
		md: { track: 'rounded-[0.625rem] [corner-shape:squircle]', thumb: 'rounded-[0.5rem] [corner-shape:squircle]' },
		lg: { track: 'rounded-[0.75rem] [corner-shape:squircle]', thumb: 'rounded-[0.625rem] [corner-shape:squircle]' },
	},
};

const CHECK_DIMS: Record<ToggleSize, { box: string; icon: number; spinner: string; text: string; row: string }> = {
	sm: { box: 'h-5 w-5', icon: 12, spinner: 'h-3 w-3', text: 'text-xs', row: 'px-3 py-2' },
	md: { box: 'h-6 w-6', icon: 14, spinner: 'h-3.5 w-3.5', text: 'text-sm', row: 'px-4 py-3' },
	lg: { box: 'h-7 w-7', icon: 16, spinner: 'h-4 w-4', text: 'text-base', row: 'px-5 py-3.5' },
};

const CHECK_SHAPES: Record<ToggleShape, Record<ToggleSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.25rem]', md: 'rounded-[0.375rem]', lg: 'rounded-[0.375rem]' },
	bevel: { sm: 'rounded-[0.375rem] [corner-shape:bevel]', md: 'rounded-[0.5rem] [corner-shape:bevel]', lg: 'rounded-[0.5rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-lg', md: 'rounded-xl', lg: 'rounded-xl' },
	deep: { sm: 'rounded-[0.625rem]', md: 'rounded-[0.875rem]', lg: 'rounded-[1rem]' },
	squircle: {
		sm: 'rounded-[0.5625rem] [corner-shape:squircle]',
		md: 'rounded-[0.6875rem] [corner-shape:squircle]',
		lg: 'rounded-[0.8125rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

const CARD_SHAPES: Record<ToggleShape, Record<ToggleSize, string>> = {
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

function isLinkedTuple(item: ToggleLinkedItem): item is readonly [checked: boolean, onCheckedChange?: (next: boolean) => void] {
	return Array.isArray(item);
}

function readLinkedChecked(item: ToggleLinkedItem): boolean {
	if (typeof item === 'boolean') return item;
	if (isLinkedTuple(item)) return Boolean(item[0]);
	return Boolean(item.checked);
}

function writeLinkedChecked(item: ToggleLinkedItem, next: boolean): void {
	if (typeof item === 'boolean') return;
	if (isLinkedTuple(item)) {
		item[1]?.(next);
		return;
	}
	item.onCheckedChange?.(next);
}

/**
 * Unified boolean toggle & checkbox control for the Xernerx Design System.
 * Supports `variant="switch"` (on/off setting), `variant="check"` (checkbox), and `variant="circle"` (circular checkbox),
 * plus smart `linked` group syncing, `card` settings-row mode, `indeterminate`, `loading`, `ghost`, and proportional `size` × `shape`.
 */
export const Toggle = forwardRef<HTMLInputElement, ToggleProps>(
	(
		{
			className = '',
			checked: explicitChecked,
			variant: explicitVariant = 'switch',
			size: explicitSize,
			shape: explicitShape,
			indeterminate: explicitIndeterminate,
			linked,
			card,
			ghost = false,
			accent,
			gradient = false,
			animate = false,
			glow = false,
			border,
			borderVariant,
			loading = false,
			isLoading = false,
			error,
			disabled = false,
			label,
			labelPosition,
			children,
			description,
			onChange,
			onBlur,
			onInvalid,
			onCheckedChange,
			...props
		},
		externalRef
	) => {
		const errorId = useId();
		const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
		const innerRef = useRef<HTMLInputElement | null>(null);
		const [interacted, setInteracted] = useState(false);

		const setRefs = (el: HTMLInputElement | null) => {
			innerRef.current = el;
			if (typeof externalRef === 'function') externalRef(el);
			else if (externalRef && typeof externalRef === 'object') (externalRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
		};

		const variant: ToggleVariant = explicitVariant === 'check' || explicitVariant === 'circle' || explicitVariant === 'switch' ? explicitVariant : 'switch';
		const size: ToggleSize = explicitSize === 'sm' || explicitSize === 'md' || explicitSize === 'lg' ? explicitSize : controlSize;
		const defaultShape: ToggleShape = themeShape;
		const shape: ToggleShape = explicitShape && explicitShape in SWITCH_SHAPES ? explicitShape : defaultShape;
		const activeLoading = Boolean(loading || isLoading);
		const isDisabled = Boolean(disabled || activeLoading);
		const isSwitch = variant === 'switch';

		const hasLinked = Array.isArray(linked);
		const linkedStates = hasLinked ? linked.map(readLinkedChecked) : [];
		const linkedAll = linkedStates.length > 0 && linkedStates.every(Boolean);
		const linkedSome = linkedStates.some(Boolean);

		const checked = explicitChecked ?? (hasLinked ? linkedAll : false);
		const indeterminate = explicitIndeterminate ?? (hasLinked ? linkedSome && !linkedAll : false);
		const isActive = checked || (!isSwitch && indeterminate);
		const isRequiredMissing = Boolean(props.required && !checked);
		const showInvalid = Boolean(error) || (interacted && isRequiredMissing);
		const errorText = typeof error === 'string' && error.trim() ? error : null;

		useEffect(() => {
			if (innerRef.current) {
				innerRef.current.indeterminate = !isSwitch && Boolean(indeterminate);
			}
		}, [indeterminate, isSwitch]);

		useEffect(() => {
			const el = innerRef.current;
			if (!el || typeof el.setCustomValidity !== 'function') return;
			const customMsg = typeof error === 'string' && error.trim() ? error : error ? 'Invalid selection' : '';
			el.setCustomValidity(customMsg);
		}, [error]);

		useEffect(() => {
			const form = innerRef.current?.form;
			if (!form) return;
			const handleReset = () => setInteracted(false);
			form.addEventListener('reset', handleReset);
			return () => form.removeEventListener('reset', handleReset);
		}, []);

		const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
			if (isDisabled) return;
			setInteracted(true);
			const next = hasLinked ? !checked : e.target.checked;
			if (hasLinked) {
				for (const item of linked) {
					writeLinkedChecked(item, next);
				}
			}
			onChange?.(e);
			onCheckedChange?.(next);
		};

		const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
			setInteracted(true);
			onBlur?.(e);
		};

		const handleInvalid = (e: React.FormEvent<HTMLInputElement>) => {
			e.preventDefault();
			setInteracted(true);
			onInvalid?.(e);
		};

		const switchDim = SWITCH_DIMS[size];
		const switchShape = SWITCH_SHAPES[shape][size];
		const checkDim = CHECK_DIMS[size];
		const checkRadius = variant === 'circle' ? 'rounded-full' : CHECK_SHAPES[shape][size];
		const cardRadius = CARD_SHAPES[shape][size];
		const invalidControlClasses = showInvalid ? 'border-(--accent-red)! ring-2 ring-(--accent-red)/30' : '';

		const effectiveGradient = Boolean(gradient && gradientsEnabled && !showInvalid);
		const accentOverride = resolveAccentOverride(accent);
		const animActive = isSwitch ? checked : isActive;
		const anim =
			animActive && !showInvalid
				? resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow })
				: { mode: null, glowMode: null, motionClassName: '', glowClassName: '', className: '', backgroundImage: undefined };
		const resolvedBorder = resolveXernerxBorder(border, borderVariant);

		const resolvedLabel = label ?? children;
		const hasCopy = resolvedLabel !== undefined || description !== undefined;
		const useCard = hasCopy && (card ?? (description !== undefined || isSwitch));

		const activeFillStyle = animActive && effectiveGradient ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' } : undefined;

		const controlVisual = isSwitch ? (
			<span
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				data-border={!useCard ? resolvedBorder.mode ?? undefined : undefined}
				data-border-variant={!useCard && resolvedBorder.mode ? resolvedBorder.variant : undefined}
				style={activeFillStyle}
				className={`relative inline-flex shrink-0 items-center border border-(--border)/15 transition-colors duration-200 ease-in-out ${switchDim.track} ${switchShape.track} ${
					checked ? (effectiveGradient ? '' : 'bg-(--accent)') : 'bg-(--text-muted)/30'
				} ${anim.motionClassName} ${anim.glowClassName} ${!useCard ? resolvedBorder.className : ''} ${invalidControlClasses}`.trim()}>
				<span
					className={`absolute flex transform items-center justify-center shadow-xs transition duration-200 ease-in-out ${
						checked ? 'bg-(--accent-contrast)' : 'bg-white'
					} ${switchDim.thumb} ${switchShape.thumb} ${checked ? switchDim.translateOn : 'translate-x-0'}`}>
					{activeLoading && <span className={`${switchDim.spinner} animate-spin rounded-full border-2 border-(--accent) border-t-transparent`} />}
				</span>
			</span>
		) : (
			<span
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				data-border={!useCard ? resolvedBorder.mode ?? undefined : undefined}
				data-border-variant={!useCard && resolvedBorder.mode ? resolvedBorder.variant : undefined}
				style={activeFillStyle}
				className={`relative inline-flex shrink-0 items-center justify-center backdrop-blur-md transition-all duration-200 ease-out ${checkDim.box} ${checkRadius} ${
					isActive
						? `scale-100 border border-(--border)/20 ${effectiveGradient ? '' : 'bg-(--accent)'} text-(--accent-contrast) ${
								anim.glowMode ? '' : 'shadow-[0_0_0.875rem_color-mix(in_srgb,var(--accent-readable,var(--accent))_35%,transparent)]'
							}`
						: 'border border-(--border)/25 bg-(--background)/70 text-transparent group-hover/toggle:border-(--accent)/50 group-hover/toggle:bg-(--background)/90'
				} ${anim.motionClassName} ${anim.glowClassName} ${!useCard ? resolvedBorder.className : ''} ${invalidControlClasses}`.trim()}>
				{activeLoading ? (
					<span className={`${checkDim.spinner} animate-spin rounded-full border-2 border-current border-t-transparent ${isActive ? '' : 'text-(--accent)'}`} />
				) : indeterminate ? (
					<Minus size={checkDim.icon} strokeWidth={3} className="scale-100 transition-transform duration-150" />
				) : (
					<CheckIcon size={checkDim.icon} strokeWidth={3} className={`transition-transform duration-150 ${checked ? 'scale-100' : 'scale-0'}`} />
				)}
			</span>
		);

		const hiddenInput = (
			<input
				type="checkbox"
				role={isSwitch ? 'switch' : undefined}
				aria-checked={isSwitch ? checked : indeterminate ? 'mixed' : checked}
				aria-invalid={showInvalid ? 'true' : 'false'}
				aria-describedby={errorText ? errorId : props['aria-describedby']}
				ref={setRefs}
				className="sr-only"
				checked={checked}
				disabled={isDisabled}
				onChange={handleChange}
				onBlur={handleBlur}
				onInvalid={handleInvalid}
				{...props}
			/>
		);

		const requiredMark = props.required ? (
			<span className="ml-0.5 text-(--accent-red)" aria-hidden="true">
				*
			</span>
		) : null;

		const wrapWithError = (node: React.ReactNode) => {
			if (!errorText) return accentOverride.style ? <span style={accentOverride.style} className={useCard ? 'block w-full' : 'inline-flex'}>{node}</span> : node;
			return (
				<div style={accentOverride.style} className="flex flex-col gap-1">
					{node}
					<p id={errorId} className="flex items-center gap-1.5 px-1 text-xs font-medium text-(--accent-red)">
						<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
						<span>{errorText}</span>
					</p>
				</div>
			);
		};

		if (useCard) {
			const pos = resolveLabelPosition(labelPosition, 'prefix');
			const cardSurface = showInvalid
				? ghost
					? 'border-(--accent-red)/75 bg-transparent ring-2 ring-(--accent-red)/25 hover:bg-(--border)/10 focus-within:ring-(--accent-red)'
					: 'border-(--accent-red)/75 bg-(--background)/50 ring-2 ring-(--accent-red)/25 focus-within:ring-(--accent-red)'
				: ghost
					? 'border-transparent bg-transparent hover:bg-(--border)/10 focus-within:ring-(--accent)'
					: 'border-(--border)/10 bg-(--background)/50 hover:border-(--accent)/30 focus-within:ring-(--accent)';

			const copyBlock = (
				<div className="min-w-0">
					{resolvedLabel !== undefined && (
						<div className={`${isSwitch ? switchDim.text : checkDim.text} font-semibold ${showInvalid ? 'text-(--accent-red)' : 'text-(--text)'}`}>
							{resolvedLabel}
							{requiredMark}
						</div>
					)}
					{description !== undefined && <div className="text-xs text-(--text-muted)">{description}</div>}
				</div>
			);

			const isVerticalCard = pos === 'top' || pos === 'under';

			return wrapWithError(
				<label
					data-border={resolvedBorder.mode ?? undefined}
					data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
					className={`group/toggle flex w-full cursor-pointer select-none ${
						isVerticalCard ? 'flex-col items-start gap-2.5' : 'items-center justify-between gap-4'
					} border text-left transition focus-within:ring-2 ${cardSurface} ${isSwitch ? switchDim.row : checkDim.row} ${cardRadius} ${resolvedBorder.className} ${isDisabled ? 'cursor-not-allowed opacity-55' : ''} ${className}`.trim()}>
					{hiddenInput}
					{(pos === 'prefix' || pos === 'top') && copyBlock}
					{controlVisual}
					{(pos === 'suffix' || pos === 'under') && copyBlock}
				</label>
			);
		}

		if (hasCopy) {
			const pos = resolveLabelPosition(labelPosition, 'suffix');
			const isVertical = pos === 'top' || pos === 'under';
			const textNode = (
				<span className={`${isSwitch ? switchDim.text : checkDim.text} min-w-0 font-medium leading-snug ${showInvalid ? 'text-(--accent-red)' : 'text-(--text)'}`}>
					{resolvedLabel}
					{requiredMark}
				</span>
			);
			const visualWrap = (
				<span className="inline-flex rounded-xl focus-within:ring-2 focus-within:ring-(--accent) focus-within:ring-offset-2 focus-within:ring-offset-(--background)">{controlVisual}</span>
			);

			return wrapWithError(
				<label
					className={`group/toggle inline-flex max-w-full cursor-pointer select-none ${
						isVertical ? 'flex-col items-start gap-1.5' : 'items-center gap-2.5'
					} focus-within:outline-none ${isDisabled ? 'cursor-not-allowed opacity-60' : ''} ${className}`.trim()}>
					{hiddenInput}
					{(pos === 'prefix' || pos === 'top') && textNode}
					{visualWrap}
					{(pos === 'suffix' || pos === 'under') && textNode}
				</label>
			);
		}

		return wrapWithError(
			<label
				className={`group/toggle relative inline-flex shrink-0 cursor-pointer items-center focus-within:ring-2 focus-within:ring-(--accent) focus-within:ring-offset-2 focus-within:ring-offset-(--background) ${
					isSwitch ? switchShape.track : checkRadius
				} ${isDisabled ? 'cursor-not-allowed opacity-60' : ''} ${className}`.trim()}>
				{hiddenInput}
				{controlVisual}
			</label>
		);
	}
);

Toggle.displayName = 'Toggle';
