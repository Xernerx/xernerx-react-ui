/** @format */

'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, X } from 'lucide-react';
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSafeLocale, useSafeTheme, useSafeToast } from '@xernerx/react-providers';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type DateInputMode = 'date' | 'datetime' | 'time';

interface PlainDateTime {
	year: number;
	month: number; // 1..12
	day: number; // 1..31
	hour: number; // 0..23
	minute: number; // 0..59
}

interface PortalCoords {
	top?: number;
	bottom?: number;
	left?: number;
	right?: number;
	openUpwards: boolean;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const OUTER_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const INNER_HOURS = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const MINUTE_TICKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const DIAL_SIZE = 212;
const DIAL_CENTER = DIAL_SIZE / 2;
const R_OUTER = 82;
const R_INNER = 50;

function pad2(n: number): string {
	return String(n).padStart(2, '0');
}

function daysInMonth(year: number, month: number): number {
	return new Date(year, month, 0).getDate();
}

function isValidPlainDate(year: number, month: number, day: number): boolean {
	if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false;
	return day <= daysInMonth(year, month);
}

function getNow(): PlainDateTime {
	const now = new Date();
	return {
		year: now.getFullYear(),
		month: now.getMonth() + 1,
		day: now.getDate(),
		hour: now.getHours(),
		minute: now.getMinutes(),
	};
}

function parseIsoValue(raw: unknown, mode: DateInputMode): PlainDateTime | null {
	if (raw instanceof Date) {
		if (Number.isNaN(raw.getTime())) return null;
		return {
			year: raw.getFullYear(),
			month: raw.getMonth() + 1,
			day: raw.getDate(),
			hour: mode === 'date' ? 0 : raw.getHours(),
			minute: mode === 'date' ? 0 : raw.getMinutes(),
		};
	}
	if (typeof raw === 'number' && Number.isFinite(raw)) {
		const dt = new Date(raw);
		if (Number.isNaN(dt.getTime())) return null;
		return {
			year: dt.getFullYear(),
			month: dt.getMonth() + 1,
			day: dt.getDate(),
			hour: mode === 'date' ? 0 : dt.getHours(),
			minute: mode === 'date' ? 0 : dt.getMinutes(),
		};
	}
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed) return null;

	if (mode === 'time') {
		const tMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
		if (tMatch) {
			const hour = Number(tMatch[1]);
			const minute = Number(tMatch[2]);
			if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
			const today = getNow();
			return { year: today.year, month: today.month, day: today.day, hour, minute };
		}
		const parsedDate = new Date(trimmed);
		if (!Number.isNaN(parsedDate.getTime())) {
			const today = getNow();
			return { year: today.year, month: today.month, day: today.day, hour: parsedDate.getHours(), minute: parsedDate.getMinutes() };
		}
		return null;
	}

	const dtMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2})?)?$/.exec(trimmed);
	if (dtMatch) {
		const year = Number(dtMatch[1]);
		const month = Number(dtMatch[2]);
		const day = Number(dtMatch[3]);
		const hour = dtMatch[4] !== undefined ? Number(dtMatch[4]) : 0;
		const minute = dtMatch[5] !== undefined ? Number(dtMatch[5]) : 0;

		if (!isValidPlainDate(year, month, day)) return null;
		if (mode === 'datetime' && (hour < 0 || hour > 23 || minute < 0 || minute > 59)) return null;

		return { year, month, day, hour: mode === 'datetime' ? hour : 0, minute: mode === 'datetime' ? minute : 0 };
	}

	// Support full JS Date strings such as `new Date().toString()` and `new Date().toISOString()`
	const parsedDate = new Date(trimmed);
	if (!Number.isNaN(parsedDate.getTime())) {
		return {
			year: parsedDate.getFullYear(),
			month: parsedDate.getMonth() + 1,
			day: parsedDate.getDate(),
			hour: mode === 'datetime' ? parsedDate.getHours() : 0,
			minute: mode === 'datetime' ? parsedDate.getMinutes() : 0,
		};
	}

	return null;
}

function parseFlexibleInput(raw: string, mode: DateInputMode, fallbackTime?: { hour: number; minute: number }): PlainDateTime | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;

	if (mode === 'time') {
		const tMatch = /^(\d{1,2})[:.](\d{2})$/.exec(trimmed);
		if (!tMatch) return null;
		const hour = Number(tMatch[1]);
		const minute = Number(tMatch[2]);
		if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
		const today = getNow();
		return { year: today.year, month: today.month, day: today.day, hour, minute };
	}

	const includeTime = mode === 'datetime';

	const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?$/.exec(trimmed);
	if (isoMatch) {
		const year = Number(isoMatch[1]);
		const month = Number(isoMatch[2]);
		const day = Number(isoMatch[3]);
		const hour = isoMatch[4] !== undefined ? Number(isoMatch[4]) : (fallbackTime?.hour ?? 0);
		const minute = isoMatch[5] !== undefined ? Number(isoMatch[5]) : (fallbackTime?.minute ?? 0);
		if (!isValidPlainDate(year, month, day) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
		return { year, month, day, hour: includeTime ? hour : 0, minute: includeTime ? minute : 0 };
	}

	const dmyMatch = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})(?:[T, ]+(\d{1,2}):(\d{2}))?$/.exec(trimmed);
	if (dmyMatch) {
		const day = Number(dmyMatch[1]);
		const month = Number(dmyMatch[2]);
		const year = Number(dmyMatch[3]);
		const hour = dmyMatch[4] !== undefined ? Number(dmyMatch[4]) : (fallbackTime?.hour ?? 0);
		const minute = dmyMatch[5] !== undefined ? Number(dmyMatch[5]) : (fallbackTime?.minute ?? 0);
		if (!isValidPlainDate(year, month, day) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
		return { year, month, day, hour: includeTime ? hour : 0, minute: includeTime ? minute : 0 };
	}

	return null;
}

