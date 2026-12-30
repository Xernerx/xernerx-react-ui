/** @format */

'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSafeLocale, useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { FieldLayout, type LabelPosition } from './FieldLabel';
import { Kbd } from './Kbd';
import { Spinner } from './Spinner';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type SelectorVariant = 'single' | 'multi' | 'menu';
export type SelectorSize = 'sm' | 'md' | 'lg';
export type SelectorShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

interface PortalCoords {
	top?: number;
	bottom?: number;
	left?: number;
	right?: number;
	minWidth: number;
	maxWidth: number;
	maxListHeight: number;
	openUpwards: boolean;
}

export interface SelectorOption<T extends string = string> {
	value: T;
	label: React.ReactNode;
	hint?: string;
	badge?: React.ReactNode;
	group?: React.ReactNode;
	color?: string;
	disabled?: boolean;
	backgroundImage?: string;
	backgroundStyle?: React.CSSProperties;
	/** Optional leading icon (commonly used in variant="menu") */
	icon?: React.ReactNode;
	/** Optional trailing shortcut keycap(s) rendered via Kbd in variant="menu" */
	shortcut?: string | string[];
	/** Render a visual separator (<hr>) above this item */
	divider?: boolean;
	/** Destructive red tone for action menu items */
	danger?: boolean;
	/** Semantic accent for action menu items */
	accent?: 'default' | 'danger' | 'warning' | 'success';
	/** Per-item click handler fired in variant="menu" */
	onSelect?: () => void;
}

interface SelectorBaseProps<T extends string = string> {
	options: SelectorOption<T>[];
	/** Optional label rendered around the selector (can also be passed as children: <Selector ...>Region</Selector>) */
	label?: React.ReactNode;
	/** Placement of the label: 'top' (default), 'under', 'prefix', or 'suffix' */
	labelPosition?: LabelPosition;
	/** Shorthand alias for `label` */
	children?: React.ReactNode;
	placeholder?: string;
	/** Optional header title rendered inside the dropdown panel above the options (ideal for compact custom triggers) */
	menuTitle?: React.ReactNode;
	searchPlaceholder?: string;
	/** Show or hide the dropdown searchbar (default false) */
	searchable?: boolean;
	/** Minimum number of selected options in variant="multi" */
	min?: number;
	/** Maximum number of selected options in variant="multi" */
	max?: number;
	/** @deprecated Use `searchable` instead */
	items?: boolean;
	/** Native HTML form field name so selected value(s) submit automatically in `FormData` / `<form action>` (`variant="multi"` submits one entry per selection for `getAll(name)`) */
	name?: string;
	clearable?: boolean;
	required?: boolean;
	/** Explicit invalid state (boolean) or inline error message string */
	error?: boolean | string;
	disabled?: boolean;
	loading?: boolean;
	isLoading?: boolean;
	size?: SelectorSize;
	shape?: SelectorShape;
	/** Hide outer fill/border at rest while preserving hover & open highlight */
	ghost?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Applies a soft theme gradient wash (var(--accent-gradient-soft)) across the trigger and highlights selected options with var(--accent-gradient) */
	gradient?: boolean;
	/** Animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). Defaults to `'linear'` when `gradient` is set, `'glow'` otherwise. */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, `'soft'`, `'ambient'`, `'hover'`, or `'none'`). Uses box-shadow so `backdrop-filter` stays crisp. */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Render flush inline inside text or a custom row/header */
	inline?: boolean;
	/** Optional custom trigger element (e.g. an icon Button or TableFilterTrigger) for any variant */
	trigger?: React.ReactNode;
	/** Explicit horizontal alignment of the dropdown panel relative to the trigger */
	align?: 'left' | 'right';
	className?: string;
	toggleClassName?: string;
	optionClassName?: string;
	backgroundImage?: string;
	backgroundStyle?: React.CSSProperties;
}

export interface SingleSelectorProps<T extends string = string> extends SelectorBaseProps<T> {
	variant?: 'single';
	value: T;
	onChange: (value: T) => void;
}

export interface MultiSelectorProps<T extends string = string> extends SelectorBaseProps<T> {
	variant: 'multi';
	value: T[];
	onChange: (value: T[]) => void;
}

export interface MenuSelectorProps<T extends string = string> extends SelectorBaseProps<T> {
	variant: 'menu';
	/** Optional centralized action callback alongside per-option `onSelect` */
	onSelect?: (value: T) => void;
	value?: never;
	onChange?: (value: T) => void;
}

export type SelectorProps<T extends string = string> = SingleSelectorProps<T> | MultiSelectorProps<T> | MenuSelectorProps<T>;

