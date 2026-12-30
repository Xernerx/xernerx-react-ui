/** @format */

'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Pipette, X } from 'lucide-react';
import { XERNERX_ACCENT_PRESETS, useSafeLocale, useSafeTheme, useSafeToast } from '@xernerx/react-providers';
import type { InputShape, InputSize } from './Input';
import { Spinner } from './Spinner';
import { Tooltip } from './Tooltip';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export const DEFAULT_COLOR_PRESETS: string[] = Object.values(XERNERX_ACCENT_PRESETS);

const DEFAULT_SWATCH_LABELS: Record<string, string> = Object.entries(XERNERX_ACCENT_PRESETS).reduce<Record<string, string>>((acc, [name, hex]) => {
	acc[hex.toLowerCase()] = name.charAt(0).toUpperCase() + name.slice(1);
	return acc;
}, {});

const DEFAULT_RECENT_KEY = 'xernerx_recent_colors';

export interface ColorInputProps {
	value?: string | number | readonly string[];
	defaultValue?: string | number | readonly string[];
	onChange?: React.ChangeEventHandler<HTMLInputElement>;
	/** Curated hex swatches shown in the popover (defaults to the 30 unique Xernerx accent presets; pass `[]` to hide) */
	swatches?: string[];
	/** Deprecated alias for `swatches` */
	presets?: string[];
	/** Optional controlled list of recently used hex colors */
	recent?: string[];
	/** Called whenever a committed color is added to `recent` */
	onRecentChange?: (recent: string[]) => void;
	/** Maximum number of recent colors stored/shown (default `10`) */
	maxRecent?: number;
	/** Auto-persist recent colors in `localStorage` when uncontrolled (default `true`) */
	persistRecent?: boolean;
	/** `localStorage` key used when `persistRecent` is enabled (default `'xernerx_recent_colors'`) */
	recentKey?: string;
	/** Show the interactive HSV saturation/brightness canvas, hue bar, and HSV readout (default `true`; set `false` for swatches-only mode) */
	palette?: boolean;
	/** Combine `n` color slots into one gradient-mix trigger and `n` stacked hue sliders inside one popout (`multi={2}`, `3`, `4`, …) */
	multi?: number;
	/** Controlled hex color array used when `multi > 1` */
	values?: string[];
	/** Uncontrolled initial hex color array used when `multi > 1` */
	defaultValues?: string[];
	/** Callback fired whenever any color slot changes when `multi > 1` */
	onValuesChange?: (values: string[]) => void;
	/** Optional labels for each slot when `multi > 1` (e.g. `['Accent', 'Secondary']`) */
	labels?: string[];
	/** Optional subtle label displayed above the live gradient preview bar when `multi > 1` (default `'Custom stops'`) */
	gradientLabel?: React.ReactNode;
	name?: string;
	id?: string;
	size?: InputSize;
	shape?: InputShape;
	/** Render only the clickable color swatch trigger (ideal for compact toolbars & headers) */
	swatchOnly?: boolean;
	ghost?: boolean;
	inline?: boolean;
	clearable?: boolean;
	copy?: boolean;
	toastTitle?: string;
	toastDescription?: string;
	loading?: boolean;
	error?: boolean;
	placeholder?: string;
	disabled?: boolean;
	readOnly?: boolean;
	required?: boolean;
	surfaceClassName?: string;
	surfaceStyle?: React.CSSProperties;
	dataAnimate?: string;
	dataGlow?: string;
	className?: string;
	'aria-label'?: string;
}

interface HsvColor {
	h: number; // 0..360
	s: number; // 0..100
	v: number; // 0..100
}

function normalizeHex(raw: string): string | null {
	const cleaned = raw.trim().replace(/^#/, '');
	if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
		const [r, g, b] = cleaned.split('');
		return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
	}
	if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
		return `#${cleaned}`.toLowerCase();
	}
	return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
	const norm = normalizeHex(hex);
	if (!norm) return null;
	return {
		r: parseInt(norm.slice(1, 3), 16),
		g: parseInt(norm.slice(3, 5), 16),
		b: parseInt(norm.slice(5, 7), 16),
	};
}