function toIsoValue(d: PlainDateTime, mode: DateInputMode): string {
	if (mode === 'time') return `${pad2(d.hour)}:${pad2(d.minute)}`;
	const datePart = `${String(d.year).padStart(4, '0')}-${pad2(d.month)}-${pad2(d.day)}`;
	return mode === 'datetime' ? `${datePart}T${pad2(d.hour)}:${pad2(d.minute)}` : datePart;
}

function formatEditableText(d: PlainDateTime | null, mode: DateInputMode): string {
	if (!d) return '';
	if (mode === 'time') return `${pad2(d.hour)}:${pad2(d.minute)}`;
	const datePart = `${pad2(d.day)}/${pad2(d.month)}/${String(d.year).padStart(4, '0')}`;
	return mode === 'datetime' ? `${datePart} ${pad2(d.hour)}:${pad2(d.minute)}` : datePart;
}

function compareDateOnly(a: { year: number; month: number; day: number }, b: { year: number; month: number; day: number }): number {
	if (a.year !== b.year) return a.year - b.year;
	if (a.month !== b.month) return a.month - b.month;
	return a.day - b.day;
}

function compareDateTime(a: PlainDateTime, b: PlainDateTime, mode: DateInputMode): number {
	if (mode === 'time') {
		return a.hour * 60 + a.minute - (b.hour * 60 + b.minute);
	}
	const dCmp = compareDateOnly(a, b);
	if (dCmp !== 0 || mode === 'date') return dCmp;
	return a.hour * 60 + a.minute - (b.hour * 60 + b.minute);
}

function dialPoint(index: number, total: number, radius: number): { x: number; y: number } {
	const angle = ((index / total) * 360 - 90) * (Math.PI / 180);
	return {
		x: DIAL_CENTER + radius * Math.cos(angle),
		y: DIAL_CENTER + radius * Math.sin(angle),
	};
}

interface AnalogClockProps {
	hour: number;
	minute: number;
	onChangeTime: (hour: number, minute: number) => void;
}