const TRIGGER_SIZES: Record<SelectorSize, string> = {
	sm: 'h-8 px-3 text-xs gap-1.5',
	md: 'h-10 px-3.5 text-sm gap-2',
	lg: 'h-12 px-4 text-base gap-2.5',
};

const TRIGGER_SHAPES: Record<SelectorShape, Record<SelectorSize, string>> = {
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

const MENU_SHAPES: Record<SelectorShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[0.875rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.375rem]',
	squircle: 'rounded-[1.125rem] [corner-shape:squircle]',
	pill: 'rounded-3xl',
};

const MENU_ITEM_SHAPES: Record<SelectorShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

function getLabelString(label: React.ReactNode): string {
	if (typeof label === 'string') return label;
	if (typeof label === 'number') return String(label);
	if (React.isValidElement(label)) {
		return getLabelString((label.props as { children?: React.ReactNode })?.children);
	}
	if (Array.isArray(label)) {
		return label.map(getLabelString).join('');
	}
	return '';
}

export function Selector<T extends string = string>(props: SelectorProps<T>) {
	const {
		variant = 'single',
		options,
		label,
		labelPosition = 'top',
		children,
		placeholder,
		menuTitle,
		searchPlaceholder,
		searchable,
		min,
		max,
		items,
		clearable = false,
		name,
		required,
		error,
		disabled = false,
		loading = false,
		isLoading = false,
		size: explicitSize,
		shape: explicitShape,
		ghost = false,
		accent,
		gradient = false,
		animate = false,
		glow = false,
		border,
		borderVariant,
		inline = false,
		trigger,
		align,
		className = '',
		toggleClassName = '',
		optionClassName = '',
		backgroundImage,
		backgroundStyle,
	} = props;

	const isMulti = variant === 'multi';
	const isMenu = variant === 'menu';
	const menuProps = isMenu ? (props as MenuSelectorProps<T>) : null;
	const { t } = useSafeLocale();
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const size: SelectorSize = explicitSize && explicitSize in TRIGGER_SIZES ? explicitSize : controlSize;
	const accentOverride = resolveAccentOverride(accent);
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: SelectorShape = resolvedShapeInput && resolvedShapeInput in TRIGGER_SHAPES ? resolvedShapeInput : 'squircle';
	const activeLoading = Boolean(loading || isLoading);
	const isDisabled = Boolean(disabled || activeLoading);

	const resolvedPlaceholder = placeholder ?? t('common.selectPlaceholder');
	const resolvedSearchPlaceholder = searchPlaceholder ?? t('common.search');
	const showSearch = searchable ?? (items !== undefined ? !items : false);
	const minCount = typeof min === 'number' && Number.isFinite(min) && min >= 0 ? Math.floor(min) : undefined;
	const maxCount = typeof max === 'number' && Number.isFinite(max) && max >= 0 ? Math.floor(max) : undefined;

	const resolvedLabel = label ?? children;
	const triggerId = useId();
	const errorId = useId();
	const [mounted, setMounted] = useState(false);
	const [isOpen, setIsOpen] = useState(false);
	const [interacted, setInteracted] = useState(false);
	const [coords, setCoords] = useState<PortalCoords | null>(null);
	const [query, setQuery] = useState('');
	const ref = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const hiddenInputRef = useRef<HTMLInputElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		const form = hiddenInputRef.current?.form ?? buttonRef.current?.closest('form');
		if (!form) return;
		const handleReset = () => setInteracted(false);
		form.addEventListener('reset', handleReset);
		return () => form.removeEventListener('reset', handleReset);
	}, []);

	const selectedValues = useMemo<T[]>(() => {
		if (isMenu) return [];
		if (isMulti) {
			return Array.isArray(props.value) ? props.value : [];
		}
		return props.value ? [props.value as T] : [];
	}, [isMenu, isMulti, props.value]);

	const atMin = isMulti && minCount !== undefined && selectedValues.length <= minCount;
	const atMax = isMulti && maxCount !== undefined && selectedValues.length >= maxCount;
	const isOutOfBounds =
		isMulti &&
		((minCount !== undefined && selectedValues.length < minCount) ||
			(maxCount !== undefined && selectedValues.length > maxCount));
	const isRequiredMissing = Boolean(required && selectedValues.length === 0);
	const showInvalid = Boolean(error) || isOutOfBounds || (interacted && isRequiredMissing);
	const errorText = typeof error === 'string' && error.trim() ? error : null;
	const effectiveGradient = Boolean(gradient && gradientsEnabled && !showInvalid && !inline && !ghost);
	const anim =
		!showInvalid && !inline
			? resolveXernerxAnimation(animate, {
					isGradient: effectiveGradient,
					soft: true,
					defaultNonGradient: 'glow',
					globalAnimate: themeAnimate,
					glow,
					globalGlow: themeGlow,
					surface: true,
				})
			: { mode: null, glowMode: null, motionClassName: '', glowClassName: '', className: '', backgroundImage: undefined };
	const resolvedBorder = !showInvalid && !inline ? resolveXernerxBorder(border, borderVariant, { inside: true }) : { mode: null, variant: 'solid' as XernerxBorderVariant, isEffect: false, className: '' };
	const resolvedMenuBorder = !showInvalid ? resolveXernerxBorder(border, borderVariant, { inside: true, addRelative: false }) : { mode: null, variant: 'solid' as XernerxBorderVariant, isEffect: false, className: '' };
	const isFlowAnim = anim.mode === 'linear' || anim.mode === 'reverse' || anim.mode === 'ping-pong';
	const triggerEffectStyle: React.CSSProperties | undefined = effectiveGradient
		? {
				backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient-soft)',
				borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
			}
		: undefined;
	const menuEffectStyle: React.CSSProperties | undefined = effectiveGradient
		? { borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)' }
		: undefined;
	const selectedMultiGradientStyle: React.CSSProperties | undefined = effectiveGradient
		? { backgroundImage: isFlowAnim ? 'var(--accent-gradient-loop, var(--accent-gradient))' : 'var(--accent-gradient)' }
		: undefined;
	const selectedSingleGradientStyle: React.CSSProperties | undefined = effectiveGradient
		? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient-soft)' }
		: undefined;

	useEffect(() => {
		const el = hiddenInputRef.current;
		if (!el || typeof el.setCustomValidity !== 'function') return;
		const customMsg =
			typeof error === 'string' && error.trim()
				? error
				: error
					? 'Invalid selection'
					: isOutOfBounds
						? 'Selection count is out of range'
						: '';
		el.setCustomValidity(customMsg);
	}, [error, isOutOfBounds]);

	const effectiveOptions = useMemo<SelectorOption<T>[]>(() => {
		if (!isMulti) return options;
		const knownValues = new Set(options.map((o) => o.value));
		const missingSelected: SelectorOption<T>[] = selectedValues
			.filter((v) => Boolean(v) && !knownValues.has(v))
			.map((v) => ({ value: v, label: v, color: 'var(--accent-red)' }));
		return missingSelected.length > 0 ? [...missingSelected, ...options] : options;
	}, [isMulti, options, selectedValues]);

	const updatePosition = useCallback(() => {
		const btn = buttonRef.current;
		if (!btn || typeof window === 'undefined') return;
		const rect = btn.getBoundingClientRect();
		const scale = btn.offsetWidth > 0 ? rect.width / btn.offsetWidth : 1;
		const vw = window.innerWidth / scale;
		const vh = window.innerHeight / scale;
		const rTop = rect.top / scale;
		const rBottom = rect.bottom / scale;
		const rLeft = rect.left / scale;
		const rRight = rect.right / scale;
		const rWidth = rect.width / scale;

		const spaceBelow = vh - rBottom;
		const spaceAbove = rTop;
		const openUpwards = spaceBelow < 240 && spaceAbove > spaceBelow;
		const availableVertical = Math.max(120, (openUpwards ? spaceAbove : spaceBelow) - 16);
		const headerAllowance = showSearch ? 60 : 16;
		const maxListHeight = Math.max(96, Math.min(260, availableVertical - headerAllowance));

		const alignRight =
			align === 'right'
				? true
				: align === 'left'
					? false
					: vw - rLeft < 260 && rRight > 260;
		const clampedLeft = Math.max(8, rLeft);
		const clampedRight = Math.max(8, vw - rRight);
		const maxWidth = alignRight ? Math.max(180, rRight - 8) : Math.max(180, vw - clampedLeft - 8);

		setCoords({
			top: openUpwards ? undefined : rBottom + 6,
			bottom: openUpwards ? vh - rTop + 6 : undefined,
			left: alignRight ? undefined : clampedLeft,
			right: alignRight ? clampedRight : undefined,
			minWidth: Math.max(isMenu || trigger ? 180 : rWidth, 180),
			maxWidth,
			maxListHeight,
			openUpwards,
		});
	}, [align, isMenu, showSearch, trigger]);

	useEffect(() => {
		if (!isOpen) return;

		function handleClickOutside(event: MouseEvent) {
			const target = event.target as Node;
			if (!ref.current?.contains(target) && !menuRef.current?.contains(target)) {
				setIsOpen(false);
				setInteracted(true);
				setQuery('');
			}
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				event.stopPropagation();
				event.stopImmediatePropagation?.();
				setIsOpen(false);
				setInteracted(true);
				setQuery('');
				buttonRef.current?.focus();
				return;
			}
			if (isMenu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && menuRef.current) {
				const items = Array.from(menuRef.current.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'));
				if (items.length === 0) return;
				const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
				event.preventDefault();
				let nextIdx = 0;
				if (event.key === 'Home') nextIdx = 0;
				else if (event.key === 'End') nextIdx = items.length - 1;
				else if (event.key === 'ArrowDown') nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
				else if (event.key === 'ArrowUp') nextIdx = currentIdx < 0 ? items.length - 1 : (currentIdx - 1 + items.length) % items.length;
				items[nextIdx]?.focus({ preventScroll: true });
			}
		}

		document.addEventListener('mousedown', handleClickOutside);
		window.addEventListener('keydown', handleKeyDown, true);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			window.removeEventListener('keydown', handleKeyDown, true);
		};
	}, [isOpen]);

	useIsomorphicLayoutEffect(() => {
		if (!isOpen) {
			setQuery('');
			return;
		}
		updatePosition();

		const handleScroll = (e: Event) => {
			if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
			updatePosition();
		};

		window.addEventListener('scroll', handleScroll, true);
		window.addEventListener('resize', updatePosition);
		const focusTimer = showSearch
			? setTimeout(() => {
					inputRef.current?.focus({ preventScroll: true });
				}, 30)
			: null;

		return () => {
			if (focusTimer) clearTimeout(focusTimer);
			window.removeEventListener('scroll', handleScroll, true);
			window.removeEventListener('resize', updatePosition);
		};
	}, [isOpen, showSearch, updatePosition]);

	const handleSelectOption = (opt: SelectorOption<T>) => {
		if (opt.disabled) return;
		setInteracted(true);
		if (isMenu) {
			setIsOpen(false);
			setQuery('');
			opt.onSelect?.();
			menuProps?.onSelect?.(opt.value);
			menuProps?.onChange?.(opt.value);
			return;
		}
		if (isMulti) {
			const multiOnChange = props.onChange as (val: T[]) => void;
			if (selectedValues.includes(opt.value)) {
				if (minCount !== undefined && selectedValues.length <= minCount) return;
				multiOnChange(selectedValues.filter((v) => v !== opt.value));
			} else {
				if (maxCount !== undefined && selectedValues.length >= maxCount) return;
				multiOnChange([...selectedValues, opt.value]);
			}
			return;
		}
		const singleOnChange = props.onChange as (val: T) => void;
		singleOnChange(opt.value);
		setIsOpen(false);
		setQuery('');
	};

	const handleClear = (e: React.MouseEvent) => {
		e.stopPropagation();
		setInteracted(true);
		if (isMulti) {
			if (minCount !== undefined && minCount > 0) return;
			(props.onChange as (val: T[]) => void)([]);
		} else {
			(props.onChange as (val: T) => void)('' as T);
		}
	};

	const singleSelectedOption = !isMulti && !isMenu ? effectiveOptions.find((opt) => opt.value === props.value) : undefined;
	const hasAnyIcon = useMemo(() => effectiveOptions.some((o) => Boolean(o.icon)), [effectiveOptions]);
	const activeBg = backgroundImage ?? singleSelectedOption?.backgroundImage;
	const activeBgStyle = backgroundStyle ?? singleSelectedOption?.backgroundStyle;

	const trimmedQuery = query.trim().toLowerCase();
	const filteredOptions = effectiveOptions.filter((option) => {
		if (!trimmedQuery) return true;
		const valueMatch = option.value.toLowerCase().includes(trimmedQuery);
		const labelMatch = getLabelString(option.label).toLowerCase().includes(trimmedQuery);
		const hintMatch = option.hint ? option.hint.toLowerCase().includes(trimmedQuery) : false;
		return valueMatch || labelMatch || hintMatch;
	});

	const openUpwards = coords?.openUpwards ?? false;
	const hasSelection = selectedValues.length > 0;

	const renderMultiLabel = () => {
		if (!selectedValues.length) return <span className="text-(--text-muted)">{resolvedPlaceholder}</span>;
		if (selectedValues.length === 1) {
			const opt = effectiveOptions.find((x) => x.value === selectedValues[0]);
			return opt ? opt.label : selectedValues[0];
		}
		if (selectedValues.length === 2) {
			return selectedValues
				.map((v) => getLabelString(effectiveOptions.find((x) => x.value === v)?.label ?? v))
				.filter(Boolean)
				.join(', ');
		}
		return `${selectedValues.length} selected`;
	};

	const triggerSurfaceClasses = inline
		? `inline-flex h-auto items-center gap-1.5 rounded-sm border-none bg-transparent p-0 text-left font-medium ${
				size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm'
			} ${showInvalid ? 'text-(--accent-red)' : isOpen ? 'text-(--accent)' : 'text-(--text) hover:text-(--accent)'}`
		: ghost
			? `flex w-full min-w-0 items-center justify-between overflow-hidden border bg-transparent text-(--text) transition-all ${TRIGGER_SIZES[size]} ${TRIGGER_SHAPES[shape][size]} ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-visible:ring-(--accent-red)'
						: isOpen
							? 'border-transparent bg-(--foreground)/35 ring-2 ring-(--accent)/35 focus-visible:ring-(--accent)'
							: 'border-transparent hover:bg-(--border)/10 focus-visible:ring-(--accent)'
				}`
			: `flex w-full min-w-0 items-center justify-between overflow-hidden border bg-(--foreground)/30 text-(--text) shadow-xs backdrop-blur-md transition-all ${TRIGGER_SIZES[size]} ${TRIGGER_SHAPES[shape][size]} ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-visible:ring-(--accent-red)'
						: isOpen
							? 'border-(--accent)/55 bg-(--foreground)/45 ring-2 ring-(--accent)/35 focus-visible:ring-(--accent)'
							: 'border-(--border)/12 hover:border-(--accent)/45 hover:bg-(--foreground)/45 focus-visible:ring-(--accent)'
				}`;

	const triggerBlock = (
		<div style={accentOverride.style} className={`relative ${inline || trigger ? 'inline-flex' : 'w-full min-w-0'}`} ref={ref}>
			{!isMenu && !isMulti && (name || required || Boolean(error)) && (
				<input
					ref={hiddenInputRef}
					type={required || Boolean(error) ? 'text' : 'hidden'}
					name={name}
					disabled={isDisabled}
					tabIndex={-1}
					aria-hidden="true"
					autoComplete="off"
					value={String(props.value ?? '')}
					onChange={() => {}}
					onInvalid={(e) => {
						e.preventDefault();
						setInteracted(true);
					}}
					required={Boolean(required)}
					className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px -translate-x-1/2 opacity-0"
				/>
			)}
			{!isMenu && isMulti && (required || Boolean(error) || isOutOfBounds) && (
				<input
					ref={hiddenInputRef}
					tabIndex={-1}
					aria-hidden="true"
					autoComplete="off"
					value={selectedValues.join(',')}
					onChange={() => {}}
					onInvalid={(e) => {
						e.preventDefault();
						setInteracted(true);
					}}
					required={Boolean(required)}
					className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px -translate-x-1/2 opacity-0"
				/>
			)}
			{!isMenu && isMulti && name && !isDisabled && selectedValues.map((val) => <input key={val} type="hidden" name={name} value={val} />)}
			{trigger ? (
				React.isValidElement(trigger) ? (
					<span ref={buttonRef as unknown as React.RefObject<HTMLSpanElement>} className={`inline-flex items-center ${toggleClassName}`.trim()}>
						{React.cloneElement(
							trigger as React.ReactElement<{
								id?: string;
								'aria-haspopup'?: string;
								'aria-expanded'?: boolean;
								onClick?: React.MouseEventHandler<HTMLElement>;
								onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
							}>,
							{
								id: (trigger.props as { id?: string }).id ?? triggerId,
								'aria-haspopup': isMenu ? 'menu' : 'listbox',
								'aria-expanded': isOpen,
								onClick: (e: React.MouseEvent<HTMLElement>) => {
									(trigger as React.ReactElement<{ onClick?: React.MouseEventHandler<HTMLElement> }>).props.onClick?.(e);
									if (!isDisabled) setIsOpen((v) => !v);
								},
								onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
									(trigger as React.ReactElement<{ onKeyDown?: React.KeyboardEventHandler<HTMLElement> }>).props.onKeyDown?.(e);
									if (isDisabled) return;
									if (e.key === 'ArrowDown') {
										e.preventDefault();
										setIsOpen(true);
										setTimeout(() => {
											const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled), [role="option"]:not(:disabled)');
											first?.focus({ preventScroll: true });
										}, 30);
									}
								},
							}
						)}
					</span>
				) : (
					<button
						ref={buttonRef}
						id={triggerId}
						type="button"
						disabled={isDisabled}
						aria-haspopup={isMenu ? 'menu' : 'listbox'}
						aria-expanded={isOpen}
						onClick={() => {
							if (!isDisabled) setIsOpen((v) => !v);
						}}
						className={`inline-flex items-center outline-none ${isDisabled ? 'pointer-events-none opacity-50' : 'cursor-pointer'} ${toggleClassName}`.trim()}>
						{trigger}
					</button>
				)
			) : (
				<button
					ref={buttonRef}
					id={triggerId}
					type="button"
					disabled={isDisabled}
					aria-haspopup={isMenu ? 'menu' : 'listbox'}
					aria-expanded={isOpen}
					aria-required={!isMenu && required ? true : undefined}
					aria-invalid={!isMenu ? (showInvalid ? 'true' : 'false') : undefined}
					aria-describedby={errorText ? errorId : undefined}
					data-animate={anim.mode ?? undefined}
					data-glow={anim.glowMode ?? undefined}
					data-border={resolvedBorder.mode ?? undefined}
					data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
					style={triggerEffectStyle}
					onClick={() => {
						if (!isDisabled) {
							if (isOpen) setInteracted(true);
							setIsOpen((v) => !v);
						}
					}}
					onKeyDown={(e) => {
						if (isMenu && e.key === 'ArrowDown' && !isDisabled) {
							e.preventDefault();
							setIsOpen(true);
							setTimeout(() => {
								const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)');
								first?.focus({ preventScroll: true });
							}, 30);
						}
					}}
					onBlur={() => {
						if (!isOpen) setInteracted(true);
					}}
					className={`group/selector relative outline-none focus-visible:ring-2 ${triggerSurfaceClasses} ${anim.className} ${resolvedBorder.className} ${
						isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
					} ${toggleClassName}`.trim()}>
					{activeBg && !inline && !ghost && (
						<>
							<div
								aria-hidden="true"
								className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center transition-transform duration-300 group-hover/selector:scale-[1.03]"
								style={{ backgroundImage: `url("${activeBg}")`, ...activeBgStyle }}
							/>
							<div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-black/60 via-black/30 to-black/55" />
						</>
					)}

					<div className={`relative z-10 flex min-w-0 flex-1 items-center gap-2 overflow-hidden ${activeBg ? 'text-white drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.85)]' : ''}`}>
						{isMulti && selectedValues.length > 0 && (
							<div className="flex shrink-0 -space-x-1.5">
								{selectedValues.slice(0, 3).map((sv) => {
									const opt = effectiveOptions.find((x) => x.value === sv);
									return <span key={sv} className="size-3 shrink-0 rounded-full border border-(--border)/20 shadow-xs" style={{ background: opt?.color ?? 'var(--accent)' }} />;
								})}
							</div>
						)}
						{!isMulti && !isMenu && singleSelectedOption?.color && (
							<span className="size-2.5 shrink-0 rounded-full border border-(--border)/20 shadow-xs" style={{ background: singleSelectedOption.color }} />
						)}
						<span className="truncate whitespace-nowrap font-medium">
							{isMenu ? (
								placeholder ?? 'Actions'
							) : isMulti ? (
								renderMultiLabel()
							) : singleSelectedOption ? (
								singleSelectedOption.label
							) : (
								<span className="text-(--text-muted)">{resolvedPlaceholder}</span>
							)}
						</span>
					</div>

					<div className="relative z-10 flex shrink-0 items-center gap-1">
						{isMulti && (minCount !== undefined || maxCount !== undefined) && !inline && (
							<span className={`font-mono text-[0.625rem] font-semibold ${isOutOfBounds ? 'text-(--accent-red)' : 'text-(--text-muted)'}`}>
								{maxCount !== undefined ? `${selectedValues.length}/${maxCount}` : `${selectedValues.length} (min ${minCount})`}
							</span>
						)}
						{!isMenu && clearable && hasSelection && !isDisabled && !required && !inline && !(isMulti && minCount !== undefined && minCount > 0) && (
							<span
								role="button"
								tabIndex={-1}
								aria-label="Clear selection"
								onClick={handleClear}
								className="flex h-5 w-5 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--border)/15 hover:text-(--text)">
								<X className="h-3 w-3" />
							</span>
						)}
						{activeLoading ? (
							<Spinner size="xs" aria-hidden="true" />
						) : (
							<ChevronDown
								className={`shrink-0 transition-transform duration-200 ${size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} ${
									activeBg ? 'text-white/90 drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.85)]' : 'text-(--text-muted)'
								} ${isOpen ? 'rotate-180' : ''}`}
							/>
						)}
					</div>
				</button>
			)}

			{mounted &&
				typeof document !== 'undefined' &&
				createPortal(
					<AnimatePresence>
						{isOpen && coords && (
							<motion.div
								ref={menuRef}
								role={isMenu ? 'menu' : 'listbox'}
								aria-multiselectable={isMulti ? true : undefined}
								data-xrx-portal-dropdown="true"
								data-shape={shape}
								data-glow={anim.glowMode ?? undefined}
								data-border={resolvedMenuBorder.mode ?? undefined}
								data-border-variant={resolvedMenuBorder.mode ? resolvedMenuBorder.variant : undefined}
								initial={{ opacity: 0, y: openUpwards ? 4 : -4 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: openUpwards ? 4 : -4 }}
								transition={{ duration: 0.15, ease: 'easeOut' }}
								className={`xrx-overlay-surface fixed z-[100050] flex w-max flex-col gap-1 overflow-hidden border border-(--border)/15 bg-(--background)/96 p-1.5 font-sans text-(--text) antialiased shadow-2xl backdrop-blur-xl ${MENU_SHAPES[shape]} ${anim.glowClassName} ${resolvedMenuBorder.className}`.trim()}
								style={{
									...accentOverride.style,
									...menuEffectStyle,
									top: coords.top,
									bottom: coords.bottom,
									left: coords.left,
									right: coords.right,
									minWidth: `${coords.minWidth}px`,
									maxWidth: `${coords.maxWidth}px`,
								}}>
								{menuTitle !== undefined && (
									<div
										data-selector-title=""
										className="select-none border-b border-(--border)/10 px-3 pb-1.5 pt-1 text-[0.6875rem] font-bold uppercase tracking-wider text-(--text-muted)">
										{menuTitle}
									</div>
								)}
								{showSearch && (
									<div className="relative w-full p-0.5">
										<Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-(--text-muted)" />
										<input
											ref={inputRef}
											type="text"
											placeholder={resolvedSearchPlaceholder}
											value={query}
											onChange={(e) => setQuery(e.target.value)}
											className={`w-full border border-(--border)/12 bg-(--foreground)/40 py-1.5 pl-8 pr-2.5 text-xs text-(--text) placeholder:text-(--text-muted) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent) ${MENU_ITEM_SHAPES[shape]}`}
											onClick={(e) => e.stopPropagation()}
										/>
									</div>
								)}

								<div className="flex flex-col gap-0.5 overflow-x-hidden overflow-y-auto pr-0.5" style={{ maxHeight: `${coords.maxListHeight}px` }}>
									{filteredOptions.length === 0 ? (
										<div className="py-3 text-center text-xs text-(--text-muted)">{t('common.noResults')}</div>
									) : (
										filteredOptions.map((option, idx) => {
											const isSelected = !isMenu && selectedValues.includes(option.value);
											const prevGroup = idx > 0 ? filteredOptions[idx - 1]?.group : undefined;
											const showGroupHeader = !trimmedQuery && Boolean(option.group) && option.group !== prevGroup;
											const itemAccent = option.danger ? 'danger' : (option.accent ?? 'default');
											const menuToneClasses =
												itemAccent === 'danger'
													? 'text-(--accent-red) hover:bg-(--accent-red)/12 focus-visible:bg-(--accent-red)/12'
													: itemAccent === 'warning'
														? 'text-(--accent-orange) hover:bg-(--accent-orange)/12 focus-visible:bg-(--accent-orange)/12'
														: itemAccent === 'success'
															? 'text-(--accent-green) hover:bg-(--accent-green)/12 focus-visible:bg-(--accent-green)/12'
															: 'text-(--text) hover:bg-(--foreground)/55 focus-visible:bg-(--foreground)/55';
											const shortcutKeys = typeof option.shortcut === 'string' ? [option.shortcut] : Array.isArray(option.shortcut) ? option.shortcut : [];

											return (
												<React.Fragment key={`${typeof option.group === 'string' ? option.group : 'opt'}-${option.value}-${idx}`}>
													{option.divider && idx > 0 && <hr aria-hidden="true" className="my-1 border-0 border-t border-(--border)/12" />}
													{showGroupHeader && (
														<div className={`select-none px-3 pb-1 pt-2 text-[0.625rem] font-bold uppercase tracking-wider text-(--text-muted)/80 ${idx > 0 ? 'mt-1 border-t border-(--border)/10' : ''}`}>
															{option.group}
														</div>
													)}
													<button
														type="button"
														role={isMenu ? 'menuitem' : 'option'}
														aria-selected={isMenu ? undefined : isSelected}
														aria-disabled={Boolean(option.disabled || (isMulti && !isSelected && atMax) || (isMulti && isSelected && atMin)) || undefined}
														disabled={Boolean(option.disabled || (isMulti && !isSelected && atMax))}
														onClick={() => handleSelectOption(option)}
														style={
															!option.backgroundImage && !isMenu && isSelected && effectiveGradient
																? isMulti
																	? selectedMultiGradientStyle
																	: selectedSingleGradientStyle
																: undefined
														}
														className={`group/opt relative flex w-full cursor-pointer items-center justify-between gap-3 overflow-hidden whitespace-nowrap px-3 py-2 text-left text-sm outline-none transition-all disabled:pointer-events-none disabled:opacity-40 ${MENU_ITEM_SHAPES[shape]} ${
															option.backgroundImage
																? isSelected
																	? 'border border-(--accent)/70 shadow-xs'
																	: 'border border-(--border)/15 hover:border-(--accent)/45'
																: isMenu
																	? menuToneClasses
																	: isSelected
																		? isMulti
																			? `font-semibold text-(--accent-contrast) ${effectiveGradient ? (isFlowAnim ? anim.motionClassName : '') : 'bg-(--accent)'}`
																			: `font-semibold text-(--accent) ${effectiveGradient ? '' : 'bg-(--accent)/15'}`
																		: 'text-(--text) hover:bg-(--foreground)/55'
														} ${optionClassName}`.trim()}>
														{option.backgroundImage && (
															<>
																<div
																	aria-hidden="true"
																	className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center transition-transform duration-300 group-hover/opt:scale-[1.03]"
																	style={{ backgroundImage: `url("${option.backgroundImage}")`, ...option.backgroundStyle }}
																/>
																<div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-black/60 via-black/30 to-black/55" />
															</>
														)}
														<div
															className={`relative z-10 flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap ${
																option.backgroundImage ? 'text-white drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.85)]' : ''
															}`}>
															{hasAnyIcon && (
																<span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center opacity-80">
																	{option.icon ?? null}
																</span>
															)}
															{option.color && (
																<span
																	className="size-2.5 shrink-0 rounded-full border border-(--border)/20 shadow-inner"
																	style={{ background: option.color }}
																/>
															)}
															<span className="truncate font-medium">{option.label}</span>
															{option.hint && (
																<span className={`truncate text-xs ${isSelected && isMulti ? 'text-(--accent-contrast)/80' : 'text-(--text-muted)'}`}>{option.hint}</span>
															)}
															{option.badge && <span className="flex shrink-0 items-center opacity-90">{option.badge}</span>}
														</div>
														{shortcutKeys.length > 0 && (
															<span aria-hidden="true" className="relative z-10 ml-2 flex shrink-0 items-center gap-1">
																{shortcutKeys.map((k, kIdx) => (
																	<Kbd key={`${k}-${kIdx}`} size="sm">
																		{k}
																	</Kbd>
																))}
															</span>
														)}
														{isSelected && <Check className={`relative z-10 h-4 w-4 shrink-0 ${option.backgroundImage ? 'text-white drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.85)]' : ''}`} />}
													</button>
												</React.Fragment>
											);
										})
									)}
								</div>

								{isMulti && effectiveOptions.length > 0 && (
									<div className="mt-0.5 flex items-center justify-between gap-2 border-t border-(--border)/10 px-1.5 pt-1.5 text-[0.6875rem]">
										<button
											type="button"
											disabled={selectedValues.length === 0 || (minCount !== undefined && minCount > 0)}
											onClick={handleClear}
											className="cursor-pointer rounded-lg px-2 py-1 font-semibold text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-35">
											Clear ({selectedValues.length})
										</button>
										{(minCount !== undefined || maxCount !== undefined) && (
											<span className={`font-mono text-[0.625rem] font-semibold ${isOutOfBounds ? 'text-(--accent-red)' : 'text-(--text-muted)'}`}>
												{minCount !== undefined && maxCount !== undefined
													? `min ${minCount} · max ${maxCount}`
													: minCount !== undefined
														? `min ${minCount}`
														: `max ${maxCount}`}
											</span>
										)}
										<button
											type="button"
											disabled={atMax || selectedValues.length === effectiveOptions.filter((o) => !o.disabled).length}
											onClick={() => {
												const enabledValues = effectiveOptions.filter((o) => !o.disabled).map((o) => o.value);
												const nextValues = maxCount !== undefined ? enabledValues.slice(0, maxCount) : enabledValues;
												(props.onChange as (val: T[]) => void)(nextValues);
											}}
											className="cursor-pointer rounded-lg bg-(--accent)/12 px-2 py-1 font-semibold text-(--accent) transition-colors hover:bg-(--accent)/22 disabled:pointer-events-none disabled:opacity-35">
											{maxCount !== undefined ? `Fill (${maxCount})` : 'Select all'}
										</button>
									</div>
								)}
							</motion.div>
						)}
					</AnimatePresence>,
					document.body
				)}
		</div>
	);

	if (resolvedLabel === undefined && !errorText) {
		return className ? <div className={`${inline ? 'inline-flex' : 'w-full min-w-0'} ${className}`.trim()}>{triggerBlock}</div> : triggerBlock;
	}

	return (
		<FieldLayout
			label={resolvedLabel}
			labelPosition={labelPosition}
			defaultLabelPosition="top"
			htmlFor={triggerId}
			required={Boolean(required)}
			invalid={showInvalid}
			errorText={errorText}
			errorId={errorId}
			inline={inline}
			className={className}>
			{triggerBlock}
		</FieldLayout>
	);
}
