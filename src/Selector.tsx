/** @format */

'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search } from 'lucide-react';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOptionalDictionary } from '@xernerx/react-providers';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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
	backgroundImage?: string;
	backgroundStyle?: React.CSSProperties;
}

export interface SelectorProps<T extends string = string> {
	value: T;
	options: SelectorOption<T>[];
	onChange: (value: T) => void;
	placeholder?: string;
	items?: boolean;
	searchable?: boolean;
	required?: boolean;
	disabled?: boolean;
	size?: 'sm' | 'md';
	className?: string;
	toggleClassName?: string;
	optionClassName?: string;
	backgroundImage?: string;
	backgroundStyle?: React.CSSProperties;
}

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

export function Selector<T extends string = string>({
	value,
	options,
	onChange,
	placeholder,
	items,
	searchable,
	required,
	disabled = false,
	size = 'md',
	className = '',
	toggleClassName = '',
	optionClassName = '',
	backgroundImage,
	backgroundStyle,
}: SelectorProps<T>) {
	const { t } = useOptionalDictionary();
	const resolvedPlaceholder = placeholder ?? t('common.selectPlaceholder');
	const showSearch = searchable ?? (items !== undefined ? !items : options.length > 6);

	const [mounted, setMounted] = useState(false);
	const [isOpen, setIsOpen] = useState(false);
	const [coords, setCoords] = useState<PortalCoords | null>(null);
	const [query, setQuery] = useState('');
	const ref = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		setMounted(true);
	}, []);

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
		const openUpwards = spaceBelow < 220 && spaceAbove > spaceBelow;
		const availableVertical = Math.max(120, (openUpwards ? spaceAbove : spaceBelow) - 16);
		const headerAllowance = showSearch ? 60 : 16;
		const maxListHeight = Math.max(96, Math.min(240, availableVertical - headerAllowance));

		const alignRight = vw - rLeft < 260 && rRight > 260;
		const clampedLeft = Math.max(8, rLeft);
		const clampedRight = Math.max(8, vw - rRight);
		const maxWidth = alignRight ? Math.max(180, rRight - 8) : Math.max(180, vw - clampedLeft - 8);

		setCoords({
			top: openUpwards ? undefined : rBottom + 6,
			bottom: openUpwards ? vh - rTop + 6 : undefined,
			left: alignRight ? undefined : clampedLeft,
			right: alignRight ? clampedRight : undefined,
			minWidth: Math.max(rWidth, 160),
			maxWidth,
			maxListHeight,
			openUpwards,
		});
	}, [showSearch]);

	useEffect(() => {
		if (!isOpen) return;

		function handleClickOutside(event: MouseEvent) {
			const target = event.target as Node;
			if (!ref.current?.contains(target) && !menuRef.current?.contains(target)) {
				setIsOpen(false);
				setQuery('');
			}
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				event.stopPropagation();
				event.stopImmediatePropagation?.();
				setIsOpen(false);
				setQuery('');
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

	const selectedOption = options.find((opt) => opt.value === value);
	const activeBg = backgroundImage ?? selectedOption?.backgroundImage;
	const activeBgStyle = backgroundStyle ?? selectedOption?.backgroundStyle;

	const trimmedQuery = query.trim().toLowerCase();
	const filteredOptions = options.filter((option) => {
		if (!trimmedQuery) return true;
		const valueMatch = option.value.toLowerCase().includes(trimmedQuery);
		const labelMatch = getLabelString(option.label).toLowerCase().includes(trimmedQuery);
		const hintMatch = option.hint ? option.hint.toLowerCase().includes(trimmedQuery) : false;
		return valueMatch || labelMatch || hintMatch;
	});

	const openUpwards = coords?.openUpwards ?? false;
	const triggerSizeClasses = size === 'sm' ? 'h-8 rounded-xl px-3 text-xs font-semibold' : 'h-10 rounded-2xl px-4 text-sm';

	return (
		<div className={`relative w-full min-w-0 ${className}`} ref={ref}>
			{required && (
				<input tabIndex={-1} autoComplete="off" value={value} onChange={() => {}} required className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px -translate-x-1/2 opacity-0" />
			)}
			<button
				ref={buttonRef}
				type="button"
				disabled={disabled}
				onClick={() => {
					if (!disabled) setIsOpen((v) => !v);
				}}
				className={`group/selector relative flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden border border-(--border)/12 bg-(--foreground)/30 text-(--text) shadow-sm backdrop-blur-md transition-all ${triggerSizeClasses} ${
					disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-(--accent)/50 hover:bg-(--foreground)/50 focus:border-(--accent) focus:outline-none'
				} ${isOpen ? 'border-(--accent)/50 bg-(--foreground)/50' : ''} ${toggleClassName}`}>
				{activeBg && (
					<>
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center transition-transform duration-300 group-hover/selector:scale-[1.03]"
							style={{ backgroundImage: `url("${activeBg}")`, ...activeBgStyle }}
						/>
						<div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-black/60 via-black/30 to-black/55" />
					</>
				)}
				<span className={`relative z-10 flex min-w-0 flex-1 items-center truncate whitespace-nowrap font-medium ${activeBg ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]' : ''}`}>
					{selectedOption ? selectedOption.label : resolvedPlaceholder}
				</span>
				<ChevronDown
					className={`relative z-10 shrink-0 transition-transform duration-200 ${size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} ${
						activeBg ? 'text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]' : 'text-(--text-muted)'
					} ${isOpen ? 'rotate-180' : ''}`}
				/>
			</button>

			{mounted &&
				typeof document !== 'undefined' &&
				createPortal(
					<AnimatePresence>
						{isOpen && coords && (
							<motion.div
								ref={menuRef}
								data-xrx-portal-dropdown="true"
								initial={{ opacity: 0, y: openUpwards ? 4 : -4 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: openUpwards ? 4 : -4 }}
								transition={{ duration: 0.15, ease: 'easeOut' }}
								className="fixed z-[100050] flex w-max flex-col gap-1 overflow-hidden rounded-2xl border border-(--border)/15 bg-(--foreground)/96 p-1.5 font-sans text-(--text) antialiased shadow-2xl backdrop-blur-xl"
								style={{
									top: coords.top,
									bottom: coords.bottom,
									left: coords.left,
									right: coords.right,
									minWidth: `${coords.minWidth}px`,
									maxWidth: `${coords.maxWidth}px`,
								}}>
								{showSearch && (
									<div className="relative w-full p-0.5">
										<Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-(--text-muted)" />
										<input
											ref={inputRef}
											type="text"
											placeholder={t('common.search')}
											value={query}
											onChange={(e) => setQuery(e.target.value)}
											className="w-full rounded-xl border border-(--border)/10 bg-(--background) py-1.5 pl-8 pr-2.5 text-xs text-(--text) focus:outline-none focus:ring-1 focus:ring-(--accent)"
											onClick={(e) => e.stopPropagation()}
										/>
									</div>
								)}

								<div className="flex flex-col gap-0.5 overflow-x-hidden overflow-y-auto" style={{ maxHeight: `${coords.maxListHeight}px` }}>
									{filteredOptions.length === 0 ? (
										<div className="py-3 text-center text-xs text-(--text-muted)">{t('common.noResults')}</div>
									) : (
										filteredOptions.map((option, idx) => {
											const isSelected = option.value === value;
											const prevGroup = idx > 0 ? filteredOptions[idx - 1]?.group : undefined;
											const showGroupHeader = !trimmedQuery && Boolean(option.group) && option.group !== prevGroup;
											return (
												<React.Fragment key={`${typeof option.group === 'string' ? option.group : 'opt'}-${option.value}-${idx}`}>
													{showGroupHeader && (
														<div className={`select-none px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-(--text-muted)/80 ${idx > 0 ? 'mt-1 border-t border-(--border)/10' : ''}`}>
															{option.group}
														</div>
													)}
													<button
														type="button"
														onClick={() => {
															onChange(option.value);
															setIsOpen(false);
															setQuery('');
														}}
														className={`group/opt relative flex w-full cursor-pointer items-center justify-between gap-3 overflow-hidden whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm transition-all ${
															option.backgroundImage
																? isSelected
																	? 'border border-(--accent)/70 shadow-xs'
																	: 'border border-(--border)/15 hover:border-(--accent)/45'
																: isSelected
																	? 'bg-(--accent)/15 font-semibold text-(--accent)'
																	: 'text-(--text) hover:bg-(--background)/60'
														} ${optionClassName}`}>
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
																option.backgroundImage ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]' : ''
															}`}>
															<span className="truncate font-medium">{option.label}</span>
															{option.hint && <span className="truncate text-xs text-(--text-muted)">{option.hint}</span>}
															{option.badge && <span className="flex shrink-0 items-center opacity-90">{option.badge}</span>}
														</div>
														{isSelected && <Check className={`relative z-10 h-4 w-4 shrink-0 ${option.backgroundImage ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]' : ''}`} />}
													</button>
												</React.Fragment>
											);
										})
									)}
								</div>
							</motion.div>
						)}
					</AnimatePresence>,
					document.body
				)}
		</div>
	);
}