function AnalogClockPicker({ hour, minute, onChangeTime }: AnalogClockProps) {
	const [clockView, setClockView] = useState<'hours' | 'minutes'>('hours');
	const dialRef = useRef<HTMLDivElement>(null);
	const draggingRef = useRef(false);

	const applyPointer = useCallback(
		(clientX: number, clientY: number, isRelease: boolean) => {
			const el = dialRef.current;
			if (!el) return;
			const rect = el.getBoundingClientRect();
			const cx = rect.left + rect.width / 2;
			const cy = rect.top + rect.height / 2;
			const scale = rect.width / DIAL_SIZE || 1;
			const dx = (clientX - cx) / scale;
			const dy = (clientY - cy) / scale;
			const dist = Math.hypot(dx, dy);
			const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;

			if (clockView === 'hours') {
				const slot = Math.round(deg / 30) % 12;
				const isInner = dist < (R_INNER + R_OUTER) / 2;
				const nextHour = isInner ? (slot === 0 ? 0 : slot + 12) : slot === 0 ? 12 : slot;
				onChangeTime(nextHour, minute);
				if (isRelease) setClockView('minutes');
			} else {
				const nextMinute = Math.round(deg / 6) % 60;
				onChangeTime(hour, nextMinute);
			}
		},
		[clockView, hour, minute, onChangeTime]
	);

	const isInnerHand = clockView === 'hours' && (hour === 0 || hour > 12);
	const handRadius = isInnerHand ? R_INNER : R_OUTER;
	const handAngleDeg = clockView === 'hours' ? (hour % 12) * 30 : minute * 6;
	const handRad = ((handAngleDeg - 90) * Math.PI) / 180;
	const tipX = DIAL_CENTER + handRadius * Math.cos(handRad);
	const tipY = DIAL_CENTER + handRadius * Math.sin(handRad);
	const isBetweenMinuteTicks = clockView === 'minutes' && minute % 5 !== 0;

	return (
		<div className="flex flex-col items-center justify-between gap-3 select-none">
			{/* Digital Hour : Minute Mode Switcher */}
			<div className="flex w-full items-center justify-between gap-2">
				<span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-(--text-muted)">
					<Clock className="h-3.5 w-3.5 text-(--accent)" />
					<span>Time</span>
				</span>
				<div className="flex items-center gap-1 font-mono">
					<button
						type="button"
						onClick={() => setClockView('hours')}
						aria-label="Select hours"
						className={`h-8 min-w-[2.625rem] cursor-pointer rounded-xl px-2 text-base font-bold transition-all ${
							clockView === 'hours'
								? 'bg-(--accent)/18 text-(--accent) ring-1 ring-(--accent)/45'
								: 'bg-(--foreground)/45 text-(--text-muted) hover:bg-(--foreground)/75 hover:text-(--text)'
						}`}>
						{pad2(hour)}
					</button>
					<span className="text-base font-bold text-(--text-muted)">:</span>
					<button
						type="button"
						onClick={() => setClockView('minutes')}
						aria-label="Select minutes"
						className={`h-8 min-w-[2.625rem] cursor-pointer rounded-xl px-2 text-base font-bold transition-all ${
							clockView === 'minutes'
								? 'bg-(--accent)/18 text-(--accent) ring-1 ring-(--accent)/45'
								: 'bg-(--foreground)/45 text-(--text-muted) hover:bg-(--foreground)/75 hover:text-(--text)'
						}`}>
						{pad2(minute)}
					</button>
				</div>
			</div>

			{/* 24h Interactive Circular Clock Dial */}
			<div
				ref={dialRef}
				role="application"
				aria-label={clockView === 'hours' ? 'Analog hour dial' : 'Analog minute dial'}
				onPointerDown={(e) => {
					e.currentTarget.setPointerCapture(e.pointerId);
					draggingRef.current = true;
					applyPointer(e.clientX, e.clientY, false);
				}}
				onPointerMove={(e) => {
					if (!draggingRef.current) return;
					applyPointer(e.clientX, e.clientY, false);
				}}
				onPointerUp={(e) => {
					if (!draggingRef.current) return;
					draggingRef.current = false;
					applyPointer(e.clientX, e.clientY, true);
				}}
				onPointerCancel={() => {
					draggingRef.current = false;
				}}
				className="relative cursor-pointer touch-none rounded-full border border-(--border)/12 bg-(--foreground)/45 shadow-inner"
				style={{ width: DIAL_SIZE, height: DIAL_SIZE }}>
				{/* SVG Clock Hand & Center Pivot */}
				<svg width={DIAL_SIZE} height={DIAL_SIZE} viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`} className="pointer-events-none absolute inset-0">
					<line x1={DIAL_CENTER} y1={DIAL_CENTER} x2={tipX} y2={tipY} stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" />
					<circle cx={tipX} cy={tipY} r={isInnerHand ? 13 : 15} fill="var(--accent)" />
					{isBetweenMinuteTicks && <circle cx={tipX} cy={tipY} r={3} fill="var(--accent-contrast)" />}
					<circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={4} fill="var(--accent)" />
				</svg>

				{clockView === 'hours' ? (
					<>
						{/* Outer ring: 12, 1..11 */}
						{OUTER_HOURS.map((h, idx) => {
							const { x, y } = dialPoint(idx, 12, R_OUTER);
							const active = hour === h;
							return (
								<span
									key={h}
									style={{ left: x, top: y }}
									className={`pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
										active ? 'font-bold text-(--accent-contrast)' : 'text-(--text)'
									}`}>
									{h}
								</span>
							);
						})}

						{/* Inner ring: 00, 13..23 */}
						{INNER_HOURS.map((h, idx) => {
							const { x, y } = dialPoint(idx, 12, R_INNER);
							const active = hour === h;
							return (
								<span
									key={h}
									style={{ left: x, top: y }}
									className={`pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[0.6875rem] font-medium transition-colors ${
										active ? 'font-bold text-(--accent-contrast)' : 'text-(--text-muted)'
									}`}>
									{pad2(h)}
								</span>
							);
						})}
					</>
				) : (
					MINUTE_TICKS.map((m, idx) => {
						const { x, y } = dialPoint(idx, 12, R_OUTER);
						const active = minute === m;
						return (
							<span
								key={m}
								style={{ left: x, top: y }}
								className={`pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
									active ? 'font-bold text-(--accent-contrast)' : 'text-(--text)'
								}`}>
								{pad2(m)}
							</span>
						);
					})
				)}
			</div>

			<div className="text-[0.625rem] font-medium text-(--text-muted)">
				{clockView === 'hours' ? 'Outer: 01–12 · Inner: 00 & 13–23' : 'Click or drag for exact minutes'}
			</div>
		</div>
	);
}

export interface DateInputProps {
	value?: string | number | Date | readonly string[];
	defaultValue?: string | number | Date | readonly string[];
	onChange?: React.ChangeEventHandler<HTMLInputElement>;
	mode?: DateInputMode;
	includeTime?: boolean;
	min?: string | number | Date;
	max?: string | number | Date;
	name?: string;
	id?: string;
	size?: 'sm' | 'md' | 'lg';
	shape?: 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
	ghost?: boolean;
	inline?: boolean;
	clearable?: boolean;
	copy?: boolean;
	toastTitle?: string;
	toastDescription?: string;
	loading?: boolean;
	error?: boolean | string;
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

const DATE_CONTAINER_SIZES: Record<'sm' | 'md' | 'lg', string> = {
	sm: 'h-8 pl-3 pr-1 text-xs gap-1',
	md: 'h-10 pl-3.5 pr-1.5 text-sm gap-1.5',
	lg: 'h-12 pl-4 pr-1.5 text-base gap-2',
};

const DATE_SHAPES: Record<'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer', Record<'sm' | 'md' | 'lg', string>> = {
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

const ICON_BTN_SIZES: Record<'sm' | 'md' | 'lg', string> = {
	sm: 'h-6 w-6',
	md: 'h-7 w-7',
	lg: 'h-9 w-9',
};

const ICON_BTN_SHAPES: Record<'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer', Record<'sm' | 'md' | 'lg', string>> = {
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

export function DateInput({
	value: controlledValue,
	defaultValue,
	onChange,
	mode: explicitMode,
	includeTime = false,
	min,
	max,
	name,
	id,
	size: explicitSize,
	shape: explicitShape = 'squircle',
	ghost = false,
	inline = false,
	clearable = false,
	copy = false,
	toastTitle,
	toastDescription,
	loading = false,
	error,
	placeholder,
	disabled = false,
	readOnly = false,
	required = false,
	surfaceClassName = '',
	surfaceStyle,
	dataAnimate,
	dataGlow,
	className = '',
	'aria-label': ariaLabel,
}: DateInputProps) {
	const mode: DateInputMode = explicitMode === 'date' || explicitMode === 'datetime' || explicitMode === 'time' ? explicitMode : includeTime ? 'datetime' : 'date';
	const showCalendar = mode !== 'time';
	const showClock = mode === 'datetime' || mode === 'time';

	const { t } = useSafeLocale();
	const { toast } = useSafeToast();
	const { controlSize } = useSafeTheme();
	const size: 'sm' | 'md' | 'lg' = explicitSize && explicitSize in DATE_CONTAINER_SIZES ? explicitSize : controlSize;
	const shape: 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer' = explicitShape && explicitShape in DATE_SHAPES ? explicitShape : 'squircle';
	const isControlled = controlledValue !== undefined;
	const resolvedPlaceholder = placeholder ?? (mode === 'time' ? 'hh:mm' : mode === 'datetime' ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy');

	const [internalValue, setInternalValue] = useState<string>(() => {
		if (defaultValue === undefined) return '';
		const parsed = parseIsoValue(defaultValue, mode);
		return parsed ? toIsoValue(parsed, mode) : typeof defaultValue === 'string' ? defaultValue : '';
	});
	const selectedDate = useMemo(() => parseIsoValue(isControlled ? controlledValue : internalValue, mode), [isControlled, controlledValue, internalValue, mode]);
	const rawValue = useMemo(() => (selectedDate ? toIsoValue(selectedDate, mode) : typeof (isControlled ? controlledValue : internalValue) === 'string' ? String(isControlled ? controlledValue : internalValue) : ''), [selectedDate, mode, isControlled, controlledValue, internalValue]);
	const minDate = useMemo(() => parseIsoValue(min, mode), [min, mode]);
	const maxDate = useMemo(() => parseIsoValue(max, mode), [max, mode]);
	const now = useMemo(() => getNow(), []);

	const errorId = useId();
	const [draftText, setDraftText] = useState<string>(() => formatEditableText(selectedDate, mode));
	const [isEditingText, setIsEditingText] = useState(false);
	const [interacted, setInteracted] = useState(false);
	const [copied, setCopied] = useState(false);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const [mounted, setMounted] = useState(false);
	const [isOpen, setIsOpen] = useState(false);
	const [pickerView, setPickerView] = useState<'days' | 'months'>('days');
	const [viewYear, setViewYear] = useState<number>(() => selectedDate?.year ?? now.year);
	const [viewMonth, setViewMonth] = useState<number>(() => selectedDate?.month ?? now.month);
	const [coords, setCoords] = useState<PortalCoords | null>(null);

	const containerRef = useRef<HTMLDivElement>(null);
	const textInputRef = useRef<HTMLInputElement>(null);
	const popoverRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setMounted(true);
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		};
	}, []);

	useEffect(() => {
		if (!isEditingText) {
			setDraftText(formatEditableText(selectedDate, mode));
		}
		if (selectedDate) {
			setViewYear(selectedDate.year);
			setViewMonth(selectedDate.month);
		}
	}, [selectedDate, mode, isEditingText]);

	const emitValue = useCallback(
		(nextIso: string) => {
			if (!isControlled) setInternalValue(nextIso);
			if (onChange) {
				const syntheticTarget = { value: nextIso, name: name ?? '', id: id ?? '' } as HTMLInputElement;
				onChange({
					target: syntheticTarget,
					currentTarget: syntheticTarget,
				} as React.ChangeEvent<HTMLInputElement>);
			}
		},
		[id, isControlled, name, onChange]
	);

	const isDateDisabled = useCallback(
		(d: { year: number; month: number; day: number }) => {
			if (mode === 'time') return false;
			if (minDate && compareDateOnly(d, minDate) < 0) return true;
			if (maxDate && compareDateOnly(d, maxDate) > 0) return true;
			return false;
		},
		[minDate, maxDate, mode]
	);

	const isValueOutOfBounds = useCallback(
		(dt: PlainDateTime) => {
			if (minDate && compareDateTime(dt, minDate, mode) < 0) return true;
			if (maxDate && compareDateTime(dt, maxDate, mode) > 0) return true;
			return false;
		},
		[minDate, maxDate, mode]
	);

	const clampToBounds = useCallback(
		(dt: PlainDateTime): PlainDateTime => {
			if (minDate && compareDateTime(dt, minDate, mode) < 0) {
				return mode === 'time' ? { ...dt, hour: minDate.hour, minute: minDate.minute } : { ...minDate };
			}
			if (maxDate && compareDateTime(dt, maxDate, mode) > 0) {
				return mode === 'time' ? { ...dt, hour: maxDate.hour, minute: maxDate.minute } : { ...maxDate };
			}
			return dt;
		},
		[minDate, maxDate, mode]
	);

	const updatePosition = useCallback(() => {
		const box = containerRef.current;
		if (!box || typeof window === 'undefined') return;
		const rect = box.getBoundingClientRect();
		const scale = box.offsetWidth > 0 ? rect.width / box.offsetWidth : 1;
		const vw = window.innerWidth / scale;
		const vh = window.innerHeight / scale;
		const rTop = rect.top / scale;
		const rBottom = rect.bottom / scale;
		const rLeft = rect.left / scale;
		const rRight = rect.right / scale;

		const popoverWidth = mode === 'datetime' ? Math.min(560, vw - 16) : mode === 'time' ? 276 : 300;
		const popoverHeight = mode === 'datetime' && vw < 640 ? 640 : 372;
		const spaceBelow = vh - rBottom;
		const spaceAbove = rTop;
		const openUpwards = spaceBelow < popoverHeight && spaceAbove > spaceBelow;
		const alignRight = vw - rLeft < popoverWidth + 12 && rRight > popoverWidth + 12;

		setCoords({
			top: openUpwards ? undefined : rBottom + 6,
			bottom: openUpwards ? vh - rTop + 6 : undefined,
			left: alignRight ? undefined : Math.max(8, Math.min(rLeft, vw - popoverWidth - 8)),
			right: alignRight ? Math.max(8, vw - rRight) : undefined,
			openUpwards,
		});
	}, [mode]);

	useIsomorphicLayoutEffect(() => {
		if (!isOpen) return;
		updatePosition();
		const onScrollOrResize = () => updatePosition();
		window.addEventListener('resize', onScrollOrResize);
		window.addEventListener('scroll', onScrollOrResize, true);
		return () => {
			window.removeEventListener('resize', onScrollOrResize);
			window.removeEventListener('scroll', onScrollOrResize, true);
		};
	}, [isOpen, updatePosition]);

	useEffect(() => {
		if (!isOpen) return;
		const handleClickOutside = (e: MouseEvent) => {
			const target = e.target as Node;
			if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
				setIsOpen(false);
				setPickerView('days');
			}
		};
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.stopPropagation();
				setIsOpen(false);
				setPickerView('days');
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		window.addEventListener('keydown', handleKeyDown, true);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			window.removeEventListener('keydown', handleKeyDown, true);
		};
	}, [isOpen]);

	const calendarCells = useMemo(() => {
		const firstOfMonth = new Date(viewYear, viewMonth - 1, 1);
		const startOffset = (firstOfMonth.getDay() + 6) % 7;
		const totalDays = daysInMonth(viewYear, viewMonth);

		const prevMonth = viewMonth === 1 ? 12 : viewMonth - 1;
		const prevYear = viewMonth === 1 ? viewYear - 1 : viewYear;
		const prevMonthDays = daysInMonth(prevYear, prevMonth);

		const nextMonth = viewMonth === 12 ? 1 : viewMonth + 1;
		const nextYear = viewMonth === 12 ? viewYear + 1 : viewYear;

		const cells: { date: { year: number; month: number; day: number }; inCurrentMonth: boolean }[] = [];
		for (let i = startOffset - 1; i >= 0; i--) {
			cells.push({ date: { year: prevYear, month: prevMonth, day: prevMonthDays - i }, inCurrentMonth: false });
		}
		for (let day = 1; day <= totalDays; day++) {
			cells.push({ date: { year: viewYear, month: viewMonth, day }, inCurrentMonth: true });
		}
		let trailingDay = 1;
		while (cells.length < 42) {
			cells.push({ date: { year: nextYear, month: nextMonth, day: trailingDay++ }, inCurrentMonth: false });
		}
		return cells;
	}, [viewYear, viewMonth]);

	const shiftMonth = (delta: number) => {
		const total = viewYear * 12 + (viewMonth - 1) + delta;
		setViewYear(Math.floor(total / 12));
		setViewMonth((total % 12) + 1);
	};

	const commitDraftText = (text: string) => {
		const trimmed = text.trim();
		if (!trimmed) {
			if (!required) {
				emitValue('');
				setDraftText('');
			} else {
				setDraftText(formatEditableText(selectedDate, mode));
			}
			return;
		}
		const parsed = parseFlexibleInput(trimmed, mode, selectedDate ?? now);
		if (parsed && !isValueOutOfBounds(parsed)) {
			emitValue(toIsoValue(parsed, mode));
			setDraftText(formatEditableText(parsed, mode));
			setViewYear(parsed.year);
			setViewMonth(parsed.month);
		} else {
			setDraftText(formatEditableText(selectedDate, mode));
		}
	};

	const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setInteracted(true);
		const next = e.target.value;
		setDraftText(next);
		if (!next.trim()) {
			emitValue('');
			return;
		}
		const parsed = parseFlexibleInput(next, mode, selectedDate ?? now);
		if (parsed && !isValueOutOfBounds(parsed)) {
			emitValue(toIsoValue(parsed, mode));
			setViewYear(parsed.year);
			setViewMonth(parsed.month);
		}
	};

	const handleSelectDay = (d: { year: number; month: number; day: number }) => {
		if (isDateDisabled(d)) return;
		const next: PlainDateTime = clampToBounds({
			...d,
			hour: showClock ? (selectedDate?.hour ?? now.hour) : 0,
			minute: showClock ? (selectedDate?.minute ?? now.minute) : 0,
		});
		emitValue(toIsoValue(next, mode));
		setDraftText(formatEditableText(next, mode));
		if (mode === 'date') {
			setIsOpen(false);
			setPickerView('days');
		}
	};

	const handleClockTimeChange = useCallback(
		(nextHour: number, nextMinute: number) => {
			const base = selectedDate ?? getNow();
			const next: PlainDateTime = clampToBounds({
				...base,
				hour: nextHour,
				minute: nextMinute,
			});
			emitValue(toIsoValue(next, mode));
			setDraftText(formatEditableText(next, mode));
		},
		[clampToBounds, emitValue, mode, selectedDate]
	);

	const handleSelectNow = () => {
		const fresh = getNow();
		if (isValueOutOfBounds(fresh)) return;
		const next: PlainDateTime = showClock ? fresh : { ...fresh, hour: 0, minute: 0 };
		setViewYear(next.year);
		setViewMonth(next.month);
		emitValue(toIsoValue(next, mode));
		setDraftText(formatEditableText(next, mode));
		if (mode === 'date') {
			setIsOpen(false);
			setPickerView('days');
		}
	};

	const handleClear = (e: React.MouseEvent) => {
		e.stopPropagation();
		setInteracted(true);
		emitValue('');
		setDraftText('');
		setIsOpen(false);
		setPickerView('days');
	};

	const handleCopyDate = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (!rawValue) return;
		void navigator.clipboard?.writeText(rawValue);
		setCopied(true);
		if (toastTitle) {
			toast({ type: 'success', title: toastTitle, description: toastDescription });
		}
		if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
	};

	const isDisabled = Boolean(disabled || loading);
	const canInteract = !isDisabled && !readOnly;
	const isRequiredMissing = Boolean(required && !selectedDate);
	const isCurrentOutOfBounds = Boolean(selectedDate && isValueOutOfBounds(selectedDate));
	const showInvalid = Boolean(error) || (interacted && (isRequiredMissing || isCurrentOutOfBounds)) || isCurrentOutOfBounds;
	const errorText = typeof error === 'string' && error.trim() ? error : null;

	useEffect(() => {
		const el = textInputRef.current;
		if (!el || typeof el.setCustomValidity !== 'function') return;
		const customMsg =
			typeof error === 'string' && error.trim()
				? error
				: error
					? 'Invalid date'
					: isCurrentOutOfBounds
						? 'Date is out of allowed range'
						: '';
		el.setCustomValidity(customMsg);
	}, [error, isCurrentOutOfBounds]);
	const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-4.5 w-4.5' : 'h-4 w-4';
	const TriggerIcon = mode === 'time' ? Clock : Calendar;

	const surfaceClasses = inline
		? `inline-flex items-center gap-1.5 border-none bg-transparent p-0 ${size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm'}`
		: ghost
			? `flex w-full items-center border bg-transparent transition-all hover:bg-(--border)/10 focus-within:bg-(--foreground)/25 focus-within:ring-2 ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-within:ring-(--accent-red)'
						: isOpen
							? 'border-transparent bg-(--foreground)/25 ring-2 ring-(--accent)/35 focus-within:ring-(--accent)'
							: 'border-transparent focus-within:ring-(--accent)'
				} ${DATE_CONTAINER_SIZES[size]} ${DATE_SHAPES[shape][size]}`
			: `flex w-full items-center border bg-(--foreground)/30 shadow-xs backdrop-blur-md transition-all focus-within:ring-2 ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-within:border-(--accent-red) focus-within:ring-(--accent-red)'
						: isOpen
							? 'border-(--accent)/55 ring-2 ring-(--accent)/35 focus-within:border-transparent focus-within:ring-(--accent)'
							: 'border-(--border)/12 focus-within:border-transparent focus-within:ring-(--accent)'
				} ${DATE_CONTAINER_SIZES[size]} ${DATE_SHAPES[shape][size]}`;

	const dateField = (
		<div
			ref={containerRef}
			data-animate={dataAnimate}
			data-glow={dataGlow}
			style={surfaceStyle}
			className={`group relative ${surfaceClasses} ${surfaceClassName} ${isDisabled && !copy ? 'pointer-events-none opacity-50' : isDisabled ? 'opacity-75' : ''} ${className}`.trim()}>
			{name && <input type="hidden" name={name} value={rawValue} required={required} />}
			<input
				ref={textInputRef}
				id={id}
				type="text"
				inputMode="numeric"
				value={draftText}
				disabled={isDisabled}
				readOnly={readOnly}
				required={required}
				aria-invalid={showInvalid ? 'true' : 'false'}
				aria-describedby={errorText ? errorId : undefined}
				placeholder={resolvedPlaceholder}
				aria-label={ariaLabel || (mode === 'time' ? 'Time' : mode === 'datetime' ? 'Date and time' : 'Date')}
				onFocus={() => setIsEditingText(true)}
				onBlur={() => {
					setIsEditingText(false);
					setInteracted(true);
					commitDraftText(draftText);
				}}
				onInvalid={(e) => {
					e.preventDefault();
					setInteracted(true);
				}}
				onChange={handleTextChange}
				onKeyDown={(e) => {
					if (e.key === 'Enter') {
						commitDraftText(draftText);
					} else if (e.key === 'ArrowDown' && !isOpen && canInteract) {
						e.preventDefault();
						setIsOpen(true);
					}
				}}
				className="h-full min-w-0 flex-1 truncate border-none bg-transparent font-medium text-[inherit] text-(--text) placeholder:font-normal placeholder:text-(--text-muted) outline-none disabled:cursor-not-allowed disabled:opacity-70"
			/>

			<div className="flex shrink-0 items-center gap-0.5">
				{copy && rawValue && (
					<button
						type="button"
						disabled={loading}
						aria-label={copied ? t('common.copied') : t('common.copy')}
						title={copied ? t('common.copied') : t('common.copy')}
						onClick={handleCopyDate}
						className={`pointer-events-auto flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-40 ${ICON_BTN_SIZES[size]} ${ICON_BTN_SHAPES[shape][size]}`}>
						{copied ? <Check className="h-3.5 w-3.5 text-(--accent-green)" /> : <Copy className="h-3.5 w-3.5" />}
					</button>
				)}

				{clearable && selectedDate && canInteract && !required && !inline && (
					<button
						type="button"
						tabIndex={-1}
						aria-label="Clear"
						onClick={handleClear}
						className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) ${ICON_BTN_SIZES[size]} ${ICON_BTN_SHAPES[shape][size]}`}>
						<X className="h-3.5 w-3.5" />
					</button>
				)}

				<button
					type="button"
					disabled={!canInteract}
					aria-label={mode === 'time' ? 'Open analog clock picker' : mode === 'datetime' ? 'Open date and analog clock picker' : 'Open calendar picker'}
					aria-haspopup="dialog"
					aria-expanded={isOpen}
					onClick={() => {
						if (!canInteract) return;
						setIsOpen((prev) => !prev);
						setPickerView('days');
					}}
					className={`flex aspect-square shrink-0 cursor-pointer items-center justify-center transition-colors hover:bg-(--accent)/12 hover:text-(--accent) disabled:pointer-events-none disabled:opacity-40 ${ICON_BTN_SIZES[size]} ${ICON_BTN_SHAPES[shape][size]} ${
						isOpen || selectedDate ? 'text-(--accent)' : 'text-(--text-muted)'
					}`}>
					{loading ? (
						<span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-(--accent) border-t-transparent" />
					) : (
						<TriggerIcon className={iconCls} />
					)}
				</button>
			</div>

			{mounted &&
				createPortal(
					<AnimatePresence>
						{isOpen && coords && (
							<motion.div
								ref={popoverRef}
								role="dialog"
								aria-label={mode === 'time' ? 'Analog clock picker' : mode === 'datetime' ? 'Date and time picker' : 'Calendar date picker'}
								initial={{ opacity: 0, y: coords.openUpwards ? 6 : -6, scale: 0.97 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: coords.openUpwards ? 6 : -6, scale: 0.97 }}
								transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
								className={`xrx-overlay-surface fixed z-[140] max-w-[calc(100vw-1rem)] overflow-hidden rounded-3xl border border-(--border)/15 bg-(--background)/95 p-3.5 text-(--text) shadow-[0_1.125rem_3rem_-0.75rem_rgba(0,0,0,0.4)] backdrop-blur-xl ${
									mode === 'datetime' ? 'w-[34.75rem]' : mode === 'time' ? 'w-[17.25rem]' : 'w-[18.75rem]'
								}`}
								style={{
									top: coords.top,
									bottom: coords.bottom,
									left: coords.left,
									right: coords.right,
								}}>
								{/* Main Content: Left Calendar + Right Analog Clock */}
								<div className={mode === 'datetime' ? 'flex flex-col gap-4 sm:flex-row sm:items-stretch' : 'flex flex-col'}>
									{showCalendar && (
										<div className={mode === 'datetime' ? 'min-w-0 flex-1' : 'w-full'}>
											{/* Calendar Header */}
											<div className="mb-3 flex items-center justify-between gap-1">
												<button
													type="button"
													onClick={() => setPickerView((v) => (v === 'days' ? 'months' : 'days'))}
													className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-bold text-(--text) transition-colors hover:bg-(--accent)/12 hover:text-(--accent)"
													style={{ fontFamily: 'var(--font-fredoka)' }}>
													<span>{pickerView === 'days' ? `${MONTHS_LONG[viewMonth - 1]} ${viewYear}` : String(viewYear)}</span>
													<ChevronDown className={`h-3.5 w-3.5 transition-transform ${pickerView === 'months' ? 'rotate-180 text-(--accent)' : 'text-(--text-muted)'}`} />
												</button>

												<div className="flex items-center gap-1">
													<button
														type="button"
														aria-label={pickerView === 'days' ? 'Previous month' : 'Previous year'}
														onClick={() => (pickerView === 'days' ? shiftMonth(-1) : setViewYear((y) => y - 1))}
														className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border border-(--border)/10 bg-(--foreground)/40 text-(--text-muted) transition-colors hover:border-(--accent)/35 hover:bg-(--accent)/15 hover:text-(--accent)">
														<ChevronLeft className="h-4 w-4" />
													</button>
													<button
														type="button"
														aria-label={pickerView === 'days' ? 'Next month' : 'Next year'}
														onClick={() => (pickerView === 'days' ? shiftMonth(1) : setViewYear((y) => y + 1))}
														className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border border-(--border)/10 bg-(--foreground)/40 text-(--text-muted) transition-colors hover:border-(--accent)/35 hover:bg-(--accent)/15 hover:text-(--accent)">
														<ChevronRight className="h-4 w-4" />
													</button>
												</div>
											</div>

											{pickerView === 'months' ? (
												<div className="grid grid-cols-3 gap-1.5 py-1">
													{MONTHS_SHORT.map((label, idx) => {
														const m = idx + 1;
														const isActiveMonth = selectedDate?.year === viewYear && selectedDate?.month === m;
														const isCurrentMonth = now.year === viewYear && now.month === m;
														return (
															<button
																key={label}
																type="button"
																onClick={() => {
																	setViewMonth(m);
																	setPickerView('days');
																}}
																className={`h-9 cursor-pointer rounded-xl text-xs font-semibold transition-all ${
																	isActiveMonth
																		? 'bg-(--accent) text-(--accent-contrast) shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent)_40%,transparent)]'
																		: isCurrentMonth
																			? 'border border-(--accent)/50 bg-(--accent)/10 text-(--accent) hover:bg-(--accent)/20'
																			: 'text-(--text-muted) hover:bg-(--foreground)/60 hover:text-(--text)'
																}`}>
																{label}
															</button>
														);
													})}
												</div>
											) : (
												<>
													<div className="mb-1.5 grid grid-cols-7 text-center">
														{WEEKDAYS.map((wd) => (
															<span key={wd} className="py-1 text-[0.625rem] font-bold uppercase tracking-wider text-(--text-muted)">
																{wd}
															</span>
														))}
													</div>

													<div className="grid grid-cols-7 gap-1">
														{calendarCells.map(({ date, inCurrentMonth }) => {
															const key = `${date.year}-${date.month}-${date.day}`;
															const isSelected = Boolean(selectedDate && compareDateOnly(selectedDate, date) === 0);
															const isToday = compareDateOnly(now, date) === 0;
															const cellDisabled = isDateDisabled(date);

															return (
																<button
																	key={key}
																	type="button"
																	disabled={cellDisabled}
																	onClick={() => handleSelectDay(date)}
																	aria-pressed={isSelected}
																	className={`flex h-8 w-full cursor-pointer items-center justify-center rounded-xl text-xs transition-all ${
																		isSelected
																			? 'bg-(--accent) font-bold text-(--accent-contrast) shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent)_45%,transparent)]'
																			: isToday
																				? 'border border-(--accent)/55 bg-(--accent)/12 font-bold text-(--accent) hover:bg-(--accent)/20'
																				: inCurrentMonth
																					? 'font-medium text-(--text) hover:bg-(--accent)/15 hover:text-(--accent)'
																					: 'text-(--text-muted)/45 hover:bg-(--foreground)/50 hover:text-(--text-muted)'
																	} disabled:pointer-events-none disabled:opacity-25`}>
																	{date.day}
																</button>
															);
														})}
													</div>
												</>
											)}
										</div>
									)}

									{showClock && (
										<div className={mode === 'datetime' ? 'border-t border-(--border)/10 pt-3 sm:w-[14.5rem] sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0' : 'w-full'}>
											<AnalogClockPicker
												hour={selectedDate?.hour ?? now.hour}
												minute={selectedDate?.minute ?? now.minute}
												onChangeTime={handleClockTimeChange}
											/>
										</div>
									)}
								</div>

								{/* Footer Actions */}
								<div className="mt-3 flex items-center justify-between border-t border-(--border)/10 pt-2.5">
									<button
										type="button"
										disabled={!selectedDate || required}
										onClick={handleClear}
										className="cursor-pointer rounded-xl px-2.5 py-1 text-xs font-semibold text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-35">
										Clear
									</button>
									<div className="flex items-center gap-1.5">
										<button
											type="button"
											disabled={isValueOutOfBounds(now)}
											onClick={handleSelectNow}
											className="cursor-pointer rounded-xl bg-(--accent)/15 px-3 py-1 text-xs font-semibold text-(--accent) transition-colors hover:bg-(--accent)/25 disabled:pointer-events-none disabled:opacity-35">
											{showClock ? 'Now' : 'Today'}
										</button>
										{showClock && (
											<button
												type="button"
												onClick={() => {
													setIsOpen(false);
													setPickerView('days');
												}}
												className="cursor-pointer rounded-xl bg-(--accent) px-3 py-1 text-xs font-semibold text-(--accent-contrast) transition-colors hover:bg-(--hover-accent)">
												Done
											</button>
										)}
									</div>
								</div>
							</motion.div>
						)}
					</AnimatePresence>,
					document.body
				)}
		</div>
	);

	if (!errorText) return dateField;

	return (
		<div className="flex w-full flex-col gap-1">
			{dateField}
			<p id={errorId} className="flex items-center gap-1.5 px-1 text-xs font-medium text-(--accent-red)">
				<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
				<span>{errorText}</span>
			</p>
		</div>
	);
}
