/** @format */

'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { Divider } from './Divider';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type CardVariant = 'default' | 'primary' | 'recessed' | 'outline' | 'danger' | 'accent';
export type CardSize = 'sm' | 'md' | 'lg';
export type CardShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
	/** Visual surface tone: 'default', 'primary' (alias 'accent'), 'recessed', 'outline', or 'danger' */
	variant?: CardVariant;
	/** Corner geometry: 'rounded' (default), 'square', 'squircle', or 'pill' */
	shape?: CardShape;
	/** Explicit padding scale ('sm' | 'md' | 'lg'). When omitted and padded=true, uses var(--ui-gap). */
	size?: CardSize;
	/** Hide outer background, border & shadow at rest */
	ghost?: boolean;
	/** Applies a subtle theme gradient wash (var(--accent-gradient-soft)) across the card surface */
	gradient?: boolean;
	/** Local accent override: semantic keyword OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). Defaults to `'linear'` when `gradient` is set, `'glow'` otherwise. */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Uses box-shadow so `backdrop-filter` stays crisp and composes cleanly with `gradient` & `animate`. */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean (`true` = `'always'`, `false` = `'none'`). Reserves 1px box width for zero layout shift. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. Gradient & spin follow `corner-shape` via masked `::before` ring without breaking glass transparency. */
	borderVariant?: XernerxBorderVariant;
	/** Adds subtle hover elevation and accent border highlight */
	interactive?: boolean;
	/** Applies automatic padding (default true) */
	padded?: boolean;
	/** Optional structured header title (also acts as accordion trigger when collapsible=true) */
	title?: React.ReactNode;
	/** Optional subtitle/description rendered below title (or as body when collapsible=true and children are omitted) */
	description?: React.ReactNode;
	/** Optional leading icon rendered beside the header title */
	icon?: React.ReactNode;
	/** Optional right-aligned header actions slot */
	headerActions?: React.ReactNode;
	/** Optional bottom footer slot separated by a subtle divider */
	footer?: React.ReactNode;
	/** Enables smooth accordion expand/collapse with URL hash / ?card= deep-link support */
	collapsible?: boolean;
	/** Initial open state when collapsible=true (default false) */
	defaultOpen?: boolean;
	/** Controlled open state when collapsible=true */
	open?: boolean;
	/** Called when collapsible open state changes */
	onOpenChange?: (open: boolean) => void;
	/** Optional deep-link slug matched against ?card= or #hash when collapsible=true */
	slug?: string;
}

type CanonicalCardVariant = 'default' | 'primary' | 'recessed' | 'outline' | 'danger';

const NORMALIZED_VARIANT: Record<CardVariant, CanonicalCardVariant> = {
	default: 'default',
	primary: 'primary',
	accent: 'primary',
	recessed: 'recessed',
	outline: 'outline',
	danger: 'danger',
};

const CARD_VARIANTS: Record<CanonicalCardVariant, string> = {
	default: 'bg-(--foreground)/30 backdrop-blur-md border border-(--border)/10 shadow-sm',
	primary: 'bg-(--foreground)/40 backdrop-blur-md border border-(--accent)/30 shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent)_20%,transparent)]',
	recessed: 'bg-(--background)/50 border border-(--border)/10',
	outline: 'bg-transparent border border-(--border)/20',
	danger: 'bg-(--accent-red)/8 backdrop-blur-md border border-(--accent-red)/30 shadow-xs',
};

const CARD_GHOST_CLASSES = 'bg-transparent border border-transparent shadow-none';

const CARD_SHAPES: Record<CardShape, Record<'sm' | 'md' | 'lg', string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: '[corner-shape:bevel]', md: '[corner-shape:bevel]', lg: '[corner-shape:bevel]' },
	rounded: { sm: 'rounded-2xl', md: 'rounded-3xl', lg: 'rounded-3xl' },
	deep: { sm: 'rounded-[1.25rem]', md: 'rounded-[1.75rem]', lg: 'rounded-[2rem]' },
	squircle: {
		sm: '[corner-shape:squircle]',
		md: '[corner-shape:squircle]',
		lg: '[corner-shape:squircle]',
	},
	pill: { sm: '', md: '', lg: '' },
};

