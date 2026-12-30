/** @format */

'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { Kbd } from './Kbd';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';
export type TooltipVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger';
export type TooltipSize = 'sm' | 'md' | 'lg';
export type TooltipShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface TooltipProps {
	content: React.ReactNode;
	children: React.ReactNode;
	/** Preferred placement with automatic viewport collision flipping (default 'top') */
	position?: TooltipPosition;
	/** Semantic visual tone (default 'default') */
	variant?: TooltipVariant;
	/** Local accent override: semantic keyword (`'default'`, `'primary'`, `'success'`, `'warning'`, `'danger'`) OR 1–5 space-separated CSS colors (`"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp<TooltipVariant>;
	/** Renders the floating tooltip surface using `var(--accent-gradient)` */
	gradient?: boolean;
	/** Animation profile (`true` inherits global `--animate`, `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`) */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: TooltipSize;
	/** Corner geometry matching Button, Input, Selector, Toggle, Badge & Tabs */
	shape?: TooltipShape;
	/** Optional keyboard shortcut keycap(s) displayed beside the tooltip text */
	shortcut?: string | string[];
	/** Show directional arrow pointing to the trigger (default true) */
	arrow?: boolean;
	/** Hover/focus reveal delay in milliseconds (default 120) */
	delay?: number;
	/** Prevent the tooltip from opening */
	disabled?: boolean;
	/** Controlled open state */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	className?: string;
	contentClassName?: string;
}

interface TooltipCoords {
	x: number;
	y: number;
	arrowOffset: number;
	effectivePos: TooltipPosition;
}

const VALID_POSITIONS: ReadonlySet<string> = new Set(['top', 'bottom', 'left', 'right']);

const TOOLTIP_VARIANTS: Record<TooltipVariant, { box: string; arrow: string; kbd: string }> = {
	default: {
		box: 'border-(--border)/20 bg-(--background)/95 text-(--text)',
		arrow: 'border-(--border)/20 bg-(--background)/95',
		kbd: 'border-(--border)/20 bg-(--foreground)/70 text-(--text-muted)',
	},
	primary: {
		box: 'border-(--accent)/45 bg-(--accent) text-(--accent-contrast)',
		arrow: 'border-(--accent)/45 bg-(--accent)',
		kbd: 'border-(--accent-contrast)/25 bg-(--accent-contrast)/15 text-(--accent-contrast)',
	},
	success: {
		box: 'border-(--accent-green)/45 bg-(--background)/96 text-(--accent-green)',
		arrow: 'border-(--accent-green)/45 bg-(--background)/96',
		kbd: 'border-(--accent-green)/30 bg-(--accent-green)/12 text-(--accent-green)',
	},
	warning: {
		box: 'border-(--accent-orange)/45 bg-(--background)/96 text-(--accent-orange)',
		arrow: 'border-(--accent-orange)/45 bg-(--background)/96',
		kbd: 'border-(--accent-orange)/30 bg-(--accent-orange)/12 text-(--accent-orange)',
	},
	danger: {
		box: 'border-(--accent-red)/45 bg-(--background)/96 text-(--accent-red)',
		arrow: 'border-(--accent-red)/45 bg-(--background)/96',
		kbd: 'border-(--accent-red)/30 bg-(--accent-red)/12 text-(--accent-red)',
	},
};

const TOOLTIP_SIZES: Record<TooltipSize, string> = {
	sm: 'px-2.5 py-1 text-[0.6875rem] gap-1.5',
	md: 'px-3.5 py-1.5 text-xs gap-2',
	lg: 'px-4 py-2 text-sm gap-2.5',
};

