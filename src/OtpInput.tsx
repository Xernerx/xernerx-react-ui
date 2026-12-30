/** @format */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { useSafeLocale, useSafeToast } from '@xernerx/react-providers';
import type { InputShape, InputSize } from './Input';
import { Spinner } from './Spinner';

export type OtpMode = 'numeric' | 'alphanumeric';

export interface OtpInputProps {
	value?: string | number | readonly string[];
	defaultValue?: string | number | readonly string[];
	onChange?: React.ChangeEventHandler<HTMLInputElement>;
	/** Number of OTP/PIN slots (default 6) */
	length?: number;
	/** Allowed character class (default 'numeric') */
	otpMode?: OtpMode;
	/** Mask entered characters with dots for PIN entry */
	mask?: boolean;
	/** Insert a visual separator between slot groups (true = halfway, number = every N slots, ReactNode = halfway custom node) */
	separator?: boolean | number | React.ReactNode;
	/** Fired once all `length` slots are filled */
	onComplete?: (code: string) => void;
	name?: string;
	id?: string;
	size?: InputSize;
	shape?: InputShape;
	ghost?: boolean;
	clearable?: boolean;
	copy?: boolean;
	toastTitle?: string;
	toastDescription?: string;
	loading?: boolean;
	error?: boolean;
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

const SLOT_SIZES: Record<InputSize, string> = {
	sm: 'h-9 w-8 text-sm',
	md: 'h-11 w-10 text-base',
	lg: 'h-13 w-12 text-lg',
};

const SLOT_SHAPES: Record<InputShape, Record<InputSize, string>> = {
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

export function OtpInput({
	value,
	defaultValue,
	onChange,
	length = 6,
	otpMode = 'numeric',
	mask = false,
	separator = false,
	onComplete,
	name,
	id,
	size = 'md',
	shape = 'squircle',
	ghost = false,
	clearable = false,
	copy = false,
	toastTitle,
	toastDescription,
	loading = false,
	error = false,
	disabled = false,
	readOnly = false,
	required = false,
	surfaceClassName = '',
	surfaceStyle,
	dataAnimate,
	dataGlow,
	className = '',
	'aria-label': ariaLabel,
}: OtpInputProps) {
	const safeLength = Math.max(2, Math.min(12, Math.floor(length)));
	const { t } = useSafeLocale();
	const { toast } = useSafeToast();

	const sanitize = (raw: string) => {
		const cleaned = otpMode === 'alphanumeric' ? raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : raw.replace(/\D/g, '');
		return cleaned.slice(0, safeLength);
	};

	const isControlled = value !== undefined;
	const [internalVal, setInternalVal] = useState<string>(() =>
		sanitize(typeof (isControlled ? value : defaultValue) === 'string' ? String(isControlled ? value : defaultValue) : '')
	);
	const currentVal = sanitize(isControlled ? (typeof value === 'string' || typeof value === 'number' ? String(value) : '') : internalVal);

	const [focused, setFocused] = useState(false);
	const [caretIndex, setCaretIndex] = useState(0);
	const [interacted, setInteracted] = useState(false);
	const [copied, setCopied] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const lastCompletedRef = useRef<string>('');

	useEffect(() => {
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		};
	}, []);

	const isDisabled = Boolean(disabled || loading);
	const isIncomplete = Boolean(required && currentVal.length < safeLength);
	const showInvalid = Boolean(error) || (interacted && isIncomplete);

	const emitValue = (nextRaw: string) => {
		const next = sanitize(nextRaw);
		setInteracted(true);
		if (!isControlled) setInternalVal(next);
		setCaretIndex(Math.min(next.length, safeLength - 1));
		if (onChange) {
			const target = Object.assign(inputRef.current ?? ({ name: name ?? '', id: id ?? '' } as HTMLInputElement), {
				value: next,
			});
			onChange({
				target,
				currentTarget: target,
			} as React.ChangeEvent<HTMLInputElement>);
		}
		if (next.length === safeLength && lastCompletedRef.current !== next) {
			lastCompletedRef.current = next;
			onComplete?.(next);
		} else if (next.length < safeLength) {
			lastCompletedRef.current = '';
		}
	};

	const shouldRenderSeparatorAfter = (idx: number): boolean => {
		if (idx >= safeLength - 1) return false;
		if (separator === false || separator === null || separator === undefined) return false;
		if (typeof separator === 'number' && separator > 0) return (idx + 1) % separator === 0;
		return idx === Math.floor(safeLength / 2) - 1;
	};

	const separatorNode =
		typeof separator === 'boolean' || typeof separator === 'number' ? (
			<span aria-hidden="true" className="select-none px-0.5 font-mono text-sm font-bold text-(--text-muted)/60">
				-
			</span>
		) : (
			<span aria-hidden="true" className="select-none px-0.5 text-(--text-muted)/60">
				{separator}
			</span>
		);

	const handleCopy = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (!currentVal) return;
		void navigator.clipboard?.writeText(currentVal);
		setCopied(true);
		if (toastTitle) toast({ type: 'success', title: toastTitle, description: toastDescription });
		if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
	};