// Concentric border-radius rule: outer radius = inner radius + padding (in rem)
const CARD_INNER_RADII_REM: Record<CardShape, Record<'sm' | 'md' | 'lg', number>> = {
	square: { sm: 0, md: 0, lg: 0 },
	sharp: { sm: 0.0625, md: 0.0625, lg: 0.0625 },
	soft: { sm: 0.25, md: 0.25, lg: 0.25 },
	bevel: { sm: 0.375, md: 0.5, lg: 0.625 },
	chamfer: { sm: 0.375, md: 0.5, lg: 0.625 },
	rounded: { sm: 0.5, md: 0.75, lg: 0.75 },
	deep: { sm: 0.75, md: 1, lg: 1.125 },
	squircle: { sm: 0.625, md: 0.875, lg: 1 },
	pill: { sm: 1, md: 1.25, lg: 1.375 },
};

const CARD_PADDING_CSS: Record<CardSize, string> = {
	sm: '0.75rem',
	md: '1rem',
	lg: '1.5rem',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(
	(
		{
			variant: explicitVariant = 'default',
			shape: explicitShape,
			size: explicitSize,
			ghost = false,
			gradient = false,
			accent,
			animate = false,
			glow = false,
			border,
			borderVariant,
			interactive = false,
			padded = true,
			title,
			description,
			icon,
			headerActions,
			footer,
			collapsible = false,
			defaultOpen = false,
			open: controlledOpen,
			onOpenChange,
			slug,
			id,
			className = '',
			style,
			children,
			...props
		},
		externalRef
	) => {
		const contentId = useId();
		const innerRef = useRef<HTMLDivElement | null>(null);
		const setRefs = (el: HTMLDivElement | null) => {
			innerRef.current = el;
			if (typeof externalRef === 'function') externalRef(el);
			else if (externalRef && typeof externalRef === 'object') (externalRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
		};

		const [internalOpen, setInternalOpen] = useState(defaultOpen);
		const [isHighlighted, setIsHighlighted] = useState(false);

		const isControlled = controlledOpen !== undefined;
		const isOpen = isControlled ? controlledOpen : internalOpen;

		const setOpenState = (next: boolean) => {
			if (!isControlled) setInternalOpen(next);
			onOpenChange?.(next);
		};

		useEffect(() => {
			if (defaultOpen && !isControlled) setInternalOpen(true);
		}, [defaultOpen, isControlled]);

		// Deep-link hash / ?card= highlighting & auto-open for collapsible cards
		useEffect(() => {
			if (!collapsible || !id || typeof window === 'undefined') return;
			const params = new URLSearchParams(window.location.search);
			const rawCard = (params.get('card') || window.location.hash.replace(/^#/, '') || '').trim().toLowerCase();
			if (!rawCard) return;

			const rawCategory = (params.get('category') || params.get('view') || '').trim().toLowerCase();
			const targetId = id.trim().toLowerCase();
			const targetCat = targetId.includes('.') ? targetId.split('.')[0] || '' : '';
			const targetCardSuffix = targetId.includes('.') ? targetId.split('.').pop() || targetId : targetId;
			const normalizedSlug = slug?.trim().toLowerCase() || '';

			const hasExplicitCategory = rawCard.includes('.') || Boolean(rawCategory);
			const scopedQueryId = !rawCard.includes('.') && rawCategory ? `${rawCategory}.${rawCard}` : rawCard;
			const scopedSlugId = normalizedSlug && targetCat ? `${targetCat}.${normalizedSlug}` : normalizedSlug;

			const isMatch = hasExplicitCategory
				? targetId === scopedQueryId || (Boolean(scopedSlugId) && scopedSlugId === scopedQueryId)
				: targetId === rawCard || targetCardSuffix === rawCard || (Boolean(normalizedSlug) && normalizedSlug === rawCard);

			if (isMatch) {
				setOpenState(true);
				setIsHighlighted(true);
				const timer = setTimeout(() => {
					innerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
				}, 150);
				return () => clearTimeout(timer);
			}
		}, [collapsible, id, slug]);

		const { shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
		const variant: CanonicalCardVariant = explicitVariant && explicitVariant in NORMALIZED_VARIANT ? NORMALIZED_VARIANT[explicitVariant] : 'default';
		const resolvedShapeInput = explicitShape ?? themeShape;
		const shape: CardShape = resolvedShapeInput && resolvedShapeInput in CARD_SHAPES ? resolvedShapeInput : 'squircle';
		const effectiveGradient = Boolean(gradient && gradientsEnabled);
		const validSize: CardSize | undefined = explicitSize === 'sm' || explicitSize === 'md' || explicitSize === 'lg' ? explicitSize : undefined;
		const radiusTier: CardSize = validSize ?? (variant === 'recessed' ? 'sm' : 'md');

		const surfaceClass = isHighlighted
			? 'border border-(--accent)/60 bg-(--foreground)/50 ring-2 ring-(--accent)/20 shadow-sm backdrop-blur-md'
			: ghost
				? CARD_GHOST_CLASSES
				: CARD_VARIANTS[variant];

		const hoverBorderClass = variant === 'danger' ? 'hover:border-(--accent-red)/55' : 'hover:border-(--accent)/45';
		const interactiveClass =
			interactive || collapsible
				? `transition-all duration-200 ${hoverBorderClass} hover:shadow-[0_0_1rem_color-mix(in_srgb,var(--accent)_16%,transparent)]`
				: ghost
					? ''
					: `transition-colors duration-200 ${hoverBorderClass}`;

		const isNestedRecessed = variant === 'recessed' && !explicitSize;
		const paddingCss = padded ? (validSize ? CARD_PADDING_CSS[validSize] : 'var(--ui-gap)') : '0rem';
		const innerRadiusRem = CARD_INNER_RADII_REM[shape][radiusTier];
		const outerRadiusCss =
			shape === 'square'
				? '0rem'
				: isNestedRecessed
					? `var(--xrx-inner-radius, ${padded ? `calc(${innerRadiusRem}rem + ${paddingCss})` : `${innerRadiusRem}rem`})`
					: padded
						? `calc(${innerRadiusRem}rem + ${paddingCss})`
						: `${innerRadiusRem}rem`;
		const accentOverride = resolveAccentOverride(accent);
		const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient && !ghost, soft: true, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow, surface: true });
		const resolvedBorder = resolveXernerxBorder(border, borderVariant, { inside: collapsible });
		const gradientSurfaceStyle: React.CSSProperties | undefined =
			effectiveGradient && !ghost ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient-soft)' } : undefined;
		const radiusValue = shape === 'chamfer' ? `0 ${outerRadiusCss} 0 ${outerRadiusCss}` : outerRadiusCss;
		const paddingStyle = {
			...accentOverride.style,
			...gradientSurfaceStyle,
			...(!isNestedRecessed ? { '--xrx-inner-radius': `${innerRadiusRem}rem` } : undefined),
			borderRadius: radiusValue,
			...(padded ? { padding: paddingCss } : undefined),
			...style,
		} as React.CSSProperties;

		const resolvedBody = children ?? (collapsible ? description : undefined);
		const showSubtitleInHeader = Boolean(description) && (!collapsible || children !== undefined);
		const hasHeader = title !== undefined || showSubtitleInHeader || icon !== undefined || headerActions !== undefined;

		if (collapsible) {
			return (
				<div
					ref={setRefs}
					id={id}
					data-xrx-surface=""
					data-animate={anim.mode ?? undefined}
					data-glow={anim.glowMode ?? undefined}
					data-border={resolvedBorder.mode ?? undefined}
					data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
					className={`group/card flex flex-col overflow-hidden ${CARD_SHAPES[shape][radiusTier]} ${surfaceClass} ${interactiveClass} ${anim.className} ${resolvedBorder.className} ${className}`.trim()}
					style={paddingStyle}
					{...props}>
					<div className="flex w-full items-center justify-between gap-3">
						<button
							type="button"
							aria-expanded={isOpen}
							aria-controls={contentId}
							onClick={() => setOpenState(!isOpen)}
							className="group/trigger flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 border-none bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-(--accent) rounded-xl">
							<div className="flex min-w-0 items-center gap-3">
								{icon && <span className="flex shrink-0 items-center text-(--accent)">{icon}</span>}
								<div className="min-w-0">
									{title !== undefined && <div className="text-base font-semibold text-(--text)">{title}</div>}
									{showSubtitleInHeader && <div className="text-xs text-(--text-muted)">{description}</div>}
								</div>
							</div>
							<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-(--border)/5 text-(--text-muted) transition-colors group-hover/trigger:bg-(--accent)/15 group-hover/trigger:text-(--accent)">
								<motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
									<ChevronDown size={16} />
								</motion.div>
							</div>
						</button>
						{headerActions && <div className="shrink-0">{headerActions}</div>}
					</div>

					<AnimatePresence initial={false}>
						{isOpen && (
							<motion.div
								id={contentId}
								initial={{ height: 0, opacity: 0 }}
								animate={{ height: 'auto', opacity: 1 }}
								exit={{ height: 0, opacity: 0 }}
								transition={{ duration: 0.2, ease: 'easeInOut' }}
								className="overflow-hidden">
								<div className="mt-4 flex flex-col gap-3 border-t border-(--border)/10 pt-4 text-sm leading-relaxed text-(--text-muted)">
									{resolvedBody}
									{footer && (
										<>
											<Divider variant="muted" />
											<div>{footer}</div>
										</>
									)}
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			);
		}

		if (hasHeader || footer) {
			return (
				<div
					ref={setRefs}
					id={id}
					data-xrx-surface=""
					data-animate={anim.mode ?? undefined}
					data-glow={anim.glowMode ?? undefined}
					data-border={resolvedBorder.mode ?? undefined}
					data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
					className={`flex flex-col gap-3 ${CARD_SHAPES[shape][radiusTier]} ${surfaceClass} ${interactiveClass} ${anim.className} ${resolvedBorder.className} ${className}`.trim()}
					style={paddingStyle}
					{...props}>
					{hasHeader && (
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div className="flex min-w-0 items-center gap-3">
								{icon && <span className="flex shrink-0 items-center text-(--accent)">{icon}</span>}
								<div className="min-w-0">
									{title !== undefined && <div className="text-base font-bold text-(--text)">{title}</div>}
									{description !== undefined && <div className="text-xs leading-relaxed text-(--text-muted)">{description}</div>}
								</div>
							</div>
							{headerActions && <div className="min-w-0 max-w-full">{headerActions}</div>}
						</div>
					)}
					{children}
					{footer && (
						<>
							<Divider variant="muted" />
							<div>{footer}</div>
						</>
					)}
				</div>
			);
		}

		return (
			<div
				ref={setRefs}
				id={id}
				data-xrx-surface=""
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				data-border={resolvedBorder.mode ?? undefined}
				data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
				className={`${CARD_SHAPES[shape][radiusTier]} ${surfaceClass} ${interactiveClass} ${anim.className} ${resolvedBorder.className} ${className}`.trim()}
				style={paddingStyle}
				{...props}>
				{children}
			</div>
		);
	}
);

Card.displayName = 'Card';
