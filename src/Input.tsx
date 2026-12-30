/** @format */

'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Check, ChevronDown, ChevronUp, Clock, Copy, Eye, EyeOff, Lock, Minus, Pipette, Plus, Search, Tag, X } from 'lucide-react';
import { ShortcutKeycap, useSafeLocale, useSafePlatform, useSafeTheme, useSafeToast, type XernerxGlow } from '@xernerx/react-providers';
import { ColorInput } from './ColorInput';
import { DateInput } from './DateInput';
import { FieldLayout, type LabelPosition } from './FieldLabel';
import { Kbd } from './Kbd';
import { OtpInput, type OtpMode } from './OtpInput';
import { Spinner } from './Spinner';
import { TagsInput } from './TagsInput';
import { Tooltip } from './Tooltip';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type { OtpMode };
export type InputVariant = 'text' | 'default' | 'search' | 'password' | 'textarea' | 'date' | 'datetime' | 'time' | 'number' | 'color' | 'otp' | 'tags';
export type InputSize = 'sm' | 'md' | 'lg';
export type InputShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type InputStepper = boolean | 'vertical' | 'horizontal';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement>, 'size' | 'min' | 'max'> {
	variant?: InputVariant;
	size?: InputSize;
	shape?: InputShape;
	/** Minimum value (number/date/datetime/time) or minimum character length (text/password/search/textarea) */
	min?: string | number | Date;
	/** Maximum value (number/date/datetime/time) or maximum character length (text/password/search/textarea) */
	max?: string | number | Date;
	/** Render themed Xernerx stepper buttons for variant="number" (native browser spinbuttons are always hidden). Use `true`/`"vertical"` for stacked ▲/▼ buttons or `"horizontal"` for flanking −/+ buttons. */
	stepper?: InputStepper;
	/** Hide the outer fill/border at rest while keeping hover & focus feedback */
	ghost?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Applies a soft theme gradient wash (var(--accent-gradient-soft)) across the input surface */
	gradient?: boolean;
	/** Animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). Defaults to `'linear'` when `gradient` is set, `'glow'` otherwise. */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, `'soft'`, `'ambient'`, `'hover'`, or `'none'`). Uses box-shadow so `backdrop-filter` stays crisp. */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean (`true` = `'always'`, `false` = `'none'`). */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. Gradient & spin wrap void `<input>`/`<textarea>` elements automatically. */
	borderVariant?: XernerxBorderVariant;
	/** Render flush & borderless inline inside text or a custom row/card */
	/** Render unframed raw `<input>`/`<textarea>` without outer border, surface, or fixed height (ideal inside CommandPalette, Selector search, or custom editor wrappers). */
	bare?: boolean;
	inline?: boolean;
	/** Show an inline clear button whenever the input has a value (default false) */
	clearable?: boolean;
	/** Render an inline copy-to-clipboard button (stays clickable even when readOnly or disabled) */
	copy?: boolean;
	/** Optional toast title shown when copied */
	toastTitle?: string;
	/** Optional toast description shown when copied */
	toastDescription?: string;
	/** Optional label rendered around the input (can also be passed as children: <Input>Email</Input>) */
	label?: React.ReactNode;
	/** Placement of the label: 'top' (default), 'under', 'prefix', or 'suffix' */
	labelPosition?: LabelPosition;
	/** Shorthand alias for `label` (e.g. `<Input required>Project Name</Input>`) */
	children?: React.ReactNode;
	/** Disable input and display a loading spinner */
	loading?: boolean;
	isLoading?: boolean;
	/** Explicit invalid state (boolean) or inline error message string */
	error?: boolean | string;
	/** Require the value to match an exact string (e.g. `match="DELETE"` or `match={password}`) or RegExp */
	match?: string | RegExp;
	/** Custom inline error message shown when `match` fails (defaults to `Must match "<value>"` for strings) */
	matchMessage?: string;
	/** Native HTML size attribute (renamed to avoid conflicting with visual size="sm" | "md" | "lg") */
	htmlSize?: number;
	shortcut?: string | boolean;
	onSearch?: (value: string) => void;
	/** Optional visible submit button label for variant="search" (e.g. `"Search"` or `"Find Art"`; omits label for compact icon-only button) */
	searchLabel?: React.ReactNode;
	/** Automatically grow variant="textarea" vertically to fit its content via CSS `field-sizing: content` */
	autoResize?: boolean;
	/** Collapse icon-equipped variants (`search`, `password`, `date`, `datetime`, `time`, `color`, `tags`) into a compact icon button that expands on click or shortcut (default `Ctrl + K` on `search`) */
	expand?: boolean;
	/** Initial expanded state when `expand={true}` and uncontrolled (default `false`) */
	defaultExpanded?: boolean;
	/** Controlled expanded state when `expand={true}` */
	expanded?: boolean;
	/** Callback fired whenever `expand` toggles open or closed */
	onExpandedChange?: (expanded: boolean) => void;
	rows?: number;
	/** Curated swatch hex list for variant="color" (defaults to the 30 unique Xernerx accent presets; pass `[]` to hide) */
	swatches?: string[];
	/** Deprecated alias for `swatches` on variant="color" */
	presets?: string[];
	/** Optional controlled list of recently used hex colors for variant="color" */
	recent?: string[];
	/** Callback invoked whenever a committed color is added to `recent` on variant="color" */
	onRecentChange?: (recent: string[]) => void;
	/** Maximum number of recent colors shown for variant="color" (default 10) */
	maxRecent?: number;
	/** Persist recent colors in localStorage for variant="color" when uncontrolled (default true) */
	persistRecent?: boolean;
	/** localStorage key for recent colors on variant="color" */
	recentKey?: string;
	/** Show the HSV canvas, hue bar, and HSV readout inside the variant="color" popover (default true; set false for swatches-only mode) */
	palette?: boolean;
	/** Render only the compact color swatch trigger for variant="color" (ideal for headers & toolbars) */
	swatchOnly?: boolean;
	/** Render `n` color swatches inside one unified control for variant="color" (e.g. `multi={2}` for primary + secondary accent) */
	multi?: number;
	/** Controlled hex color array for variant="color" when `multi > 1` */
	values?: string[];
	/** Uncontrolled initial hex color array for variant="color" when `multi > 1` */
	defaultValues?: string[];
	/** Callback fired when any slot changes for variant="color" when `multi > 1` */
	onValuesChange?: (values: string[]) => void;
	/** Optional labels for each color slot when `multi > 1` (e.g. `['Accent', 'Secondary']`) */
	labels?: string[];
	/** Optional subtle label displayed above the live gradient preview bar for variant="color" when `multi > 1` */
	gradientLabel?: React.ReactNode;
	/** Number of character slots for variant="otp" (default 6) */
	length?: number;
	/** Allowed character mode for variant="otp" (default 'numeric') */
	otpMode?: OtpMode;
	/** Mask entered characters with dots for PIN codes in variant="otp" */
	mask?: boolean;
	/** Visual separator between groups in variant="otp" (true = halfway, number = every N, or ReactNode) */
	separator?: boolean | number | React.ReactNode;
	/** Callback fired once all slots are filled in variant="otp" */
	onComplete?: (code: string) => void;
	/** Controlled tags array for variant="tags" */
	tags?: string[];
	/** Default tags array for uncontrolled variant="tags" */
	defaultTags?: string[];
	/** Callback fired when tags array changes in variant="tags" */
	onTagsChange?: (tags: string[]) => void;
	/** Delimiter keys for committing a tag in variant="tags" (default ['Enter', ',']) */
	delimiters?: string[];
	/** Allow duplicate tags in variant="tags" (default false) */
	allowDuplicates?: boolean;
	ref?: React.Ref<HTMLInputElement | HTMLTextAreaElement>;
}

const INPUT_SIZES: Record<InputSize, string> = {
	sm: 'h-8 px-3 text-xs',
	md: 'h-10 px-3.5 text-sm',
	lg: 'h-12 px-4 text-base',
};