function rgbToHsv(r: number, g: number, b: number): HsvColor {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;
	const max = Math.max(rn, gn, bn);
	const min = Math.min(rn, gn, bn);
	const d = max - min;
	let h = 0;
	if (d !== 0) {
		if (max === rn) h = ((gn - bn) / d) % 6;
		else if (max === gn) h = (bn - rn) / d + 2;
		else h = (rn - gn) / d + 4;
		h = Math.round(h * 60);
		if (h < 0) h += 360;
	}
	const s = max === 0 ? 0 : Math.round((d / max) * 100);
	const v = Math.round(max * 100);
	return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
	const sn = Math.max(0, Math.min(100, s)) / 100;
	const vn = Math.max(0, Math.min(100, v)) / 100;
	const c = vn * sn;
	const hh = ((h % 360) + 360) % 360;
	const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
	const m = vn - c;
	let rn = 0;
	let gn = 0;
	let bn = 0;
	if (hh < 60) [rn, gn, bn] = [c, x, 0];
	else if (hh < 120) [rn, gn, bn] = [x, c, 0];
	else if (hh < 180) [rn, gn, bn] = [0, c, x];
	else if (hh < 240) [rn, gn, bn] = [0, x, c];
	else if (hh < 300) [rn, gn, bn] = [x, 0, c];
	else [rn, gn, bn] = [c, 0, x];

	const toHex = (n: number) =>
		Math.round((n + m) * 255)
			.toString(16)
			.padStart(2, '0');
	return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`;
}

function hexToHsv(hex: string): HsvColor {
	const rgb = hexToRgb(hex);
	if (!rgb) return { h: 247, s: 51, v: 96 };
	return rgbToHsv(rgb.r, rgb.g, rgb.b);
}

const CONTAINER_SIZES: Record<InputSize, string> = {
	sm: 'h-8 pl-2 pr-1 text-xs gap-1.5',
	md: 'h-10 pl-2.5 pr-1.5 text-sm gap-2',
	lg: 'h-12 pl-3 pr-1.5 text-base gap-2.5',
};

const SWATCH_SIZES: Record<InputSize, string> = {
	sm: 'h-5 w-5',
	md: 'h-6 w-6',
	lg: 'h-7 w-7',
};

const ACTION_BTN_SIZES: Record<InputSize, string> = {
	sm: 'h-6 w-6',
	md: 'h-7 w-7',
	lg: 'h-9 w-9',
};

const SHAPES: Record<InputShape, Record<InputSize, string>> = {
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

const BTN_SHAPES: Record<InputShape, Record<InputSize, string>> = {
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

const POPOUT_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[0.875rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.25rem]',
	squircle: 'rounded-[1.5rem] [corner-shape:squircle]',
	pill: 'rounded-3xl',
};

const CANVAS_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.5rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-2xl',
};

const SLOT_CARD_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.5rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-2xl',
};

const MINI_SWATCH_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-md',
	deep: 'rounded-[0.5rem]',
	squircle: 'rounded-[0.375rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const READOUT_INPUT_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-[0.75rem]',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const TRACK_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-md',
	deep: 'rounded-[0.5rem]',
	squircle: 'rounded-[0.375rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const THUMB_SHAPES: Record<InputShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.1875rem]',
	bevel: 'rounded-[0.25rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]',
	rounded: 'rounded-[0.3125rem]',
	deep: 'rounded-[0.4375rem]',
	squircle: 'rounded-[0.375rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

function readStoredRecent(key: string, max: number): string[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(key);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		const seen = new Set<string>();
		const list: string[] = [];
		for (const item of parsed) {
			if (typeof item !== 'string') continue;
			const norm = normalizeHex(item);
			if (!norm || seen.has(norm)) continue;
			seen.add(norm);
			list.push(norm);
			if (list.length >= max) break;
		}
		return list;
	} catch {
		return [];
	}
}

const RECENT_SYNC_EVENT = 'xernerx:recent-colors-change';

function writeStoredRecent(key: string, list: string[]): void {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(key, JSON.stringify(list));
		window.dispatchEvent(new CustomEvent(RECENT_SYNC_EVENT, { detail: { key, list } }));
	} catch {}
}

export function ColorInput({
	value,
	defaultValue,
	onChange,
	swatches,
	presets,
	recent: controlledRecent,
	onRecentChange,
	maxRecent = 10,
	persistRecent = true,
	recentKey = DEFAULT_RECENT_KEY,
	palette = true,
	multi,
	values: controlledValues,
	defaultValues,
	onValuesChange,
	labels,
	gradientLabel,
	name,
	id,
	size = 'md',
	shape: explicitShape,
	swatchOnly = false,
	ghost = false,
	inline = false,
	clearable = false,
	copy = false,
	toastTitle,
	toastDescription,
	loading = false,
	error = false,
	placeholder = '#8b7cf6',
	disabled = false,
	readOnly = false,
	required = false,
	surfaceClassName = '',
	surfaceStyle,
	dataAnimate,
	dataGlow,
	className = '',
	'aria-label': ariaLabel,
}: ColorInputProps) {
	const { t } = useSafeLocale();
	const { toast } = useSafeToast();
	const { shape: themeShape } = useSafeTheme();
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: InputShape = resolvedShapeInput && resolvedShapeInput in SHAPES ? resolvedShapeInput : 'squircle';
	const slotCount = typeof multi === 'number' && Number.isFinite(multi) && Math.floor(multi) > 1 ? Math.floor(multi) : 1;
	const isMulti = slotCount > 1;
	const isControlled = isMulti ? controlledValues !== undefined : value !== undefined;
	const [activeIndex, setActiveIndex] = useState(0);
	const safeActiveIndex = isMulti ? Math.min(Math.max(0, activeIndex), slotCount - 1) : 0;

	const initialStr = typeof (value !== undefined ? value : defaultValue) === 'string' ? String(value !== undefined ? value : defaultValue) : '';
	const [internalVal, setInternalVal] = useState<string>(initialStr);
	const [internalValues, setInternalValues] = useState<string[]>(() =>
		Array.from({ length: slotCount }, (_, i) => defaultValues?.[i] ?? (i === 0 ? initialStr || '#8b7cf6' : DEFAULT_COLOR_PRESETS[i % DEFAULT_COLOR_PRESETS.length] ?? '#a855f7'))
	);

	const activeValues: string[] = isMulti
		? Array.from({ length: slotCount }, (_, i) => {
				const source = controlledValues !== undefined ? controlledValues : internalValues;
				return source[i] ?? (i === 0 ? '#8b7cf6' : DEFAULT_COLOR_PRESETS[i % DEFAULT_COLOR_PRESETS.length] ?? '#a855f7');
			})
		: [];

	const currentVal = isMulti ? (activeValues[safeActiveIndex] ?? '#8b7cf6') : value !== undefined ? (typeof value === 'string' ? value : '') : internalVal;

	const [draft, setDraft] = useState<string>(currentVal);
	const [hsvList, setHsvList] = useState<HsvColor[]>(() =>
		Array.from({ length: slotCount }, (_, i) => {
			const src = isMulti
				? (controlledValues ?? defaultValues)?.[i] ?? (i === 0 ? initialStr || '#8b7cf6' : DEFAULT_COLOR_PRESETS[i % DEFAULT_COLOR_PRESETS.length] ?? '#a855f7')
				: initialStr || '#8b7cf6';
			return hexToHsv(src);
		})
	);
	const hsv = hsvList[safeActiveIndex] ?? { h: 247, s: 51, v: 96 };
	const [open, setOpen] = useState(false);
	const [mounted, setMounted] = useState(false);
	const [copied, setCopied] = useState(false);
	const [interacted, setInteracted] = useState(false);
	const [internalRecent, setInternalRecent] = useState<string[]>([]);
	const [coords, setCoords] = useState<{ top?: number; bottom?: number; left: number; openUpwards: boolean } | null>(null);

	const containerRef = useRef<HTMLDivElement>(null);
	const popoverRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const dirtySlotsRef = useRef<Map<number, string>>(new Map());
	const activeValuesRef = useRef<string[]>(activeValues);
	const hsvListRef = useRef<HsvColor[]>(hsvList);
	activeValuesRef.current = activeValues;
	hsvListRef.current = hsvList;

	const resolvedSwatches = swatches ?? presets ?? DEFAULT_COLOR_PRESETS;
	const isRecentControlled = controlledRecent !== undefined;
	const safeMaxRecent = Math.max(0, Math.floor(maxRecent));

	const displayRecent = React.useMemo(() => {
		const source = isRecentControlled ? controlledRecent : internalRecent;
		const seen = new Set<string>();
		const out: string[] = [];
		for (const item of source) {
			const norm = normalizeHex(item);
			if (!norm || seen.has(norm)) continue;
			seen.add(norm);
			out.push(norm);
			if (out.length >= safeMaxRecent) break;
		}
		return out;
	}, [controlledRecent, internalRecent, isRecentControlled, safeMaxRecent]);

	useEffect(() => {
		setMounted(true);
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		};
	}, []);

	// Sync recent colors across all mounted ColorInputs (same tab via CustomEvent + other tabs via storage event)
	useEffect(() => {
		if (isRecentControlled || !persistRecent || safeMaxRecent <= 0 || typeof window === 'undefined') return;
		setInternalRecent(readStoredRecent(recentKey, safeMaxRecent));

		const handleLocalSync = (e: Event) => {
			const detail = (e as CustomEvent<{ key?: string; list?: string[] }>).detail;
			if (!detail || detail.key !== recentKey || !Array.isArray(detail.list)) return;
			setInternalRecent(detail.list.slice(0, safeMaxRecent));
		};
		const handleStorageSync = (e: StorageEvent) => {
			if (e.key !== recentKey && e.key !== null) return;
			setInternalRecent(readStoredRecent(recentKey, safeMaxRecent));
		};

		window.addEventListener(RECENT_SYNC_EVENT, handleLocalSync);
		window.addEventListener('storage', handleStorageSync);
		return () => {
			window.removeEventListener(RECENT_SYNC_EVENT, handleLocalSync);
			window.removeEventListener('storage', handleStorageSync);
		};
	}, [isRecentControlled, persistRecent, recentKey, safeMaxRecent]);

	const recordRecent = useCallback(
		(rawHex: string) => {
			if (safeMaxRecent <= 0) return;
			const norm = normalizeHex(rawHex);
			if (!norm) return;
			const prev = isRecentControlled
				? controlledRecent
				: persistRecent
					? readStoredRecent(recentKey, safeMaxRecent)
					: internalRecent;
			const next = [norm, ...prev.map((c) => normalizeHex(c)).filter((c): c is string => Boolean(c) && c !== norm)].slice(0, safeMaxRecent);
			if (!isRecentControlled) {
				setInternalRecent(next);
				if (persistRecent) writeStoredRecent(recentKey, next);
			}
			onRecentChange?.(next);
		},
		[controlledRecent, internalRecent, isRecentControlled, onRecentChange, persistRecent, recentKey, safeMaxRecent]
	);

	const valuesKey = isMulti ? activeValues.join('|') : currentVal;
	useEffect(() => {
		setDraft(currentVal);
		setHsvList((prev) =>
			Array.from({ length: slotCount }, (_, i) => {
				const targetHex = isMulti ? activeValuesRef.current[i] : currentVal;
				const norm = normalizeHex(targetHex ?? '');
				if (!norm) return prev[i] ?? { h: 247, s: 51, v: 96 };
				const existing = prev[i];
				if (existing && hsvToHex(existing.h, existing.s, existing.v) === norm) {
					return existing;
				}
				return hexToHsv(norm);
			})
		);
	}, [valuesKey, currentVal, isMulti, slotCount]);

	const emitSlotValue = useCallback(
		(slotIdx: number, nextHex: string, markDirty = false) => {
			setInteracted(true);
			const norm = normalizeHex(nextHex);
			if (markDirty && norm) {
				dirtySlotsRef.current.set(slotIdx, norm);
			}
			if (isMulti) {
				const nextArr = Array.from({ length: slotCount }, (_, idx) => (idx === slotIdx ? nextHex : activeValuesRef.current[idx] ?? '#8b7cf6'));
				activeValuesRef.current = nextArr;
				if (!isControlled) setInternalValues(nextArr);
				if (slotIdx === safeActiveIndex) setDraft(nextHex);
				onValuesChange?.(nextArr);
			} else {
				if (!isControlled) setInternalVal(nextHex);
				setDraft(nextHex);
			}
			if (onChange) {
				const syntheticTarget = Object.assign(inputRef.current ?? ({ name: name ?? '', id: id ?? '' } as HTMLInputElement), {
					value: nextHex,
				});
				onChange({
					target: syntheticTarget,
					currentTarget: syntheticTarget,
				} as React.ChangeEvent<HTMLInputElement>);
			}
		},
		[id, isControlled, isMulti, name, onChange, onValuesChange, safeActiveIndex, slotCount]
	);

	const emitValue = useCallback((nextHex: string, markDirty = false) => emitSlotValue(safeActiveIndex, nextHex, markDirty), [emitSlotValue, safeActiveIndex]);

	const setSlotHsv = useCallback((slotIdx: number, nextHsv: HsvColor) => {
		setHsvList((prev) => {
			const next = Array.from({ length: slotCount }, (_, i) => (i === slotIdx ? nextHsv : prev[i] ?? { h: 247, s: 51, v: 96 }));
			hsvListRef.current = next;
			return next;
		});
	}, [slotCount]);

	const closePopover = useCallback(() => {
		setOpen(false);
		if (dirtySlotsRef.current.size > 0) {
			for (const hex of dirtySlotsRef.current.values()) {
				recordRecent(hex);
			}
			dirtySlotsRef.current.clear();
		}
	}, [recordRecent]);

	const updatePosition = useCallback(() => {
		const el = containerRef.current;
		if (!el || typeof window === 'undefined') return;
		const rect = el.getBoundingClientRect();
		const popW = 280;
		const multiExtra = isMulti ? Math.min(slotCount, 4) * 42 + 44 : 0;
		const estimatedH = (palette ? 400 : 220) + multiExtra;
		const measuredH = popoverRef.current?.offsetHeight || estimatedH;
		const spaceBelow = window.innerHeight - rect.bottom - 12;
		const spaceAbove = rect.top - 12;
		const openUpwards = spaceBelow < measuredH && spaceAbove > spaceBelow;
		const rawTop = openUpwards ? rect.top - measuredH - 8 : rect.bottom + 8;
		const maxTop = Math.max(8, window.innerHeight - measuredH - 8);
		const top = Math.max(8, Math.min(maxTop, rawTop));
		const left = Math.max(8, Math.min(window.innerWidth - popW - 8, rect.left));
		setCoords({
			top,
			bottom: undefined,
			left,
			openUpwards,
		});
	}, [isMulti, palette, slotCount]);

	useIsomorphicLayoutEffect(() => {
		if (!open) return;
		updatePosition();
		const rafId = window.requestAnimationFrame(updatePosition);
		window.addEventListener('scroll', updatePosition, true);
		window.addEventListener('resize', updatePosition);
		return () => {
			window.cancelAnimationFrame(rafId);
			window.removeEventListener('scroll', updatePosition, true);
			window.removeEventListener('resize', updatePosition);
		};
	}, [open, updatePosition]);

	useEffect(() => {
		if (!open) return;
		const handleOutside = (e: MouseEvent) => {
			const target = e.target as Node;
			if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
				closePopover();
			}
		};
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.stopPropagation();
				closePopover();
			}
		};
		document.addEventListener('mousedown', handleOutside);
		window.addEventListener('keydown', handleEsc, true);
		return () => {
			document.removeEventListener('mousedown', handleOutside);
			window.removeEventListener('keydown', handleEsc, true);
		};
	}, [closePopover, open]);

	const isDisabled = Boolean(disabled || loading);
	const normalizedCurrent = normalizeHex(currentVal);
	const isFormatInvalid = Boolean(draft.trim() !== '' && !normalizeHex(draft));
	const isRequiredMissing = Boolean(required && currentVal.trim() === '');
	const showInvalid = Boolean(error) || isFormatInvalid || (interacted && isRequiredMissing);

	const updateSvFromPointer = (clientX: number, clientY: number) => {
		const el = canvasRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const s = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
		const v = Math.max(0, Math.min(100, Math.round((1 - (clientY - rect.top) / rect.height) * 100)));
		const prev = hsvListRef.current[safeActiveIndex] ?? { h: 247, s: 51, v: 96 };
		const next = { ...prev, s, v };
		setSlotHsv(safeActiveIndex, next);
		emitSlotValue(safeActiveIndex, hsvToHex(next.h, next.s, next.v), true);
	};

	const updateHueFromPointer = (slotIdx: number, clientX: number, el: HTMLDivElement) => {
		const rect = el.getBoundingClientRect();
		const h = Math.max(0, Math.min(359, Math.round(((clientX - rect.left) / rect.width) * 359)));
		const prev = hsvListRef.current[slotIdx] ?? { h: 247, s: 51, v: 96 };
		const next = { ...prev, h };
		if (isMulti && activeIndex !== slotIdx) setActiveIndex(slotIdx);
		setSlotHsv(slotIdx, next);
		emitSlotValue(slotIdx, hsvToHex(next.h, next.s, next.v), true);
	};

	const handleCopy = (e: React.MouseEvent) => {
		e.stopPropagation();
		const toCopy = normalizedCurrent ?? draft;
		if (!toCopy) return;
		void navigator.clipboard?.writeText(toCopy);
		setCopied(true);
		if (toastTitle) toast({ type: 'success', title: toastTitle, description: toastDescription });
		if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
	};

	const surfaceClasses = inline
		? 'inline-flex items-center gap-1.5 border-none bg-transparent p-0'
		: ghost
			? `flex w-full items-center border bg-transparent transition-all ${CONTAINER_SIZES[size]} ${SHAPES[shape][size]} ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-within:border-(--accent-red) focus-within:ring-(--accent-red)'
						: 'border-transparent hover:bg-(--border)/10 focus-within:bg-(--foreground)/25 focus-within:ring-2 focus-within:ring-(--accent)'
				}`
			: `flex w-full items-center border bg-(--foreground)/30 shadow-xs backdrop-blur-md transition-all ${CONTAINER_SIZES[size]} ${SHAPES[shape][size]} ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-within:border-(--accent-red) focus-within:ring-(--accent-red)'
						: 'border-(--border)/12 focus-within:border-transparent focus-within:ring-2 focus-within:ring-(--accent)'
				}`;

	const activeSwatchColor = normalizedCurrent ?? hsvToHex(hsv.h, hsv.s, hsv.v);
	const pureHueHex = hsvToHex(hsv.h, 100, 100);
	const iconCls = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';

	const getSlotLabel = (idx: number) => labels?.[idx] ?? (isMulti ? `Color ${idx + 1}` : ariaLabel ?? 'Open color picker');

	const normalizedMultiValues = isMulti ? activeValues.map((hex) => normalizeHex(hex) ?? hex) : [];
	const gradientMixBg = isMulti ? `linear-gradient(135deg, ${normalizedMultiValues.join(', ')})` : undefined;
	const gradientBarBg = isMulti ? `linear-gradient(90deg, ${normalizedMultiValues.join(', ')})` : undefined;

	const swatchTriggerSizes: Record<InputSize, string> = {
		sm: 'h-8 w-8 p-1',
		md: 'h-10 w-10 p-1.5',
		lg: 'h-12 w-12 p-1.5',
	};

	const swatchInnerShape: Record<InputShape, string> = {
		square: 'rounded-none',
		sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.1875rem]',
	bevel: 'rounded-[0.25rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]',
		rounded: 'rounded-md',
	deep: 'rounded-[0.5rem]',
		squircle: 'rounded-[0.4375rem] [corner-shape:squircle]',
		pill: 'rounded-full',
	};

	const triggerTooltipContent = isMulti ? (
		<span className="flex flex-col gap-1">
			{normalizedMultiValues.map((hex, idx) => (
				<span key={idx} className="inline-flex items-center gap-1.5 whitespace-nowrap">
					<span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full border border-(--border)/30" style={{ backgroundColor: hex }} />
					<span>{getSlotLabel(idx)}</span>
					<span className="font-mono uppercase opacity-75">{hex}</span>
				</span>
			))}
		</span>
	) : undefined;

	return (
		<div ref={containerRef} className={`relative ${inline || swatchOnly ? 'inline-flex' : 'w-full'} ${className}`.trim()}>
			{isMulti && name && activeValues.map((hex, i) => <input key={`${name}-${i}`} type="hidden" name={name} value={hex} disabled={isDisabled} />)}
			{swatchOnly ? (
				isMulti ? (
					<Tooltip content={triggerTooltipContent} position="bottom" shape={shape} disabled={isDisabled || readOnly}>
						<button
							type="button"
							id={id}
							disabled={isDisabled || readOnly}
							aria-label={ariaLabel ?? 'Open gradient color picker'}
							aria-expanded={open}
							data-xrx-color-multi={slotCount}
							data-animate={dataAnimate}
							data-glow={dataGlow}
							style={surfaceStyle}
							onClick={() => (open ? closePopover() : setOpen(true))}
							className={`inline-flex shrink-0 cursor-pointer items-center justify-center border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) disabled:pointer-events-none disabled:opacity-50 ${
								ghost ? 'border-transparent bg-transparent hover:bg-(--border)/10' : 'border-(--border)/12 bg-(--foreground)/30 shadow-xs backdrop-blur-md hover:border-(--accent)/45'
							} ${swatchTriggerSizes[size]} ${SHAPES[shape][size]} ${surfaceClassName}`.trim()}>
							<span
								aria-hidden="true"
								className={`block h-full w-full border border-(--border)/20 shadow-xs transition-transform hover:scale-105 ${swatchInnerShape[shape]}`}
								style={{ backgroundImage: gradientMixBg }}
							/>
						</button>
					</Tooltip>
				) : (
					<button
						type="button"
						id={id}
						disabled={isDisabled || readOnly}
						aria-label={ariaLabel ?? 'Open color picker'}
						aria-expanded={open}
						data-animate={dataAnimate}
						data-glow={dataGlow}
						style={surfaceStyle}
						onClick={() => (open ? closePopover() : setOpen(true))}
						className={`inline-flex shrink-0 cursor-pointer items-center justify-center border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) disabled:pointer-events-none disabled:opacity-50 ${
							ghost ? 'border-transparent bg-transparent hover:bg-(--border)/10' : 'border-(--border)/12 bg-(--foreground)/30 shadow-xs backdrop-blur-md hover:border-(--accent)/45'
						} ${swatchTriggerSizes[size]} ${SHAPES[shape][size]} ${surfaceClassName}`.trim()}>
						<span
							aria-hidden="true"
							className={`block h-full w-full border border-(--border)/20 shadow-xs transition-transform hover:scale-105 ${swatchInnerShape[shape]}`}
							style={{
								backgroundColor: normalizedCurrent ? activeSwatchColor : 'transparent',
								backgroundImage: normalizedCurrent
									? undefined
									: 'linear-gradient(45deg, var(--border) 25%, transparent 25%), linear-gradient(-45deg, var(--border) 25%, transparent 25%)',
								backgroundSize: '0.5rem 0.5rem',
							}}
						/>
					</button>
				)
			) : (
				<div
					data-animate={dataAnimate}
					data-glow={dataGlow}
					style={surfaceStyle}
					className={`${surfaceClasses} ${surfaceClassName} ${isDisabled && !copy ? 'pointer-events-none opacity-50' : isDisabled ? 'opacity-75' : ''}`.trim()}>
					{isMulti ? (
						<Tooltip content={triggerTooltipContent} position="bottom" shape={shape} disabled={isDisabled || readOnly}>
							<button
								type="button"
								disabled={isDisabled || readOnly}
								aria-label={ariaLabel ?? 'Open gradient color picker'}
								aria-expanded={open}
								data-xrx-color-multi={slotCount}
								onClick={() => (open ? closePopover() : setOpen(true))}
								className={`relative shrink-0 cursor-pointer border border-(--border)/25 shadow-xs transition-transform hover:scale-105 disabled:cursor-not-allowed ${SWATCH_SIZES[size]} ${swatchInnerShape[shape]}`}
								style={{ backgroundImage: gradientMixBg }}
							/>
						</Tooltip>
					) : (
						<button
							type="button"
							disabled={isDisabled || readOnly}
							aria-label="Open color picker"
							aria-expanded={open}
							onClick={() => (open ? closePopover() : setOpen(true))}
							className={`relative shrink-0 cursor-pointer border border-(--border)/25 shadow-xs transition-transform hover:scale-105 disabled:cursor-not-allowed ${SWATCH_SIZES[size]} ${swatchInnerShape[shape]}`}
							style={{
								backgroundColor: normalizedCurrent ? activeSwatchColor : 'transparent',
								backgroundImage: normalizedCurrent
									? undefined
									: 'linear-gradient(45deg, var(--border) 25%, transparent 25%), linear-gradient(-45deg, var(--border) 25%, transparent 25%)',
								backgroundSize: '0.5rem 0.5rem',
							}}
						/>
					)}

					<input
						ref={inputRef}
						id={id}
						name={name}
						type="text"
						value={draft}
						disabled={isDisabled}
						readOnly={readOnly}
						required={required}
						placeholder={placeholder}
						aria-label={ariaLabel}
						aria-invalid={showInvalid ? 'true' : 'false'}
						onChange={(e) => {
							const next = e.target.value;
							setInteracted(true);
							setDraft(next);
							const norm = normalizeHex(next);
							if (norm) {
								setSlotHsv(safeActiveIndex, hexToHsv(norm));
								emitValue(norm);
							} else if (next.trim() === '') {
								emitValue('');
							}
						}}
						onBlur={() => {
							setInteracted(true);
							const norm = normalizeHex(draft);
							if (norm) {
								emitValue(norm);
								recordRecent(norm);
							}
						}}
						className="h-full min-w-0 flex-1 border-none bg-transparent font-mono text-[inherit] text-(--text) placeholder:text-(--text-muted) outline-none"
					/>

					<div className="flex shrink-0 items-center gap-0.5">
						{loading && <Spinner size="xs" aria-hidden="true" />}
						{clearable && draft.length > 0 && !isDisabled && !readOnly && (
							<button
								type="button"
								tabIndex={-1}
								aria-label="Clear color"
								onClick={(e) => {
									e.stopPropagation();
									emitValue('');
								}}
								className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) ${ACTION_BTN_SIZES[size]} ${BTN_SHAPES[shape][size]}`}>
								<X className={iconCls} />
							</button>
						)}
						{copy && (
							<button
								type="button"
								disabled={loading}
								aria-label={copied ? t('common.copied') : t('common.copy')}
								onClick={handleCopy}
								className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) ${ACTION_BTN_SIZES[size]} ${BTN_SHAPES[shape][size]}`}>
								{copied ? <Check className={`${iconCls} text-(--accent-green)`} /> : <Copy className={iconCls} />}
							</button>
						)}
						<button
							type="button"
							disabled={isDisabled || readOnly}
							aria-label={palette ? 'Toggle color palette' : 'Toggle color swatches'}
							onClick={() => (open ? closePopover() : setOpen(true))}
							className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-40 ${ACTION_BTN_SIZES[size]} ${BTN_SHAPES[shape][size]}`}>
							<Pipette className={iconCls} />
						</button>
					</div>
				</div>
			)}

			{mounted &&
				typeof document !== 'undefined' &&
				createPortal(
					<AnimatePresence>
						{open && coords && (
							<motion.div
								ref={popoverRef}
								role="dialog"
								aria-label="Color picker"
								data-shape={shape}
								initial={{ opacity: 0, y: coords.openUpwards ? 6 : -6, scale: 0.98 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: coords.openUpwards ? 6 : -6, scale: 0.98 }}
								transition={{ duration: 0.14, ease: 'easeOut' }}
								className={`xrx-overlay-surface fixed z-[100055] flex w-[17.5rem] flex-col gap-3 border border-(--border)/15 bg-(--background)/96 p-3 font-sans text-(--text) antialiased shadow-2xl backdrop-blur-xl ${POPOUT_SHAPES[shape]}`}
								style={{ top: coords.top, bottom: coords.bottom, left: coords.left }}>
								{isMulti && (
									<div className="flex flex-col gap-1">
										<div className="flex items-center justify-between gap-2 text-[0.625rem] font-bold uppercase tracking-wider text-(--text-muted)">
											<span>{gradientLabel ?? 'Custom stops'}</span>
											<span className="font-mono font-medium normal-case opacity-80">{slotCount} stops</span>
										</div>
										<div
											aria-hidden="true"
											data-color-section="gradient-preview"
											className={`h-2.5 w-full shrink-0 border border-(--border)/15 shadow-inner ${TRACK_SHAPES[shape]}`}
											style={{ backgroundImage: gradientBarBg }}
										/>
									</div>
								)}
								{isMulti && !palette && (
									<div data-color-section="slots" className="flex flex-wrap items-center gap-1 border-b border-(--border)/10 pb-2.5">
										{normalizedMultiValues.map((norm, idx) => {
											const isActiveSlot = safeActiveIndex === idx;
											return (
												<button
													key={idx}
													type="button"
													aria-pressed={isActiveSlot}
													onClick={() => setActiveIndex(idx)}
													className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 border px-2 py-1 text-[0.6875rem] font-semibold transition-colors ${READOUT_INPUT_SHAPES[shape]} ${
														isActiveSlot
															? 'border-(--accent)/55 bg-(--accent)/12 text-(--text)'
															: 'border-(--border)/12 bg-(--foreground)/35 text-(--text-muted) hover:text-(--text)'
													}`}>
													<span aria-hidden="true" className={`h-3 w-3 shrink-0 border border-(--border)/25 ${MINI_SWATCH_SHAPES[shape]}`} style={{ backgroundColor: norm }} />
													<span className="truncate">{getSlotLabel(idx)}</span>
												</button>
											);
										})}
									</div>
								)}
								{palette && (
									<>
										{/* 2D Saturation / Brightness Canvas */}
										<div
											ref={canvasRef}
											role="slider"
											tabIndex={0}
											aria-label={isMulti ? `${getSlotLabel(safeActiveIndex)} saturation and brightness` : 'Color saturation and brightness'}
											aria-valuetext={activeSwatchColor}
											onPointerDown={(e) => {
												e.currentTarget.setPointerCapture(e.pointerId);
												updateSvFromPointer(e.clientX, e.clientY);
											}}
											onPointerMove={(e) => {
												if (e.buttons !== 1) return;
												updateSvFromPointer(e.clientX, e.clientY);
											}}
											onKeyDown={(e) => {
												const step = e.shiftKey ? 10 : 2;
												let ds = 0;
												let dv = 0;
												if (e.key === 'ArrowRight') ds = step;
												else if (e.key === 'ArrowLeft') ds = -step;
												else if (e.key === 'ArrowUp') dv = step;
												else if (e.key === 'ArrowDown') dv = -step;
												else return;
												e.preventDefault();
												const prev = hsvListRef.current[safeActiveIndex] ?? { h: 247, s: 51, v: 96 };
												const next = { ...prev, s: Math.max(0, Math.min(100, prev.s + ds)), v: Math.max(0, Math.min(100, prev.v + dv)) };
												setSlotHsv(safeActiveIndex, next);
												emitSlotValue(safeActiveIndex, hsvToHex(next.h, next.s, next.v), true);
											}}
											className={`relative h-36 w-full cursor-crosshair select-none overflow-hidden border border-(--border)/15 outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${CANVAS_SHAPES[shape]}`}
											style={{
												backgroundColor: pureHueHex,
												backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
											}}>
											<span
												aria-hidden="true"
												className={`pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 border-2 border-white shadow-[0_0_0_0.09375rem_rgba(0,0,0,0.45)] ${THUMB_SHAPES[shape]}`}
												style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, backgroundColor: activeSwatchColor }}
											/>
										</div>

										{/* Hue Slider(s): 1 bar in single mode, n stacked labeled bars in multi={n} mode */}
										{isMulti ? (
											<div
												data-color-section="slots"
												className={`flex flex-col gap-2 ${slotCount > 4 ? 'max-h-48 overflow-y-auto pr-0.5' : ''}`.trim()}>
												{normalizedMultiValues.map((norm, idx) => {
													const slotHsv = hsvList[idx] ?? { h: 247, s: 51, v: 96 };
													const slotHueHex = hsvToHex(slotHsv.h, 100, 100);
													const slotLabel = getSlotLabel(idx);
													const isActiveSlot = safeActiveIndex === idx;
													return (
														<div
															key={idx}
															data-color-slot-slider={idx}
															className={`flex flex-col gap-1.5 border px-2 py-1.5 transition-colors ${SLOT_CARD_SHAPES[shape]} ${
																isActiveSlot ? 'border-(--accent)/45 bg-(--accent)/8' : 'border-(--border)/10 bg-(--foreground)/25 hover:border-(--border)/20'
															}`}>
															<button
																type="button"
																aria-pressed={isActiveSlot}
																onClick={() => setActiveIndex(idx)}
																className="flex w-full cursor-pointer items-center justify-between gap-2 text-left outline-none">
																<span className="inline-flex min-w-0 items-center gap-1.5">
																	<span
																		aria-hidden="true"
																		className={`h-3 w-3 shrink-0 border shadow-xs ${MINI_SWATCH_SHAPES[shape]} ${isActiveSlot ? 'border-(--text) ring-1 ring-(--accent)' : 'border-(--border)/25'}`}
																		style={{ backgroundColor: norm }}
																	/>
																	<span className={`truncate text-[0.6875rem] font-semibold ${isActiveSlot ? 'text-(--text)' : 'text-(--text-muted)'}`}>{slotLabel}</span>
																</span>
																<span className="shrink-0 font-mono text-[0.625rem] uppercase text-(--text-muted)">{norm}</span>
															</button>
															<div
																role="slider"
																tabIndex={0}
																aria-label={`${slotLabel} hue`}
																aria-valuemin={0}
																aria-valuemax={359}
																aria-valuenow={slotHsv.h}
																aria-valuetext={norm}
																onPointerDown={(e) => {
																	e.currentTarget.setPointerCapture(e.pointerId);
																	updateHueFromPointer(idx, e.clientX, e.currentTarget);
																}}
																onPointerMove={(e) => {
																	if (e.buttons !== 1) return;
																	updateHueFromPointer(idx, e.clientX, e.currentTarget);
																}}
																onKeyDown={(e) => {
																	const step = e.shiftKey ? 15 : 5;
																	if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
																	e.preventDefault();
																	if (activeIndex !== idx) setActiveIndex(idx);
																	const prev = hsvListRef.current[idx] ?? { h: 247, s: 51, v: 96 };
																	const next = { ...prev, h: (prev.h + (e.key === 'ArrowRight' ? step : -step) + 360) % 360 };
																	setSlotHsv(idx, next);
																	emitSlotValue(idx, hsvToHex(next.h, next.s, next.v), true);
																}}
																className={`relative h-3 w-full cursor-ew-resize select-none border border-(--border)/15 outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${TRACK_SHAPES[shape]}`}
																style={{
																	background: 'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
																}}>
																<span
																	aria-hidden="true"
																	className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 border-2 border-white shadow-[0_0_0_0.09375rem_rgba(0,0,0,0.45)] ${THUMB_SHAPES[shape]}`}
																	style={{ left: `${(slotHsv.h / 359) * 100}%`, backgroundColor: slotHueHex }}
																/>
															</div>
														</div>
													);
												})}
											</div>
										) : (
											<div
												role="slider"
												tabIndex={0}
												aria-label="Hue"
												aria-valuemin={0}
												aria-valuemax={359}
												aria-valuenow={hsv.h}
												onPointerDown={(e) => {
													e.currentTarget.setPointerCapture(e.pointerId);
													updateHueFromPointer(0, e.clientX, e.currentTarget);
												}}
												onPointerMove={(e) => {
													if (e.buttons !== 1) return;
													updateHueFromPointer(0, e.clientX, e.currentTarget);
												}}
												onKeyDown={(e) => {
													const step = e.shiftKey ? 15 : 5;
													if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
													e.preventDefault();
													const prev = hsvListRef.current[0] ?? { h: 247, s: 51, v: 96 };
													const next = { ...prev, h: (prev.h + (e.key === 'ArrowRight' ? step : -step) + 360) % 360 };
													setSlotHsv(0, next);
													emitSlotValue(0, hsvToHex(next.h, next.s, next.v), true);
												}}
												className={`relative h-3.5 w-full cursor-ew-resize select-none border border-(--border)/15 outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${TRACK_SHAPES[shape]}`}
												style={{
													background: 'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
												}}>
												<span
													aria-hidden="true"
													className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 border-2 border-white shadow-[0_0_0_0.09375rem_rgba(0,0,0,0.45)] ${THUMB_SHAPES[shape]}`}
													style={{ left: `${(hsv.h / 359) * 100}%`, backgroundColor: pureHueHex }}
												/>
											</div>
										)}
									</>
								)}

								{/* Current Hex Readout (editable in swatchOnly mode) */}
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-center gap-2">
										<span className={`h-6 w-6 shrink-0 border border-(--border)/20 shadow-xs ${MINI_SWATCH_SHAPES[shape]}`} style={{ backgroundColor: activeSwatchColor }} />
										{swatchOnly ? (
											<input
												ref={inputRef}
												type="text"
												value={draft}
												aria-label={ariaLabel ?? 'Hex color value'}
												onChange={(e) => {
													const next = e.target.value;
													setDraft(next);
													const norm = normalizeHex(next);
													if (norm) {
														setSlotHsv(safeActiveIndex, hexToHsv(norm));
														emitValue(norm);
													}
												}}
												onBlur={() => {
													const norm = normalizeHex(draft);
													if (norm) {
														emitValue(norm);
														recordRecent(norm);
													}
												}}
												className={`w-[5.25rem] border border-(--border)/15 bg-(--foreground)/50 px-2 py-0.5 font-mono text-xs font-bold uppercase text-(--text) outline-none focus:border-(--accent) ${READOUT_INPUT_SHAPES[shape]}`}
											/>
										) : (
											<span className="font-mono text-xs font-bold uppercase text-(--text)">{activeSwatchColor}</span>
										)}
									</div>
									{palette && (
										<span className="font-mono text-[0.625rem] text-(--text-muted)">
											H {hsv.h}° · S {hsv.s}% · V {hsv.v}%
										</span>
									)}
								</div>

								{/* Swatches */}
								{resolvedSwatches.length > 0 && (
									<div data-color-section="swatches" className="flex flex-col gap-1.5 border-t border-(--border)/10 pt-2.5">
										{displayRecent.length > 0 && (
											<span className="text-[0.625rem] font-bold uppercase tracking-wider text-(--text-muted)">Swatches</span>
										)}
										<div className="grid grid-cols-10 gap-1.5">
											{resolvedSwatches.map((swatchHex, idx) => {
												const norm = normalizeHex(swatchHex) ?? swatchHex;
												const isActive = norm.toLowerCase() === activeSwatchColor.toLowerCase();
												const label = DEFAULT_SWATCH_LABELS[norm.toLowerCase()];
												return (
													<Tooltip
														key={`${norm}-${idx}`}
														size="sm"
														shape={shape}
														position="top"
														content={
															<span className="inline-flex items-center gap-1.5">
																{label && <span>{label}</span>}
																<span className="font-mono uppercase opacity-80">{norm}</span>
															</span>
														}>
														<button
															type="button"
															aria-label={`Select color ${norm}`}
															onClick={() => {
																setSlotHsv(safeActiveIndex, hexToHsv(norm));
																emitValue(norm);
																recordRecent(norm);
															}}
															className={`aspect-square w-full cursor-pointer border transition-transform hover:scale-110 ${MINI_SWATCH_SHAPES[shape]} ${
																isActive ? 'scale-110 border-(--text) ring-2 ring-(--accent)' : 'border-(--border)/20'
															}`}
															style={{ backgroundColor: norm }}
														/>
													</Tooltip>
												);
											})}
										</div>
									</div>
								)}

								{/* Recent Colors */}
								{displayRecent.length > 0 && (
									<div data-color-section="recent" className="flex flex-col gap-1.5 border-t border-(--border)/10 pt-2.5">
										<span className="text-[0.625rem] font-bold uppercase tracking-wider text-(--text-muted)">Recent</span>
										<div className="grid grid-cols-10 gap-1.5">
											{displayRecent.map((recentHex) => {
												const isActive = recentHex.toLowerCase() === activeSwatchColor.toLowerCase();
												const label = DEFAULT_SWATCH_LABELS[recentHex.toLowerCase()];
												return (
													<Tooltip
														key={recentHex}
														size="sm"
														shape={shape}
														position="top"
														content={
															<span className="inline-flex items-center gap-1.5">
																{label && <span>{label}</span>}
																<span className="font-mono uppercase opacity-80">{recentHex}</span>
															</span>
														}>
														<button
															type="button"
															aria-label={`Select recent color ${recentHex}`}
															onClick={() => {
																setSlotHsv(safeActiveIndex, hexToHsv(recentHex));
																emitValue(recentHex);
																recordRecent(recentHex);
															}}
															className={`aspect-square w-full cursor-pointer border transition-transform hover:scale-110 ${MINI_SWATCH_SHAPES[shape]} ${
																isActive ? 'scale-110 border-(--text) ring-2 ring-(--accent)' : 'border-(--border)/20'
															}`}
															style={{ backgroundColor: recentHex }}
														/>
													</Tooltip>
												);
											})}
										</div>
									</div>
								)}
							</motion.div>
						)}
					</AnimatePresence>,
					document.body
				)}
		</div>
	);
}