const TOOLTIP_SHAPES: Record<TooltipShape, Record<TooltipSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.25rem]', md: 'rounded-[0.375rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.375rem] [corner-shape:bevel]', md: 'rounded-[0.5rem] [corner-shape:bevel]', lg: 'rounded-[0.625rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-lg', md: 'rounded-xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[0.75rem]', md: 'rounded-[1rem]', lg: 'rounded-[1.25rem]' },
	squircle: {
		sm: 'rounded-[0.625rem] [corner-shape:squircle]',
		md: 'rounded-[0.8125rem] [corner-shape:squircle]',
		lg: 'rounded-[1.125rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

export function Tooltip({
	content,
	children,
	position: explicitPosition = 'top',
	variant: explicitVariant = 'default',
	accent,
	gradient = false,
	animate = false,
	glow = false,
	border,
	borderVariant,
	size: explicitSize,
	shape: explicitShape,
	shortcut,
	arrow = true,
	delay = 120,
	disabled = false,
	open: controlledOpen,
	onOpenChange,
	className = '',
	contentClassName = '',
}: TooltipProps) {
	const tooltipId = useId();
	const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();

	const position: TooltipPosition = explicitPosition && VALID_POSITIONS.has(explicitPosition) ? explicitPosition : 'top';
	const accentOverride = resolveAccentOverride(accent);
	const semanticFromAccent = !accentOverride.isCustom && accentOverride.semantic && accentOverride.semantic in TOOLTIP_VARIANTS ? (accentOverride.semantic as TooltipVariant) : undefined;
	const variant: TooltipVariant = semanticFromAccent ?? (explicitVariant && explicitVariant in TOOLTIP_VARIANTS ? explicitVariant : 'default');
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });
	const resolvedBorder = resolveXernerxBorder(border, borderVariant, { addRelative: false });
	const size: TooltipSize = explicitSize && explicitSize in TOOLTIP_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: TooltipShape = resolvedShapeInput && resolvedShapeInput in TOOLTIP_SHAPES ? resolvedShapeInput : 'squircle';

	const [mounted, setMounted] = useState(false);
	const [internalOpen, setInternalOpen] = useState(false);
	const [coords, setCoords] = useState<TooltipCoords | null>(null);
	const triggerRef = useRef<HTMLDivElement>(null);
	const popupRef = useRef<HTMLDivElement>(null);
	const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const isControlled = controlledOpen !== undefined;
	const isOpen = !disabled && (isControlled ? controlledOpen : internalOpen);

	const setOpenState = useCallback(
		(next: boolean) => {
			if (!isControlled) setInternalOpen(next);
			onOpenChange?.(next);
		},
		[isControlled, onOpenChange]
	);

	useEffect(() => {
		setMounted(true);
		return () => {
			if (openTimerRef.current) clearTimeout(openTimerRef.current);
			if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
		};
	}, []);

	const updatePosition = useCallback(() => {
		const el = triggerRef.current;
		if (!el || typeof window === 'undefined') return;
		const rect = el.getBoundingClientRect();
		const scale = el.offsetWidth > 0 ? rect.width / el.offsetWidth : 1;
		const vw = window.innerWidth / scale;
		const vh = window.innerHeight / scale;
		const rTop = rect.top / scale;
		const rBottom = rect.bottom / scale;
		const rLeft = rect.left / scale;
		const rRight = rect.right / scale;
		const rWidth = rect.width / scale;
		const rHeight = rect.height / scale;

		const popupRect = popupRef.current?.getBoundingClientRect();
		const popupW = popupRect && popupRect.width > 0 ? popupRect.width / scale : 0;
		const popupH = popupRect && popupRect.height > 0 ? popupRect.height / scale : 0;

		const gap = 10;
		const edgeMargin = 12;

		let effectivePos: TooltipPosition = position;
		if (position === 'top' && rTop < (popupH || 48) + gap + 8 && vh - rBottom > rTop) {
			effectivePos = 'bottom';
		} else if (position === 'bottom' && vh - rBottom < (popupH || 48) + gap + 8 && rTop > vh - rBottom) {
			effectivePos = 'top';
		} else if (position === 'left' && rLeft < (popupW || 120) + gap + 8 && vw - rRight > rLeft) {
			effectivePos = 'right';
		} else if (position === 'right' && vw - rRight < (popupW || 120) + gap + 8 && rLeft > vw - rRight) {
			effectivePos = 'left';
		}

		let x = 0;
		let y = 0;
		let arrowOffset = 0;

		if (effectivePos === 'top' || effectivePos === 'bottom') {
			const rawCenterX = rLeft + rWidth / 2;
			const halfW = popupW > 0 ? popupW / 2 : 24;
			x = popupW > 0 && popupW + edgeMargin * 2 < vw ? Math.max(halfW + edgeMargin, Math.min(vw - halfW - edgeMargin, rawCenterX)) : Math.max(24, Math.min(vw - 24, rawCenterX));
			const maxShift = popupW > 0 ? Math.max(0, halfW - 14) : 0;
			arrowOffset = Math.max(-maxShift, Math.min(maxShift, rawCenterX - x));
			y = effectivePos === 'top' ? vh - rTop + gap : rBottom + gap;
		} else {
			const rawCenterY = rTop + rHeight / 2;
			const halfH = popupH > 0 ? popupH / 2 : 18;
			y = popupH > 0 && popupH + edgeMargin * 2 < vh ? Math.max(halfH + edgeMargin, Math.min(vh - halfH - edgeMargin, rawCenterY)) : Math.max(18, Math.min(vh - 18, rawCenterY));
			const maxShift = popupH > 0 ? Math.max(0, halfH - 12) : 0;
			arrowOffset = Math.max(-maxShift, Math.min(maxShift, rawCenterY - y));
			x = effectivePos === 'left' ? vw - rLeft + gap : rRight + gap;
		}

		setCoords((prev) => {
			if (prev && Math.abs(prev.x - x) < 0.5 && Math.abs(prev.y - y) < 0.5 && Math.abs(prev.arrowOffset - arrowOffset) < 0.5 && prev.effectivePos === effectivePos) {
				return prev;
			}
			return { x, y, arrowOffset, effectivePos };
		});
	}, [position]);

	useIsomorphicLayoutEffect(() => {
		if (!isOpen) return;
		updatePosition();
		window.addEventListener('scroll', updatePosition, true);
		window.addEventListener('resize', updatePosition);
		return () => {
			window.removeEventListener('scroll', updatePosition, true);
			window.removeEventListener('resize', updatePosition);
		};
	}, [isOpen, updatePosition]);

	const hasCoords = Boolean(coords);
	useIsomorphicLayoutEffect(() => {
		if (!isOpen || !hasCoords) return;
		updatePosition();
	}, [isOpen, hasCoords, updatePosition]);

	// WCAG 1.4.13: Dismiss tooltip on Escape without moving pointer or focus
	useEffect(() => {
		if (!isOpen) return;
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				if (openTimerRef.current) clearTimeout(openTimerRef.current);
				if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
				setOpenState(false);
			}
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [isOpen, setOpenState]);

	const clearTimers = () => {
		if (openTimerRef.current) clearTimeout(openTimerRef.current);
		if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
	};

	const isTriggerExpanded = () => Boolean(triggerRef.current?.querySelector('[aria-expanded="true"]'));

	const scheduleOpen = () => {
		if (disabled || isTriggerExpanded()) return;
		clearTimers();
		if (delay <= 0) {
			setOpenState(true);
		} else {
			openTimerRef.current = setTimeout(() => {
				if (!isTriggerExpanded()) setOpenState(true);
			}, delay);
		}
	};

	const scheduleClose = () => {
		clearTimers();
		// Brief grace window so users can move pointer onto the tooltip itself (WCAG 1.4.13 Hoverable)
		closeTimerRef.current = setTimeout(() => setOpenState(false), 90);
	};

	const closeImmediately = () => {
		clearTimers();
		setOpenState(false);
	};

	if (!content || disabled) return <>{children}</>;

	const effectivePos = coords?.effectivePos ?? position;
	const baseVariantSpec = TOOLTIP_VARIANTS[accentOverride.isCustom && !effectiveGradient ? 'primary' : variant];
	const variantSpec = effectiveGradient
		? {
				box: 'border-white/15 text-(--accent-contrast)',
				arrow: 'border-white/15 bg-(--accent)',
				kbd: 'border-(--accent-contrast)/25 bg-(--accent-contrast)/15 text-(--accent-contrast)',
			}
		: baseVariantSpec;
	const shapeClass = TOOLTIP_SHAPES[shape][size];
	const popupStyle: React.CSSProperties | undefined =
		accentOverride.style || effectiveGradient
			? {
					...accentOverride.style,
					...(effectiveGradient ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' } : undefined),
				}
			: undefined;
	const shortcutList = typeof shortcut === 'string' ? [shortcut] : Array.isArray(shortcut) ? shortcut : [];

	const motionOffset =
		effectivePos === 'top'
			? { y: 4, x: 0 }
			: effectivePos === 'bottom'
				? { y: -4, x: 0 }
				: effectivePos === 'left'
					? { x: 4, y: 0 }
					: { x: -4, y: 0 };

	const wrapperPositionClass =
		effectivePos === 'top' || effectivePos === 'bottom' ? '-translate-x-1/2' : '-translate-y-1/2';

	const wrapperStyle: React.CSSProperties =
		effectivePos === 'top'
			? { left: `${coords?.x ?? 0}px`, bottom: `${coords?.y ?? 0}px` }
			: effectivePos === 'bottom'
				? { left: `${coords?.x ?? 0}px`, top: `${coords?.y ?? 0}px` }
				: effectivePos === 'left'
					? { right: `${coords?.x ?? 0}px`, top: `${coords?.y ?? 0}px` }
					: { left: `${coords?.x ?? 0}px`, top: `${coords?.y ?? 0}px` };

	return (
		<div
			ref={triggerRef}
			aria-describedby={isOpen ? tooltipId : undefined}
			className={`relative inline-flex items-center ${className}`.trim()}
			onMouseEnter={scheduleOpen}
			onMouseLeave={scheduleClose}
			onFocus={scheduleOpen}
			onBlur={closeImmediately}
			onPointerDownCapture={closeImmediately}
			onClickCapture={closeImmediately}>
			{children}
			{mounted &&
				typeof document !== 'undefined' &&
				createPortal(
					<AnimatePresence>
						{isOpen && coords && (
							<motion.div
								id={tooltipId}
								role="tooltip"
								onMouseEnter={clearTimers}
								onMouseLeave={scheduleClose}
								initial={{ opacity: 0, scale: 0.96, ...motionOffset }}
								animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
								exit={{ opacity: 0, scale: 0.96, ...motionOffset }}
								transition={{ duration: 0.14, ease: 'easeOut' }}
								className={`fixed z-[100060] font-sans antialiased ${wrapperPositionClass}`}
								style={wrapperStyle}>
								<div
									ref={popupRef}
									data-animate={anim.mode ?? undefined}
									data-glow={anim.glowMode ?? undefined}
									data-border={resolvedBorder.mode ?? undefined}
									data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
									style={popupStyle}
									className={`relative inline-flex w-max max-w-[23.75rem] items-center border font-medium leading-relaxed text-balance shadow-[0_0.5rem_1.875rem_rgba(0,0,0,0.28)] backdrop-blur-xl sm:max-w-[28.75rem] ${variantSpec.box} ${TOOLTIP_SIZES[size]} ${shapeClass} ${anim.className} ${resolvedBorder.className} ${contentClassName}`.trim()}>
									<span>{content}</span>
									{shortcutList.length > 0 && (
										<span className="inline-flex shrink-0 items-center gap-1">
											{shortcutList.map((k, idx) => (
												<Kbd key={`${k}-${idx}`} size="sm" className={variantSpec.kbd}>
													{k}
												</Kbd>
											))}
										</span>
									)}
									{arrow && effectivePos === 'top' && (
										<div
											aria-hidden="true"
											style={{ left: `calc(50% + ${coords.arrowOffset}px)` }}
											className={`absolute top-full -mt-1 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r ${variantSpec.arrow}`}
										/>
									)}
									{arrow && effectivePos === 'bottom' && (
										<div
											aria-hidden="true"
											style={{ left: `calc(50% + ${coords.arrowOffset}px)` }}
											className={`absolute bottom-full -mb-1 h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t ${variantSpec.arrow}`}
										/>
									)}
									{arrow && effectivePos === 'left' && (
										<div
											aria-hidden="true"
											style={{ top: `calc(50% + ${coords.arrowOffset}px)` }}
											className={`absolute left-full -ml-1 h-2 w-2 -translate-y-1/2 rotate-45 border-r border-t ${variantSpec.arrow}`}
										/>
									)}
									{arrow && effectivePos === 'right' && (
										<div
											aria-hidden="true"
											style={{ top: `calc(50% + ${coords.arrowOffset}px)` }}
											className={`absolute right-full -mr-1 h-2 w-2 -translate-y-1/2 rotate-45 border-b border-l ${variantSpec.arrow}`}
										/>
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