const INPUT_SHAPES: Record<InputShape, Record<InputSize, string>> = {
	square: {
		sm: 'rounded-none',
		md: 'rounded-none',
		lg: 'rounded-none',
	},
	sharp: {
		sm: 'rounded-[0.0625rem]',
		md: 'rounded-[0.125rem]',
		lg: 'rounded-[0.125rem]',
	},
	soft: {
		sm: 'rounded-[0.25rem]',
		md: 'rounded-[0.375rem]',
		lg: 'rounded-[0.5rem]',
	},
	bevel: {
		sm: 'rounded-[0.375rem] [corner-shape:bevel]',
		md: 'rounded-[0.5rem] [corner-shape:bevel]',
		lg: 'rounded-[0.625rem] [corner-shape:bevel]',
	},
	chamfer: {
		sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
		md: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
		lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]',
	},
	rounded: {
		sm: 'rounded-lg',
		md: 'rounded-xl',
		lg: 'rounded-2xl',
	},
	deep: {
		sm: 'rounded-[0.75rem]',
		md: 'rounded-[1rem]',
		lg: 'rounded-[1.25rem]',
	},
	squircle: {
		sm: 'rounded-[0.6875rem] [corner-shape:squircle]',
		md: 'rounded-[0.9375rem] [corner-shape:squircle]',
		lg: 'rounded-[1.25rem] [corner-shape:squircle]',
	},
	pill: {
		sm: 'rounded-full',
		md: 'rounded-full',
		lg: 'rounded-full',
	},
};

const TEXTAREA_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[0.875rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.25rem]',
	squircle: 'rounded-[1.25rem] [corner-shape:squircle]',
	pill: 'rounded-3xl',
};

const SEARCH_CONTAINER_SIZES: Record<InputSize, string> = {
	sm: 'h-8 pl-3 pr-1 text-xs gap-1',
	md: 'h-10 pl-3.5 pr-1.5 text-sm gap-1.5',
	lg: 'h-12 pl-4 pr-1.5 text-base gap-2',
};

const SEARCH_BTN_SIZES: Record<InputSize, string> = {
	sm: 'h-6 w-6',
	md: 'h-7 w-7',
	lg: 'h-9 w-9',
};

const SEARCH_LABEL_BTN_SIZES: Record<InputSize, string> = {
	sm: 'h-6 px-2.5 text-xs gap-1.5',
	md: 'h-7 px-3 text-xs gap-1.5',
	lg: 'h-9 px-4 text-sm gap-2',
};