	const activeSlotIndex = focused ? Math.min(Math.max(caretIndex, 0), safeLength - 1) : -1;

	return (
		<div className={`inline-flex flex-wrap items-center gap-2 ${className}`.trim()}>
			<div
				className={`relative inline-flex items-center gap-1.5 ${isDisabled ? 'opacity-50' : ''}`}
				onClick={() => {
					if (!isDisabled) inputRef.current?.focus();
				}}>
				{/* Single accessible real input overlaid across the visual slots for native autocomplete="one-time-code", paste & screen readers */}
				<input
					ref={inputRef}
					id={id}
					name={name}
					type="text"
					inputMode={otpMode === 'numeric' ? 'numeric' : 'text'}
					autoComplete="one-time-code"
					pattern={otpMode === 'numeric' ? `\\d{${safeLength}}` : `[A-Za-z0-9]{${safeLength}}`}
					maxLength={safeLength}
					value={currentVal}
					disabled={isDisabled}
					readOnly={readOnly}
					required={required}
					aria-label={ariaLabel ?? 'One-time verification code'}
					aria-invalid={showInvalid ? 'true' : 'false'}
					onFocus={(e) => {
						setFocused(true);
						setCaretIndex(Math.min(e.currentTarget.selectionStart ?? currentVal.length, safeLength - 1));
					}}
					onBlur={() => {
						setFocused(false);
						setInteracted(true);
					}}
					onSelect={(e) => {
						setCaretIndex(Math.min(e.currentTarget.selectionStart ?? currentVal.length, safeLength - 1));
					}}
					onChange={(e) => emitValue(e.target.value)}
					className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
				/>

				{Array.from({ length: safeLength }).map((_, idx) => {
					const char = currentVal[idx] ?? '';
					const isActive = idx === activeSlotIndex;
					const slotSurface = showInvalid
						? 'border-(--accent-red)/80 bg-(--foreground)/30 ring-2 ring-(--accent-red)/25'
						: isActive
							? 'border-(--accent) bg-(--foreground)/45 ring-2 ring-(--accent)/35'
							: ghost
								? 'border-transparent bg-(--foreground)/20'
								: char
									? 'border-(--accent)/45 bg-(--foreground)/35'
									: 'border-(--border)/15 bg-(--foreground)/30';

					return (
						<React.Fragment key={idx}>
							<div
								aria-hidden="true"
								data-animate={dataAnimate}
								data-glow={dataGlow}
								style={surfaceStyle}
								className={`flex select-none items-center justify-center border font-mono font-bold text-(--text) shadow-xs backdrop-blur-md transition-all ${SLOT_SIZES[size]} ${SLOT_SHAPES[shape][size]} ${slotSurface} ${surfaceClassName}`.trim()}>
								{char ? (
									mask ? '•' : char
								) : isActive ? (
									<span className="h-4 w-0.5 animate-pulse rounded-full bg-(--accent)" />
								) : null}
							</div>
							{shouldRenderSeparatorAfter(idx) && separatorNode}
						</React.Fragment>
					);
				})}
			</div>

			{(loading || (clearable && currentVal.length > 0 && !isDisabled && !readOnly) || copy) && (
				<div className="inline-flex items-center gap-1">
					{loading && <Spinner size="xs" aria-hidden="true" />}
					{clearable && currentVal.length > 0 && !isDisabled && !readOnly && (
						<button
							type="button"
							aria-label="Clear code"
							onClick={() => emitValue('')}
							className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text)">
							<X className="h-3.5 w-3.5" />
						</button>
					)}
					{copy && (
						<button
							type="button"
							disabled={!currentVal || loading}
							aria-label={copied ? t('common.copied') : t('common.copy')}
							onClick={handleCopy}
							className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-40">
							{copied ? <Check className="h-3.5 w-3.5 text-(--accent-green)" /> : <Copy className="h-3.5 w-3.5" />}
						</button>
					)}
				</div>
			)}
		</div>
	);
}
