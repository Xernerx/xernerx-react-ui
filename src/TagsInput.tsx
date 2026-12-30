/** @format */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { useSafeLocale, useSafeToast } from '@xernerx/react-providers';
import { Badge } from './Badge';
import type { InputShape, InputSize } from './Input';
import { Spinner } from './Spinner';

export interface TagsInputProps {
	/** Controlled tags array (preferred for variant="tags") */
	tags?: string[];
	/** Default tags array for uncontrolled usage */
	defaultTags?: string[];
	/** Callback when tags array changes */
	onTagsChange?: (tags: string[]) => void;
	/** Fallback comma-separated string value */
	value?: string | number | readonly string[];
	defaultValue?: string | number | readonly string[];
	onChange?: React.ChangeEventHandler<HTMLInputElement>;
	/** Keys or characters that commit a tag (default ['Enter', ',']) */
	delimiters?: string[];
	/** Allow duplicate tags (default false) */
	allowDuplicates?: boolean;
	min?: number;
	max?: number;
	name?: string;
	id?: string;
	size?: InputSize;
	shape?: InputShape;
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

function parseCsvTags(val: string | number | readonly string[] | undefined): string[] {
	if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
	if (typeof val === 'string') return val.split(',').map((s) => s.trim()).filter(Boolean);
	return [];
}

const CONTAINER_SIZES: Record<InputSize, string> = {
	sm: 'min-h-8 px-2 py-1 text-xs gap-1.5',
	md: 'min-h-10 px-2.5 py-1.5 text-sm gap-1.5',
	lg: 'min-h-12 px-3 py-2 text-base gap-2',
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
	pill: { sm: 'rounded-2xl', md: 'rounded-2xl', lg: 'rounded-3xl' },
};

export function TagsInput({
	tags: controlledTags,
	defaultTags,
	onTagsChange,
	value,
	defaultValue,
	onChange,
	delimiters = ['Enter', ','],
	allowDuplicates = false,
	min,
	max,
	name,
	id,
	size = 'md',
	shape = 'squircle',
	ghost = false,
	inline = false,
	clearable = false,
	copy = false,
	toastTitle,
	toastDescription,
	loading = false,
	error = false,
	placeholder = 'Type and press Enter...',
	disabled = false,
	readOnly = false,
	required = false,
	surfaceClassName = '',
	surfaceStyle,
	dataAnimate,
	dataGlow,
	className = '',
	'aria-label': ariaLabel,
}: TagsInputProps) {
	const { t } = useSafeLocale();
	const { toast } = useSafeToast();
	const isControlled = controlledTags !== undefined || value !== undefined;
	const [internalTags, setInternalTags] = useState<string[]>(() =>
		defaultTags ? [...defaultTags] : parseCsvTags(defaultValue)
	);
	const activeTags = controlledTags !== undefined ? controlledTags : value !== undefined ? parseCsvTags(value) : internalTags;

	const [draft, setDraft] = useState('');
	const [interacted, setInteracted] = useState(false);
	const [copied, setCopied] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	const hiddenRef = useRef<HTMLInputElement>(null);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		};
	}, []);

	const isDisabled = Boolean(disabled || loading);
	const minCount = typeof min === 'number' && Number.isFinite(min) && min >= 0 ? Math.floor(min) : undefined;
	const maxCount = typeof max === 'number' && Number.isFinite(max) && max >= 0 ? Math.floor(max) : undefined;
	const atMax = maxCount !== undefined && activeTags.length >= maxCount;
	const isOutOfBounds =
		(minCount !== undefined && activeTags.length < minCount) ||
		(maxCount !== undefined && activeTags.length > maxCount);
	const isRequiredMissing = Boolean(required && activeTags.length === 0);
	const showInvalid = Boolean(error) || (interacted && (isRequiredMissing || isOutOfBounds)) || (activeTags.length > 0 && isOutOfBounds);

	const emitTags = (next: string[]) => {
		setInteracted(true);
		if (!isControlled) setInternalTags(next);
		onTagsChange?.(next);
		if (onChange) {
			const csv = next.join(', ');
			const target = Object.assign(hiddenRef.current ?? ({ name: name ?? '', id: id ?? '' } as HTMLInputElement), {
				value: csv,
			});
			onChange({
				target,
				currentTarget: target,
			} as React.ChangeEvent<HTMLInputElement>);
		}
	};

	const addTagsFromText = (raw: string) => {
		if (isDisabled || readOnly) return;
		const pieces = raw
			.split(/[,\n]+/)
			.map((p) => p.trim())
			.filter(Boolean);
		if (pieces.length === 0) return;

		const next = [...activeTags];
		for (const piece of pieces) {
			if (maxCount !== undefined && next.length >= maxCount) break;
			if (!allowDuplicates && next.some((tItem) => tItem.toLowerCase() === piece.toLowerCase())) continue;
			next.push(piece);
		}
		if (next.length !== activeTags.length) {
			emitTags(next);
		}
		setDraft('');
	};

	const removeTag = (index: number) => {
		if (isDisabled || readOnly) return;
		emitTags(activeTags.filter((_, i) => i !== index));
	};

	const handleCopy = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (activeTags.length === 0) return;
		void navigator.clipboard?.writeText(activeTags.join(', '));
		setCopied(true);
		if (toastTitle) toast({ type: 'success', title: toastTitle, description: toastDescription });
		if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
	};

	const badgeSize = size === 'lg' ? 'md' : 'sm';
	const surfaceClasses = inline
		? 'inline-flex flex-wrap items-center gap-1.5 border-none bg-transparent p-0'
		: ghost
			? `flex w-full flex-wrap items-center border bg-transparent transition-all ${CONTAINER_SIZES[size]} ${SHAPES[shape][size]} ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-within:border-(--accent-red) focus-within:ring-(--accent-red)'
						: 'border-transparent hover:bg-(--border)/10 focus-within:bg-(--foreground)/25 focus-within:ring-2 focus-within:ring-(--accent)'
				}`
			: `flex w-full flex-wrap items-center border bg-(--foreground)/30 shadow-xs backdrop-blur-md transition-all ${CONTAINER_SIZES[size]} ${SHAPES[shape][size]} ${
					showInvalid
						? 'border-(--accent-red)/75 ring-2 ring-(--accent-red)/25 focus-within:border-(--accent-red) focus-within:ring-(--accent-red)'
						: 'border-(--border)/12 focus-within:border-transparent focus-within:ring-2 focus-within:ring-(--accent)'
				}`;

	return (
		<div
			data-animate={dataAnimate}
			data-glow={dataGlow}
			style={surfaceStyle}
			onClick={() => {
				if (!isDisabled) inputRef.current?.focus();
			}}
			className={`relative ${surfaceClasses} ${surfaceClassName} ${isDisabled && !copy ? 'pointer-events-none opacity-50' : isDisabled ? 'opacity-75' : ''} ${className}`.trim()}>
			{(required || name) && (
				<input
					ref={hiddenRef}
					type="text"
					name={name}
					tabIndex={-1}
					value={activeTags.join(',')}
					onChange={() => {}}
					onInvalid={(e) => {
						e.preventDefault();
						setInteracted(true);
					}}
					required={required}
					className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px -translate-x-1/2 opacity-0"
				/>
			)}

			{activeTags.map((tag, idx) => (
				<Badge
					key={`${tag}-${idx}`}
					variant="primary"
					size={badgeSize}
					shape={shape}
					disabled={isDisabled || readOnly}
					deletable={!isDisabled && !readOnly}
					deleteLabel={`Remove ${tag}`}
					onDelete={() => removeTag(idx)}>
					{tag}
				</Badge>
			))}

			<input
				ref={inputRef}
				id={id}
				type="text"
				value={draft}
				disabled={isDisabled || (atMax && draft.length === 0)}
				readOnly={readOnly}
				placeholder={activeTags.length === 0 ? placeholder : atMax ? `Max ${maxCount}` : 'Add...'}
				aria-label={ariaLabel ?? 'Add tags'}
				aria-invalid={showInvalid ? 'true' : 'false'}
				onChange={(e) => {
					const val = e.target.value;
					if (delimiters.includes(',') && val.includes(',')) {
						addTagsFromText(val);
					} else {
						setDraft(val);
					}
				}}
				onKeyDown={(e) => {
					if (e.nativeEvent.isComposing || e.keyCode === 229) return;
					if (delimiters.includes(e.key)) {
						if (draft.trim()) {
							e.preventDefault();
							addTagsFromText(draft);
						} else if (e.key === ',') {
							e.preventDefault();
						}
					} else if (e.key === 'Backspace' && draft === '' && activeTags.length > 0) {
						e.preventDefault();
						removeTag(activeTags.length - 1);
					}
				}}
				onBlur={() => {
					setInteracted(true);
					if (draft.trim()) addTagsFromText(draft);
				}}
				onPaste={(e) => {
					const pasted = e.clipboardData.getData('text');
					if (pasted.includes(',') || pasted.includes('\n')) {
						e.preventDefault();
						addTagsFromText(pasted);
					}
				}}
				className="min-w-[5.25rem] flex-1 border-none bg-transparent py-0.5 text-[inherit] text-(--text) placeholder:text-(--text-muted) outline-none disabled:cursor-not-allowed"
			/>

			<div className="ml-auto flex shrink-0 items-center gap-1">
				{(minCount !== undefined || maxCount !== undefined) && !inline && (
					<span className={`font-mono text-[0.625rem] font-semibold tabular-nums ${showInvalid ? 'text-(--accent-red)' : 'text-(--text-muted)'}`}>
						{maxCount !== undefined ? `${activeTags.length}/${maxCount}` : `${activeTags.length}/${minCount}+`}
					</span>
				)}
				{loading && <Spinner size="xs" aria-hidden="true" />}
				{clearable && activeTags.length > 0 && !isDisabled && !readOnly && (
					<button
						type="button"
						tabIndex={-1}
						aria-label="Clear tags"
						onClick={(e) => {
							e.stopPropagation();
							setDraft('');
							emitTags([]);
						}}
						className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text)">
						<X className="h-3.5 w-3.5" />
					</button>
				)}
				{copy && (
					<button
						type="button"
						disabled={activeTags.length === 0 || loading}
						aria-label={copied ? t('common.copied') : t('common.copy')}
						onClick={handleCopy}
						className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) disabled:pointer-events-none disabled:opacity-40">
						{copied ? <Check className="h-3.5 w-3.5 text-(--accent-green)" /> : <Copy className="h-3.5 w-3.5" />}
					</button>
				)}
			</div>
		</div>
	);
}