const SEARCH_BTN_SHAPES: Record<InputShape, Record<InputSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.0625rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.1875rem]', md: 'rounded-[0.25rem]', lg: 'rounded-[0.3125rem]' },
	bevel: { sm: 'rounded-[0.25rem] [corner-shape:bevel]', md: 'rounded-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-[0.375rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-md', md: 'rounded-lg', lg: 'rounded-xl' },
	deep: { sm: 'rounded-[0.5rem]', md: 'rounded-[0.625rem]', lg: 'rounded-[0.875rem]' },
	squircle: {
		sm: 'rounded-[0.5rem] [corner-shape:squircle]',
		md: 'rounded-[0.6875rem] [corner-shape:squircle]',
		lg: 'rounded-[0.875rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

const SURFACE_DEFAULT_CLASSES =
	'bg-(--foreground)/30 backdrop-blur-md border border-(--border)/12 text-(--text) placeholder:text-(--text-muted) shadow-xs transition-all outline-none focus:ring-2 focus:ring-(--accent) focus:border-transparent disabled:pointer-events-none disabled:opacity-50';

const SURFACE_DEFAULT_INVALID_CLASSES =
	'bg-(--foreground)/30 backdrop-blur-md border border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 text-(--text) placeholder:text-(--text-muted) shadow-xs transition-all outline-none focus:ring-2 focus:ring-(--accent-red) focus:border-(--accent-red) disabled:pointer-events-none disabled:opacity-50';

const SURFACE_GHOST_CLASSES =
	'bg-transparent border border-transparent text-(--text) placeholder:text-(--text-muted) shadow-none transition-all outline-none hover:bg-(--border)/10 focus:bg-(--foreground)/25 focus:ring-2 focus:ring-(--accent) disabled:pointer-events-none disabled:opacity-50';

const SURFACE_GHOST_INVALID_CLASSES =
	'bg-transparent border border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 text-(--text) placeholder:text-(--text-muted) shadow-none transition-all outline-none hover:bg-(--border)/10 focus:bg-(--foreground)/25 focus:ring-2 focus:ring-(--accent-red) disabled:pointer-events-none disabled:opacity-50';

const HIDE_NATIVE_NUMBER_SPIN_CLASSES =
	'[appearance:textfield] [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none';

const STEPPER_STACK_SIZES: Record<InputSize, { btn: string; icon: string }> = {
	sm: { btn: 'h-3 w-5.5', icon: 'h-2.5 w-2.5' },
	md: { btn: 'h-3.5 w-6.5', icon: 'h-3 w-3' },
	lg: { btn: 'h-4.5 w-7.5', icon: 'h-3.5 w-3.5' },
};

const VALID_INPUT_VARIANTS: ReadonlySet<string> = new Set(['text', 'default', 'search', 'password', 'textarea', 'date', 'datetime', 'time', 'number', 'color', 'otp', 'tags']);
const EXPANDABLE_INPUT_VARIANTS: ReadonlySet<InputVariant> = new Set(['search', 'password', 'date', 'datetime', 'time', 'color', 'tags']);
const PORTALED_INPUT_VARIANTS: ReadonlySet<InputVariant> = new Set(['date', 'datetime', 'time', 'color']);

const EXPAND_BUTTON_SIZES: Record<InputSize, { button: string; icon: string }> = {
	sm: { button: 'h-8 min-w-8 px-2', icon: 'h-3.5 w-3.5' },
	md: { button: 'h-10 min-w-10 px-2.5', icon: 'h-4 w-4' },
	lg: { button: 'h-12 min-w-12 px-3', icon: 'h-4.5 w-4.5' },
};

function getExpandLabel(variant: InputVariant): string {
	switch (variant) {
		case 'search':
			return 'Search';
		case 'password':
			return 'Password';
		case 'date':
			return 'Date';
		case 'datetime':
			return 'Date & time';
		case 'time':
			return 'Time';
		case 'color':
			return 'Color';
		case 'tags':
			return 'Tags';
		default:
			return 'Expand input';
	}
}

function toFiniteNumber(val: string | number | Date | undefined): number | undefined {
	if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
	if (typeof val === 'string' && val.trim() !== '') {
		const parsed = Number(val);
		return Number.isFinite(parsed) ? parsed : undefined;
	}
	return undefined;
}

export function Input({
	variant: explicitVariant = 'text',
	size: explicitSize,
	shape: explicitShape,
	min,
	max,
	stepper = false,
	minLength,
	maxLength,
	ghost = false,
	accent,
	gradient = false,
	animate = false,
	glow = false,
	border,
	borderVariant,
	bare = false,
	inline = false,
	clearable = false,
	copy = false,
	toastTitle,
	toastDescription,
	loading = false,
	isLoading = false,
	label,
	labelPosition = 'top',
	children,
	error,
	match,
	matchMessage,
	htmlSize,
	shortcut,
	onSearch,
	searchLabel,
	autoResize = false,
	expand = false,
	defaultExpanded = false,
	expanded: controlledExpanded,
	onExpandedChange,
	swatches,
	presets,
	recent,
	onRecentChange,
	maxRecent,
	persistRecent,
	recentKey,
	palette,
	swatchOnly = false,
	multi,
	values,
	defaultValues,
	onValuesChange,
	labels,
	gradientLabel,
	length,
	otpMode,
	mask,
	separator,
	onComplete,
	tags,
	defaultTags,
	onTagsChange,
	delimiters,
	allowDuplicates,
	className = '',
	disabled,
	ref: externalRef,
	onKeyDown,
	onChange,
	onBlur,
	onInvalid,
	...props
}: InputProps) {
	const resolvedLabel = label ?? children;
	const generatedId = useId();
	const errorId = useId();
	const controlId = props.id ?? (resolvedLabel !== undefined ? generatedId : undefined);
	const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
	const setRefs = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
		inputRef.current = el;
		if (typeof externalRef === 'function') externalRef(el);
		else if (externalRef && typeof externalRef === 'object') (externalRef as React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>).current = el;
	};
	const { platform } = useSafePlatform();
	const { t } = useSafeLocale();
	const { toast } = useSafeToast();
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const size: InputSize = explicitSize && explicitSize in INPUT_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: InputShape = resolvedShapeInput && resolvedShapeInput in INPUT_SHAPES ? resolvedShapeInput : 'squircle';
	const variant: InputVariant = explicitVariant && VALID_INPUT_VARIANTS.has(explicitVariant) ? explicitVariant : 'text';
	const [passwordVisible, setPasswordVisible] = useState(false);
	const [copied, setCopied] = useState(false);
	const [interacted, setInteracted] = useState(false);
	const [nativeInvalid, setNativeInvalid] = useState(false);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const isControlled = props.value !== undefined;
	const [uncontrolledText, setUncontrolledText] = useState<string>(() =>
		typeof props.defaultValue === 'string' || typeof props.defaultValue === 'number' ? String(props.defaultValue) : ''
	);
	const currentText = isControlled
		? typeof props.value === 'string' || typeof props.value === 'number'
			? String(props.value)
			: ''
		: uncontrolledText;

	const isExpandable = Boolean(expand && EXPANDABLE_INPUT_VARIANTS.has(variant));
	const isExpandedControlled = controlledExpanded !== undefined;
	const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
	const expandWrapperRef = useRef<HTMLDivElement>(null);
	const shouldFocusOnExpandRef = useRef(false);
	const hasExpandValue =
		variant === 'color'
			? false
			: variant === 'tags'
				? (Array.isArray(tags) && tags.length > 0) || currentText.trim().length > 0
				: currentText.trim().length > 0;
	const isExpanded = !isExpandable || (isExpandedControlled ? controlledExpanded : internalExpanded) || hasExpandValue;

	const setExpanded = useCallback(
		(next: boolean) => {
			if (!isExpandable) return;
			if (!isExpandedControlled) setInternalExpanded(next);
			onExpandedChange?.(next);
		},
		[isExpandable, isExpandedControlled, onExpandedChange]
	);

	const numericMin = toFiniteNumber(min);
	const numericMax = toFiniteNumber(max);
	const isNumericInput = variant === 'number' || props.type === 'number';
	const resolvedMinLength = !isNumericInput ? (minLength ?? (numericMin !== undefined && numericMin >= 0 ? Math.floor(numericMin) : undefined)) : minLength;
	const resolvedMaxLength = !isNumericInput ? (maxLength ?? (numericMax !== undefined && numericMax >= 0 ? Math.floor(numericMax) : undefined)) : maxLength;

	const isInvalidRange = (() => {
		if (!currentText) return false;
		if (isNumericInput) {
			const n = Number(currentText);
			if (!Number.isFinite(n)) return false;
			if (numericMin !== undefined && n < numericMin) return true;
			if (numericMax !== undefined && n > numericMax) return true;
			return false;
		}
		if (resolvedMinLength !== undefined && currentText.length < resolvedMinLength) return true;
		if (resolvedMaxLength !== undefined && currentText.length > resolvedMaxLength) return true;
		return false;
	})();

	const hasMatchRule = match !== undefined;
	const isMatchInvalid = (() => {
		if (!hasMatchRule || !currentText) return false;
		if (typeof match === 'string') return currentText !== match;
		return !match.test(currentText);
	})();
	const isMatchSatisfied = hasMatchRule && currentText.length > 0 && !isMatchInvalid;
	const defaultMatchError = isMatchInvalid
		? (matchMessage ?? (typeof match === 'string' ? `Must match "${match}"` : 'Value does not match required format'))
		: null;

	const isRequiredMissing = Boolean(props.required && currentText.trim().length === 0);
	const isConstraintInvalid = isRequiredMissing || isInvalidRange || isMatchInvalid || nativeInvalid;
	const hasExplicitError = Boolean(error);
	const showInvalid = hasExplicitError || (interacted && isConstraintInvalid) || isInvalidRange;
	const errorText = typeof error === 'string' && error.trim() ? error : interacted && defaultMatchError ? defaultMatchError : null;

	const showLengthCounter = !isNumericInput && !inline && (resolvedMaxLength !== undefined || resolvedMinLength !== undefined);

	const hasNativeConstraintError = (v: ValidityState) =>
		v.valueMissing ||
		v.typeMismatch ||
		v.patternMismatch ||
		v.tooShort ||
		v.tooLong ||
		v.rangeUnderflow ||
		v.rangeOverflow ||
		v.stepMismatch ||
		v.badInput;

	const syncNativeValidity = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
		if (!el || !el.validity) return;
		setNativeInvalid(hasNativeConstraintError(el.validity));
	};

	useEffect(() => {
		const el = inputRef.current;
		if (!el || typeof el.setCustomValidity !== 'function') return;
		const customMsg =
			typeof error === 'string' && error.trim()
				? error
				: error
					? 'Invalid value'
					: defaultMatchError
						? defaultMatchError
						: '';
		el.setCustomValidity(customMsg);
		setNativeInvalid(hasNativeConstraintError(el.validity));
	}, [error, defaultMatchError]);

	useEffect(() => {
		const form = inputRef.current?.form;
		if (!form) return;
		const handleReset = () => {
			setInteracted(false);
			setNativeInvalid(false);
			if (!isControlled) {
				setUncontrolledText(typeof props.defaultValue === 'string' || typeof props.defaultValue === 'number' ? String(props.defaultValue) : '');
			}
		};
		form.addEventListener('reset', handleReset);
		return () => form.removeEventListener('reset', handleReset);
	}, [isControlled, props.defaultValue]);

	const handleTrackedChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		setInteracted(true);
		if (!isControlled) setUncontrolledText(e.target.value);
		syncNativeValidity(e.target);
		onChange?.(e);
	};

	const handleTrackedBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		setInteracted(true);
		if (isNumericInput && e.target.value.trim() !== '') {
			const parsed = Number(e.target.value);
			if (Number.isFinite(parsed)) {
				let clamped = parsed;
				if (numericMin !== undefined && clamped < numericMin) clamped = numericMin;
				if (numericMax !== undefined && clamped > numericMax) clamped = numericMax;
				if (clamped !== parsed) {
					const clampedStr = String(clamped);
					e.target.value = clampedStr;
					if (!isControlled) setUncontrolledText(clampedStr);
					onChange?.({
						...e,
						target: e.target,
						currentTarget: e.currentTarget,
					} as unknown as React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>);
				}
			}
		}
		syncNativeValidity(e.target);
		onBlur?.(e);
	};

	const handleTrackedInvalid = (e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		e.preventDefault();
		setInteracted(true);
		setNativeInvalid(true);
		onInvalid?.(e);
	};

	const renderLengthCounter = (extraClass = '') => {
		if (!showLengthCounter) return null;
		const atOrOverMax = resolvedMaxLength !== undefined && currentText.length >= resolvedMaxLength;
		const underMin = resolvedMinLength !== undefined && currentText.length > 0 && currentText.length < resolvedMinLength;
		const label = resolvedMaxLength !== undefined ? `${currentText.length}/${resolvedMaxLength}` : `${currentText.length}/${resolvedMinLength}+`;
		return (
			<span
				aria-live="polite"
				className={`pointer-events-none shrink-0 font-mono text-[0.625rem] font-semibold tabular-nums ${
					underMin || showInvalid ? 'text-(--accent-red)' : atOrOverMax ? 'text-(--accent-orange)' : 'text-(--text-muted)'
				} ${extraClass}`.trim()}>
				{label}
			</span>
		);
	};

	const invalidRingClasses = showInvalid ? '' : 'user-invalid:border-(--accent-red)/75';
	const focusWithinRingClasses = showInvalid
		? 'focus-within:border-(--accent-red) focus-within:ring-2 focus-within:ring-(--accent-red)'
		: 'focus-within:border-transparent focus-within:ring-2 focus-within:ring-(--accent)';
	const resolvedAriaInvalid: 'true' | 'false' = showInvalid || props['aria-invalid'] === true || props['aria-invalid'] === 'true' ? 'true' : 'false';
	const resolvedDescribedBy = [props['aria-describedby'], errorText ? errorId : undefined].filter(Boolean).join(' ') || undefined;

	const wrapWithField = (node: React.ReactNode) => {
		const accentOverrideStyle = resolveAccentOverride(accent).style;
		if (resolvedLabel === undefined && !errorText) {
			return accentOverrideStyle ? (
				<div style={accentOverrideStyle} className={inline ? 'inline-flex' : 'w-full'}>
					{node}
				</div>
			) : (
				node
			);
		}
		const field = (
			<FieldLayout
				label={resolvedLabel}
				labelPosition={labelPosition}
				defaultLabelPosition="top"
				htmlFor={controlId}
				required={Boolean(props.required)}
				invalid={showInvalid}
				errorText={errorText}
				errorId={errorId}
				inline={inline}>
				{node}
			</FieldLayout>
		);
		return accentOverrideStyle ? (
			<div style={accentOverrideStyle} className={inline ? 'inline-flex' : 'w-full'}>
				{field}
			</div>
		) : (
			field
		);
	};

	useEffect(() => {
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		};
	}, []);

	const activeLoading = Boolean(loading || isLoading);
	const isDisabled = Boolean(disabled || activeLoading);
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
	const isFlowAnim = anim.mode === 'linear' || anim.mode === 'reverse' || anim.mode === 'ping-pong';
	const resolvedBorder = !showInvalid && !inline ? resolveXernerxBorder(border, borderVariant) : { mode: null, variant: 'solid' as XernerxBorderVariant, isEffect: false, className: '' };
	const surfaceEffectClass = `${anim.className} ${resolvedBorder.className}`.trim();
	const nativeOnlyBorderClass = !resolvedBorder.isEffect ? resolvedBorder.className : '';
	const surfaceEffectStyle: React.CSSProperties | undefined = effectiveGradient
		? {
				backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient-soft)',
				borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
			}
		: undefined;
	const searchBtnGradientStyle: React.CSSProperties | undefined = effectiveGradient
		? { backgroundImage: isFlowAnim ? 'var(--accent-gradient-loop, var(--accent-gradient))' : 'var(--accent-gradient)' }
		: undefined;
	const surfaceClasses = ghost
		? showInvalid
			? SURFACE_GHOST_INVALID_CLASSES
			: SURFACE_GHOST_CLASSES
		: showInvalid
			? SURFACE_DEFAULT_INVALID_CLASSES
			: SURFACE_DEFAULT_CLASSES;

	const handleCopy = (e: React.MouseEvent<HTMLButtonElement>) => {
		e.stopPropagation();
		const textToCopy = inputRef.current?.value ?? (typeof props.value === 'string' || typeof props.value === 'number' ? String(props.value) : typeof props.defaultValue === 'string' || typeof props.defaultValue === 'number' ? String(props.defaultValue) : '');
		if (!textToCopy) return;
		void navigator.clipboard?.writeText(textToCopy);
		setCopied(true);
		if (toastTitle) {
			toast({ type: 'success', title: toastTitle, description: toastDescription });
		}
		if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
	};

	const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
		e.stopPropagation();
		if (isDisabled || props.readOnly) return;
		setInteracted(true);
		if (!isControlled) setUncontrolledText('');
		const el = inputRef.current;
		if (el) {
			el.value = '';
			syncNativeValidity(el);
			el.focus();
		}
		if (onChange) {
			const syntheticTarget = (el ?? { value: '', name: props.name ?? '', id: props.id ?? '' }) as HTMLInputElement;
			onChange({
				target: syntheticTarget,
				currentTarget: syntheticTarget,
			} as React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>);
		}
	};

	const canClear = Boolean(clearable && currentText.length > 0 && !isDisabled && !props.readOnly);

	const renderClearBtn = (extraClass = '') => {
		if (!canClear) return null;
		const iconCls = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';
		return (
			<button
				type="button"
				tabIndex={-1}
				aria-label="Clear input"
				onClick={handleClear}
				className={`pointer-events-auto flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) ${SEARCH_BTN_SIZES[size]} ${SEARCH_BTN_SHAPES[shape][size]} ${extraClass}`.trim()}>
				<X className={iconCls} />
			</button>
		);
	};

	const renderCopyBtn = (extraClass = '') => {
		if (!copy) return null;
		const iconCls = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';
		return (
			<button
				type="button"
				disabled={activeLoading}
				aria-label={copied ? t('common.copied') : t('common.copy')}
				title={copied ? t('common.copied') : t('common.copy')}
				onClick={handleCopy}
				className={`pointer-events-auto flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-40 ${SEARCH_BTN_SIZES[size]} ${SEARCH_BTN_SHAPES[shape][size]} ${extraClass}`.trim()}>
				{copied ? <Check className={`${iconCls} text-(--accent-green)`} /> : <Copy className={iconCls} />}
			</button>
		);
	};

	const activeShortcut =
		typeof shortcut === 'boolean'
			? shortcut
				? 'K'
				: null
			: typeof shortcut === 'string'
				? shortcut
				: isExpandable && variant === 'search'
					? 'K'
					: null;

	useEffect(() => {
		if (!activeShortcut) return;

		const handleGlobalKey = (e: KeyboardEvent) => {
			const matchesCtrl = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
			const matchesAltMirror = isExpandable && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
			if ((matchesCtrl || matchesAltMirror) && e.key.toLowerCase() === activeShortcut.toLowerCase()) {
				e.preventDefault();
				if (isExpandable && !isExpanded) {
					shouldFocusOnExpandRef.current = true;
					setExpanded(true);
					return;
				}
				inputRef.current?.focus();
				if (inputRef.current && 'select' in inputRef.current) {
					inputRef.current.select();
				}
			}
		};

		window.addEventListener('keydown', handleGlobalKey);
		return () => window.removeEventListener('keydown', handleGlobalKey);
	}, [activeShortcut, isExpandable, isExpanded, setExpanded]);

	useEffect(() => {
		if (!isExpandable || !isExpanded || !shouldFocusOnExpandRef.current) return;
		shouldFocusOnExpandRef.current = false;
		const frame = window.requestAnimationFrame(() => {
			const target = inputRef.current ?? expandWrapperRef.current?.querySelector<HTMLElement>('input, textarea, button');
			target?.focus();
			if (target && 'select' in target && target instanceof HTMLInputElement) {
				target.select();
			}
		});
		return () => window.cancelAnimationFrame(frame);
	}, [isExpandable, isExpanded]);

	const handleBaseKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		if (e.nativeEvent.isComposing || e.keyCode === 229) return;
		onKeyDown?.(e);
	};

	const renderExpandIcon = (iconClass: string) => {
		switch (variant) {
			case 'search':
				return <Search className={iconClass} aria-hidden="true" />;
			case 'password':
				return <Lock className={iconClass} aria-hidden="true" />;
			case 'date':
			case 'datetime':
				return <Calendar className={iconClass} aria-hidden="true" />;
			case 'time':
				return <Clock className={iconClass} aria-hidden="true" />;
			case 'color':
				return <Pipette className={iconClass} style={currentText ? { color: currentText } : undefined} aria-hidden="true" />;
			case 'tags':
				return <Tag className={iconClass} aria-hidden="true" />;
			default:
				return <Search className={iconClass} aria-hidden="true" />;
		}
	};

	const wrapExpanded = (node: React.ReactNode) => {
		if (!isExpandable) return node;
		const hasExplicitWidth = /\b(w-|max-w-|flex-1)/.test(className);
		return (
			<motion.div
				ref={expandWrapperRef}
				initial={{ opacity: 0.72, scale: 0.96 }}
				animate={{ opacity: 1, scale: 1 }}
				transition={{ duration: 0.16, ease: 'easeOut' }}
				data-xrx-input-expand="expanded"
				onKeyDownCapture={(e) => {
					if (e.key === 'Escape' && !hasExpandValue) {
						e.stopPropagation();
						setExpanded(false);
						(e.target as HTMLElement)?.blur?.();
					}
				}}
				onBlurCapture={(e) => {
					if (hasExpandValue) return;
					const next = e.relatedTarget as HTMLElement | null;
					if (next && expandWrapperRef.current?.contains(next)) return;
					if (PORTALED_INPUT_VARIANTS.has(variant)) {
						window.setTimeout(() => {
							const activeEl = document.activeElement as HTMLElement | null;
							if (activeEl && expandWrapperRef.current?.contains(activeEl)) return;
							if (document.querySelector('[data-xrx-portal-dropdown="true"], [role="dialog"]')) return;
							setExpanded(false);
						}, 60);
						return;
					}
					setExpanded(false);
				}}
				className={`inline-flex shrink-0 ${hasExplicitWidth ? '' : 'w-[13rem] sm:w-[16rem]'}`.trim()}>
				{node}
			</motion.div>
		);
	};

	if (isExpandable && !isExpanded) {
		const spec = EXPAND_BUTTON_SIZES[size];
		const baseAriaLabel =
			props['aria-label'] ??
			(typeof resolvedLabel === 'string' ? resolvedLabel : props.placeholder ? String(props.placeholder) : getExpandLabel(variant));
		const showHint = Boolean(activeShortcut) && !['iphone', 'ipad', 'android'].includes(platform);
		const shortcutHint = activeShortcut ? (platform === 'macos' ? activeShortcut : `Ctrl + ${activeShortcut}`) : '';
		const tooltipContent = showHint ? `${baseAriaLabel} (${shortcutHint})` : baseAriaLabel;
		const triggerSurface = ghost
			? 'border border-transparent bg-transparent text-(--text-muted) hover:bg-(--border)/10 hover:text-(--text)'
			: 'border border-(--border)/12 bg-(--foreground)/30 text-(--text-muted) shadow-xs backdrop-blur-md hover:border-(--accent)/45 hover:bg-(--foreground)/45 hover:text-(--text)';

		return (
			<Tooltip content={tooltipContent} position="bottom" shape={shape} disabled={isDisabled}>
				<button
					type="button"
					disabled={isDisabled}
					aria-label={baseAriaLabel}
					aria-expanded="false"
					data-xrx-input-expand="collapsed"
					data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
					data-animate={anim.mode ?? undefined}
					data-glow={anim.glowMode ?? undefined}
					style={surfaceEffectStyle}
					onClick={() => {
						if (isDisabled) return;
						shouldFocusOnExpandRef.current = true;
						setExpanded(true);
					}}
					className={`relative inline-flex shrink-0 cursor-pointer items-center justify-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-(--accent) disabled:pointer-events-none disabled:opacity-50 ${spec.button} ${INPUT_SHAPES[shape][size]} ${triggerSurface} ${surfaceEffectClass}`.trim()}>
					{activeLoading ? <Spinner size="xs" aria-hidden="true" /> : renderExpandIcon(spec.icon)}
					{showHint && activeShortcut && <ShortcutKeycap shortcut={`Ctrl + ${activeShortcut}`} scope="universal" />}
				</button>
			</Tooltip>
		);
	}

	if (variant === 'color' || props.type === 'color') {
		return wrapExpanded(
			wrapWithField(
			<ColorInput
				value={props.value}
				defaultValue={props.defaultValue}
				onChange={onChange as React.ChangeEventHandler<HTMLInputElement> | undefined}
				swatches={swatches}
				presets={presets}
				recent={recent}
				onRecentChange={onRecentChange}
				maxRecent={maxRecent}
				persistRecent={persistRecent}
				recentKey={recentKey}
				palette={palette}
				swatchOnly={swatchOnly}
				multi={multi}
				values={values}
				defaultValues={defaultValues}
				onValuesChange={onValuesChange}
				labels={labels}
				gradientLabel={gradientLabel}
				name={props.name}
				id={controlId}
				size={size}
				shape={shape}
				ghost={ghost}
				inline={inline}
				clearable={clearable}
				copy={copy}
				toastTitle={toastTitle}
				toastDescription={toastDescription}
				loading={activeLoading}
				error={Boolean(error)}
				placeholder={props.placeholder}
				disabled={disabled}
				readOnly={props.readOnly}
				required={props.required}
				surfaceClassName={surfaceEffectClass}
				surfaceStyle={surfaceEffectStyle}
				dataAnimate={anim.mode ?? undefined}
				dataGlow={anim.glowMode ?? undefined}
				className={className}
				aria-label={props['aria-label']}
			/>
			)
		);
	}

	if (variant === 'otp') {
		return wrapWithField(
			<OtpInput
				value={props.value}
				defaultValue={props.defaultValue}
				onChange={onChange as React.ChangeEventHandler<HTMLInputElement> | undefined}
				length={length}
				otpMode={otpMode}
				mask={mask}
				separator={separator}
				onComplete={onComplete}
				name={props.name}
				id={controlId}
				size={size}
				shape={shape}
				ghost={ghost}
				clearable={clearable}
				copy={copy}
				toastTitle={toastTitle}
				toastDescription={toastDescription}
				loading={activeLoading}
				error={Boolean(error)}
				disabled={disabled}
				readOnly={props.readOnly}
				required={props.required}
				surfaceClassName={surfaceEffectClass}
				surfaceStyle={surfaceEffectStyle}
				dataAnimate={anim.mode ?? undefined}
				dataGlow={anim.glowMode ?? undefined}
				className={className}
				aria-label={props['aria-label']}
			/>
		);
	}

	if (variant === 'tags') {
		return wrapExpanded(
			wrapWithField(
			<TagsInput
				tags={tags}
				defaultTags={defaultTags}
				onTagsChange={onTagsChange}
				value={props.value}
				defaultValue={props.defaultValue}
				onChange={onChange as React.ChangeEventHandler<HTMLInputElement> | undefined}
				delimiters={delimiters}
				allowDuplicates={allowDuplicates}
				min={numericMin}
				max={numericMax}
				name={props.name}
				id={controlId}
				size={size}
				shape={shape}
				ghost={ghost}
				inline={inline}
				clearable={clearable}
				copy={copy}
				toastTitle={toastTitle}
				toastDescription={toastDescription}
				loading={activeLoading}
				error={Boolean(error)}
				placeholder={props.placeholder}
				disabled={disabled}
				readOnly={props.readOnly}
				required={props.required}
				surfaceClassName={surfaceEffectClass}
				surfaceStyle={surfaceEffectStyle}
				dataAnimate={anim.mode ?? undefined}
				dataGlow={anim.glowMode ?? undefined}
				className={className}
				aria-label={props['aria-label']}
			/>
			)
		);
	}

	if (variant === 'date' || variant === 'datetime' || variant === 'time' || props.type === 'date' || props.type === 'datetime-local' || props.type === 'time') {
		const dateMode =
			variant === 'time' || props.type === 'time' ? 'time' : variant === 'datetime' || props.type === 'datetime-local' ? 'datetime' : 'date';
		return wrapExpanded(
			wrapWithField(
			<DateInput
				value={props.value}
				defaultValue={props.defaultValue}
				onChange={onChange as React.ChangeEventHandler<HTMLInputElement> | undefined}
				mode={dateMode}
				min={min}
				max={max}
				name={props.name}
				id={controlId}
				size={size}
				shape={shape}
				ghost={ghost}
				inline={inline}
				clearable={clearable}
				copy={copy}
				toastTitle={toastTitle}
				toastDescription={toastDescription}
				loading={activeLoading}
				error={Boolean(error)}
				placeholder={props.placeholder}
				disabled={disabled}
				readOnly={props.readOnly}
				required={props.required}
				surfaceClassName={surfaceEffectClass}
				surfaceStyle={surfaceEffectStyle}
				dataAnimate={anim.mode ?? undefined}
				dataGlow={anim.glowMode ?? undefined}
				className={className}
				aria-label={props['aria-label']}
			/>
			)
		);
	}

	if (bare) {
		if (variant === 'textarea') {
			return wrapWithField(
				<textarea
					ref={setRefs}
					id={controlId}
					disabled={isDisabled}
					minLength={resolvedMinLength}
					maxLength={resolvedMaxLength}
					aria-invalid={resolvedAriaInvalid}
					aria-describedby={resolvedDescribedBy}
					data-auto-resize={autoResize ? 'true' : undefined}
					onChange={handleTrackedChange as React.ChangeEventHandler<HTMLTextAreaElement>}
					onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLTextAreaElement>}
					onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLTextAreaElement>}
					onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLTextAreaElement>}
					className={`bg-transparent outline-none disabled:pointer-events-none disabled:opacity-50 ${autoResize ? '[field-sizing:content]' : ''} ${className}`.trim()}
					{...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
				/>
			);
		}
		return wrapWithField(
			<input
				ref={setRefs}
				id={controlId}
				type={props.type ?? (variant === 'search' ? 'search' : variant === 'password' ? 'password' : variant === 'number' ? 'number' : 'text')}
				size={htmlSize}
				disabled={isDisabled}
				minLength={resolvedMinLength}
				maxLength={resolvedMaxLength}
				aria-invalid={resolvedAriaInvalid}
				aria-describedby={resolvedDescribedBy}
				onChange={handleTrackedChange as React.ChangeEventHandler<HTMLInputElement>}
				onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLInputElement>}
				onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLInputElement>}
				onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
				className={`bg-transparent outline-none disabled:pointer-events-none disabled:opacity-50 ${variant === 'search' ? '[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden' : ''} ${className}`.trim()}
				{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
			/>
		);
	}

	if (variant === 'textarea') {
		const textSize = inline
			? size === 'sm'
				? 'text-xs p-0'
				: size === 'lg'
					? 'text-base p-0'
					: 'text-sm p-0'
			: size === 'sm'
				? 'text-xs p-2.5'
				: size === 'lg'
					? 'text-base p-4'
					: 'text-sm p-3.5';

		const textareaClasses = inline
			? `w-full min-w-0 border-none bg-transparent text-(--text) placeholder:text-(--text-muted) outline-none ring-0 focus:ring-0 disabled:pointer-events-none disabled:opacity-50 ${autoResize ? '[field-sizing:content]' : ''} ${textSize} ${className}`.trim()
			: `${surfaceClasses} ${invalidRingClasses} w-full ${TEXTAREA_SHAPES[shape]} ${textSize} ${autoResize ? '[field-sizing:content]' : ''} ${activeLoading || copy || clearable ? 'pr-11' : ''} ${showLengthCounter ? 'pb-7' : ''} ${className}`.trim();

		const el = (
			<textarea
				ref={setRefs}
				id={controlId}
				disabled={isDisabled}
				minLength={resolvedMinLength}
				maxLength={resolvedMaxLength}
				aria-invalid={resolvedAriaInvalid}
				aria-describedby={resolvedDescribedBy}
				data-auto-resize={autoResize ? 'true' : undefined}
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				onChange={handleTrackedChange as React.ChangeEventHandler<HTMLTextAreaElement>}
				onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLTextAreaElement>}
				onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLTextAreaElement>}
				onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLTextAreaElement>}
				className={`${textareaClasses} ${!inline ? `${anim.className} ${resolvedBorder.isEffect ? 'border-transparent!' : nativeOnlyBorderClass}` : ''}`.trim()}
				{...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
				style={surfaceEffectStyle || props.style ? { ...surfaceEffectStyle, ...props.style } : undefined}
			/>
		);

		const wrappedTextarea =
			!inline && resolvedBorder.isEffect ? (
				<div
					data-border={resolvedBorder.mode ?? undefined}
					data-border-variant={resolvedBorder.variant}
					className={`relative w-full ${TEXTAREA_SHAPES[shape]} ${resolvedBorder.className}`}>
					{el}
				</div>
			) : (
				el
			);

		if (!activeLoading && !copy && !clearable && !showLengthCounter) return wrapWithField(wrappedTextarea);

		return wrapWithField(
			<div className="relative w-full">
				{wrappedTextarea}
				{(activeLoading || copy || canClear) && (
					<div className="absolute right-2.5 top-2.5 flex items-center gap-1">
						{activeLoading && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-(--accent) border-t-transparent" />}
						{renderClearBtn()}
						{renderCopyBtn()}
					</div>
				)}
				{showLengthCounter && <div className="pointer-events-none absolute bottom-2 right-3">{renderLengthCounter()}</div>}
			</div>
		);
	}

	if (variant === 'search') {
		const handleSearchClick = () => {
			if (!isDisabled && onSearch && inputRef.current) {
				onSearch(inputRef.current.value);
			}
		};

		const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
			if (e.nativeEvent.isComposing || e.keyCode === 229) return;
			if (e.key === 'Enter') {
				handleSearchClick();
			}
			onKeyDown?.(e);
		};

		const showShortcut = Boolean(activeShortcut) && !['iphone', 'ipad', 'android'].includes(platform);
		const shortcutText = platform === 'macos' ? activeShortcut : `Ctrl + ${activeShortcut}`;
		const iconSize = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';
		const containerClasses = inline
			? `inline-flex items-center gap-1.5 border-none bg-transparent p-0 ${size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm'}`
			: `${surfaceClasses} flex w-full items-center ${SEARCH_CONTAINER_SIZES[size]} ${INPUT_SHAPES[shape][size]} ${focusWithinRingClasses}`;

		return wrapExpanded(
			wrapWithField(
			<div
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				style={surfaceEffectStyle}
				className={`group relative ${containerClasses} ${invalidRingClasses} ${!inline ? surfaceEffectClass : ''} ${isDisabled ? 'pointer-events-none opacity-50' : ''} ${className}`.trim()}>
				<input
					ref={setRefs}
					id={controlId}
					type="search"
					size={htmlSize}
					disabled={isDisabled}
					minLength={resolvedMinLength}
					maxLength={resolvedMaxLength}
					aria-invalid={resolvedAriaInvalid}
					aria-describedby={resolvedDescribedBy}
					data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
					className="h-full min-w-0 flex-1 truncate border-none bg-transparent text-[inherit] text-(--text) placeholder:text-(--text-muted) outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
					onChange={handleTrackedChange as React.ChangeEventHandler<HTMLInputElement>}
					onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLInputElement>}
					onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLInputElement>}
					onKeyDown={handleSearchKeyDown}
					{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
				/>
				{renderLengthCounter('px-1')}
				{renderClearBtn()}
				{showShortcut && !inline && activeShortcut && (
					<Kbd
						size="sm"
						shape={shape}
						keys={platform === 'macos' ? ['⌘', activeShortcut] : ['Ctrl', activeShortcut]}
						className="pointer-events-none hidden sm:inline-flex"
					/>
				)}
				{renderCopyBtn()}
				<button
					type="button"
					disabled={isDisabled}
					aria-label={searchLabel !== undefined ? undefined : props.placeholder ? String(props.placeholder) : 'Search'}
					style={searchBtnGradientStyle}
					className={`flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap bg-(--accent) font-semibold text-(--accent-contrast) shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent)_35%,transparent)] transition-colors hover:bg-(--hover-accent) active:scale-95 ${
						effectiveGradient && isFlowAnim ? anim.motionClassName : ''
					} ${searchLabel !== undefined ? SEARCH_LABEL_BTN_SIZES[size] : `aspect-square p-0 ${SEARCH_BTN_SIZES[size]}`} ${SEARCH_BTN_SHAPES[shape][size]}`}
					onClick={handleSearchClick}>
					{activeLoading ? <Spinner size="xs" accent="current" aria-hidden="true" /> : <Search className={iconSize} aria-hidden="true" />}
					{searchLabel !== undefined && <span>{searchLabel}</span>}
				</button>
			</div>
			)
		);
	}

	if (variant === 'password' || props.type === 'password') {
		const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-4.5 w-4.5' : 'h-4 w-4';
		const containerClasses = inline
			? `inline-flex w-full items-center gap-1.5 border-none bg-transparent p-0 ${size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm'}`
			: `${surfaceClasses} flex w-full items-center ${SEARCH_CONTAINER_SIZES[size]} ${INPUT_SHAPES[shape][size]} ${focusWithinRingClasses}`;
		const { type: _ignoredType, ...restPasswordProps } = props;

		return wrapExpanded(
			wrapWithField(
			<div
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				style={surfaceEffectStyle}
				className={`group relative ${containerClasses} ${invalidRingClasses} ${!inline ? surfaceEffectClass : ''} ${isDisabled && !copy ? 'pointer-events-none opacity-50' : isDisabled ? 'opacity-75' : ''} ${className}`.trim()}>
				<input
					ref={setRefs}
					id={controlId}
					type={passwordVisible ? 'text' : 'password'}
					size={htmlSize}
					disabled={isDisabled}
					minLength={resolvedMinLength}
					maxLength={resolvedMaxLength}
					aria-invalid={resolvedAriaInvalid}
					aria-describedby={resolvedDescribedBy}
					data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
					className="h-full min-w-0 flex-1 truncate border-none bg-transparent text-[inherit] text-(--text) placeholder:text-(--text-muted) outline-none disabled:cursor-not-allowed disabled:opacity-70"
					onChange={handleTrackedChange as React.ChangeEventHandler<HTMLInputElement>}
					onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLInputElement>}
					onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLInputElement>}
					onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
					{...(restPasswordProps as React.InputHTMLAttributes<HTMLInputElement>)}
				/>
				<div className="flex shrink-0 items-center gap-0.5">
					{renderLengthCounter('px-1')}
					{renderClearBtn()}
					{renderCopyBtn()}
					<button
						type="button"
						disabled={isDisabled}
						aria-label={passwordVisible ? 'Hide password' : 'Show password'}
						aria-pressed={passwordVisible}
						onClick={() => setPasswordVisible((v) => !v)}
						className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-40 ${SEARCH_BTN_SIZES[size]} ${SEARCH_BTN_SHAPES[shape][size]}`}>
						{activeLoading ? (
							<span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-(--accent) border-t-transparent" />
						) : passwordVisible ? (
							<EyeOff className={iconSize} />
						) : (
							<Eye className={iconSize} />
						)}
					</button>
				</div>
			</div>
			)
		);
	}

	const inputType = props.type || (variant === 'default' ? 'text' : variant);
	const numericHtmlMin = isNumericInput && (typeof min === 'string' || typeof min === 'number') ? min : undefined;
	const numericHtmlMax = isNumericInput && (typeof max === 'string' || typeof max === 'number') ? max : undefined;
	const resolvedInputMode = isNumericInput ? (props.inputMode ?? (props.step !== undefined && String(props.step).includes('.') ? 'decimal' : 'numeric')) : props.inputMode;
	const numberBehaviorClasses = isNumericInput ? `${HIDE_NATIVE_NUMBER_SPIN_CLASSES} tabular-nums` : '';
	const stepperMode: 'vertical' | 'horizontal' | null =
		isNumericInput && !inline ? (stepper === true || stepper === 'vertical' ? 'vertical' : stepper === 'horizontal' ? 'horizontal' : null) : null;
	const currentNumericValue = currentText.trim() !== '' ? Number(currentText) : NaN;
	const atNumericMin = numericMin !== undefined && Number.isFinite(currentNumericValue) && currentNumericValue <= numericMin;
	const atNumericMax = numericMax !== undefined && Number.isFinite(currentNumericValue) && currentNumericValue >= numericMax;

	const handleStep = (dir: 1 | -1) => {
		if (isDisabled || props.readOnly) return;
		const el = inputRef.current as HTMLInputElement | null;
		const rawStep = props.step !== undefined && props.step !== 'any' ? Number(props.step) : 1;
		const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1;
		const stepStr = String(step);
		const decimals = stepStr.includes('.') ? (stepStr.split('.')[1]?.length ?? 0) : 0;

		let nextVal: number | null = null;
		if (el && typeof el.stepUp === 'function' && typeof el.stepDown === 'function') {
			try {
				if (dir > 0) el.stepUp();
				else el.stepDown();
				const stepped = Number(el.value);
				if (el.value !== '' && Number.isFinite(stepped)) nextVal = stepped;
			} catch {
				nextVal = null;
			}
		}
		if (nextVal === null) {
			if (Number.isFinite(currentNumericValue)) {
				nextVal = currentNumericValue + dir * step;
			} else {
				nextVal = dir > 0 ? (numericMin ?? 0) : (numericMax ?? 0);
			}
		}
		if (decimals > 0) nextVal = Number(nextVal.toFixed(decimals));
		if (numericMin !== undefined && nextVal < numericMin) nextVal = numericMin;
		if (numericMax !== undefined && nextVal > numericMax) nextVal = numericMax;

		const nextStr = String(nextVal);
		setInteracted(true);
		if (el) {
			el.value = nextStr;
			syncNativeValidity(el);
		}
		if (!isControlled) setUncontrolledText(nextStr);
		if (onChange) {
			const target = (el ?? { value: nextStr, name: props.name ?? '', id: props.id ?? '' }) as HTMLInputElement;
			target.value = nextStr;
			onChange({ target, currentTarget: target } as React.ChangeEvent<HTMLInputElement>);
		}
	};

	const renderStepperControls = () => {
		if (stepperMode !== 'vertical') return null;
		const spec = STEPPER_STACK_SIZES[size];
		return (
			<div data-xrx-input-stepper="vertical" className="flex shrink-0 flex-col justify-center gap-0.5 pl-0.5">
				<button
					type="button"
					tabIndex={-1}
					aria-label="Increment value"
					disabled={isDisabled || props.readOnly || atNumericMax}
					onClick={(e) => {
						e.stopPropagation();
						handleStep(1);
					}}
					className={`flex cursor-pointer items-center justify-center border border-(--border)/12 bg-(--background)/65 text-(--text-muted) transition-colors hover:border-(--accent)/40 hover:bg-(--border)/12 hover:text-(--text) active:bg-(--accent)/18 active:text-(--accent) disabled:pointer-events-none disabled:opacity-35 ${spec.btn} ${SEARCH_BTN_SHAPES[shape][size]}`}>
					<ChevronUp className={spec.icon} aria-hidden="true" />
				</button>
				<button
					type="button"
					tabIndex={-1}
					aria-label="Decrement value"
					disabled={isDisabled || props.readOnly || atNumericMin}
					onClick={(e) => {
						e.stopPropagation();
						handleStep(-1);
					}}
					className={`flex cursor-pointer items-center justify-center border border-(--border)/12 bg-(--background)/65 text-(--text-muted) transition-colors hover:border-(--accent)/40 hover:bg-(--border)/12 hover:text-(--text) active:bg-(--accent)/18 active:text-(--accent) disabled:pointer-events-none disabled:opacity-35 ${spec.btn} ${SEARCH_BTN_SHAPES[shape][size]}`}>
					<ChevronDown className={spec.icon} aria-hidden="true" />
				</button>
			</div>
		);
	};

	if (inline || className.includes('!bg-transparent') || className.includes('bg-transparent!')) {
		const inlineTextSize = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm';
		const inlineInput = (
			<input
				ref={setRefs}
				id={controlId}
				type={inputType}
				inputMode={resolvedInputMode}
				size={htmlSize}
				disabled={isDisabled}
				min={numericHtmlMin}
				max={numericHtmlMax}
				minLength={resolvedMinLength}
				maxLength={resolvedMaxLength}
				aria-invalid={resolvedAriaInvalid}
				aria-describedby={resolvedDescribedBy}
				data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
				onChange={handleTrackedChange as React.ChangeEventHandler<HTMLInputElement>}
				onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLInputElement>}
				onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLInputElement>}
				onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
				className={`w-full min-w-0 border-none bg-transparent p-0 text-(--text) placeholder:text-(--text-muted) outline-none ring-0 focus:ring-0 disabled:pointer-events-none disabled:opacity-50 ${numberBehaviorClasses} ${
					showInvalid ? 'text-(--accent-red) underline decoration-(--accent-red)/70 underline-offset-4' : ''
				} ${inlineTextSize} ${className}`.trim()}
				{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
			/>
		);

		if (!activeLoading && !copy && !canClear) return wrapWithField(inlineInput);

		return wrapWithField(
			<span className="inline-flex w-full items-center gap-1.5">
				{inlineInput}
				{activeLoading && <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-(--accent) border-t-transparent" />}
				{renderClearBtn()}
				{renderCopyBtn()}
			</span>
		);
	}

	if (copy || clearable || showLengthCounter || hasMatchRule || stepperMode) {
		const isHorizontalStepper = stepperMode === 'horizontal';
		const hBtnPad = isHorizontalStepper ? (size === 'sm' ? 'pl-1 pr-1' : 'pl-1.5 pr-1.5') : '';
		const stepIconCls = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';
		return wrapWithField(
			<div
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				style={surfaceEffectStyle}
				className={`group relative ${surfaceClasses} ${invalidRingClasses} ${surfaceEffectClass} flex w-full items-center ${SEARCH_CONTAINER_SIZES[size]} ${hBtnPad} ${INPUT_SHAPES[shape][size]} ${focusWithinRingClasses} ${
					isDisabled ? 'opacity-75' : ''
				} ${className}`.trim()}>
				{isHorizontalStepper && (
					<button
						type="button"
						tabIndex={-1}
						data-xrx-input-stepper="horizontal-dec"
						aria-label="Decrement value"
						disabled={isDisabled || props.readOnly || atNumericMin}
						onClick={(e) => {
							e.stopPropagation();
							handleStep(-1);
						}}
						className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center border border-(--border)/12 bg-(--background)/65 text-(--text-muted) transition-colors hover:border-(--accent)/40 hover:bg-(--border)/12 hover:text-(--text) active:bg-(--accent)/18 active:text-(--accent) disabled:pointer-events-none disabled:opacity-35 ${SEARCH_BTN_SIZES[size]} ${SEARCH_BTN_SHAPES[shape][size]}`}>
						<Minus className={stepIconCls} aria-hidden="true" />
					</button>
				)}
				<input
					ref={setRefs}
					id={controlId}
					type={inputType}
					inputMode={resolvedInputMode}
					size={htmlSize}
					disabled={isDisabled}
					min={numericHtmlMin}
					max={numericHtmlMax}
					minLength={resolvedMinLength}
					maxLength={resolvedMaxLength}
					aria-invalid={resolvedAriaInvalid}
					aria-describedby={resolvedDescribedBy}
					data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
					onChange={handleTrackedChange as React.ChangeEventHandler<HTMLInputElement>}
					onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLInputElement>}
					onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLInputElement>}
					onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
					className={`h-full min-w-0 flex-1 truncate border-none bg-transparent text-[inherit] text-(--text) placeholder:text-(--text-muted) outline-none disabled:cursor-not-allowed disabled:opacity-70 ${numberBehaviorClasses} ${isHorizontalStepper ? 'text-center' : ''}`.trim()}
					{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
				/>
				<div className="flex shrink-0 items-center gap-0.5 pr-0.5">
					{renderLengthCounter('px-1')}
					{isMatchSatisfied && !activeLoading && (
						<span aria-hidden="true" data-xrx-match-valid="true" className="flex h-6 w-6 items-center justify-center text-(--accent-green)">
							<Check className={size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-4.5 w-4.5' : 'h-4 w-4'} strokeWidth={2.5} />
						</span>
					)}
					{activeLoading && <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-(--accent) border-t-transparent" />}
					{renderClearBtn()}
					{renderCopyBtn()}
					{renderStepperControls()}
					{isHorizontalStepper && (
						<button
							type="button"
							tabIndex={-1}
							data-xrx-input-stepper="horizontal-inc"
							aria-label="Increment value"
							disabled={isDisabled || props.readOnly || atNumericMax}
							onClick={(e) => {
								e.stopPropagation();
								handleStep(1);
							}}
							className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center border border-(--border)/12 bg-(--background)/65 text-(--text-muted) transition-colors hover:border-(--accent)/40 hover:bg-(--border)/12 hover:text-(--text) active:bg-(--accent)/18 active:text-(--accent) disabled:pointer-events-none disabled:opacity-35 ${SEARCH_BTN_SIZES[size]} ${SEARCH_BTN_SHAPES[shape][size]}`}>
							<Plus className={stepIconCls} aria-hidden="true" />
						</button>
					)}
				</div>
			</div>
		);
	}

	const inputEl = (
		<input
			ref={setRefs}
			id={controlId}
			type={inputType}
			inputMode={resolvedInputMode}
			size={htmlSize}
			disabled={isDisabled}
			min={numericHtmlMin}
			max={numericHtmlMax}
			minLength={resolvedMinLength}
			maxLength={resolvedMaxLength}
			aria-invalid={resolvedAriaInvalid}
			aria-describedby={resolvedDescribedBy}
			data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
			data-animate={anim.mode ?? undefined}
			data-glow={anim.glowMode ?? undefined}
			data-border={!resolvedBorder.isEffect ? resolvedBorder.mode ?? undefined : undefined}
			data-border-variant={!resolvedBorder.isEffect && resolvedBorder.mode ? resolvedBorder.variant : undefined}
			onChange={handleTrackedChange as React.ChangeEventHandler<HTMLInputElement>}
			onBlur={handleTrackedBlur as React.FocusEventHandler<HTMLInputElement>}
			onInvalid={handleTrackedInvalid as React.FormEventHandler<HTMLInputElement>}
			onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
			className={`${surfaceClasses} ${invalidRingClasses} ${anim.className} ${resolvedBorder.isEffect ? 'border-transparent!' : nativeOnlyBorderClass} w-full ${INPUT_SIZES[size]} ${INPUT_SHAPES[shape][size]} ${numberBehaviorClasses} ${activeLoading ? 'pr-9' : ''} ${className}`.trim()}
			{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
			style={surfaceEffectStyle || props.style ? { ...surfaceEffectStyle, ...props.style } : undefined}
		/>
	);

	const wrappedInputEl = resolvedBorder.isEffect ? (
		<div
			data-border={resolvedBorder.mode ?? undefined}
			data-border-variant={resolvedBorder.variant}
			className={`relative w-full ${INPUT_SHAPES[shape][size]} ${resolvedBorder.className}`}>
			{inputEl}
		</div>
	) : (
		inputEl
	);

	if (!activeLoading) return wrapWithField(wrappedInputEl);

	return wrapWithField(
		<div className="relative w-full">
			{wrappedInputEl}
			<span
				aria-hidden="true"
				className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-(--accent) border-t-transparent"
			/>
		</div>
	);
}
