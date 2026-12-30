/** @format */

'use client';

import React, { useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { useSafeTheme, useSafeToast, type XernerxGlow } from '@xernerx/react-providers';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
export type HeadingSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
export type HeadingVariant = 'default' | 'primary' | 'muted' | 'gradient';
export type HeadingAlign = 'left' | 'center' | 'right';
export type HeadingAnimation = XernerxAnimation;

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
	/** Semantic HTML heading element (default 'h2') */
	as?: HeadingLevel;
	/** Visual type scale; defaults to a matching scale for `as` (h1->2xl, h2->xl, h3->lg, h4->md, h5->sm, h6->xs) */
	size?: HeadingSize;
	/** Visual color treatment: 'default', 'primary' (accent), 'muted', or 'gradient' */
	variant?: HeadingVariant;
	/** Shorthand for variant="gradient" (renders text using var(--accent-gradient)) */
	gradient?: boolean;
	/** Animation profile: `true` / `'linear'` (seamless left-to-right gradient flow), `'reverse'` (right-to-left), `'ping-pong'` (back-and-forth), `'pulse'` (ambient breathing), `'glow'` (pulsing accent aura), or `'enter'` (one-shot fade/slide-up). Respects `prefers-reduced-motion`. */
	animate?: boolean | HeadingAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Use Xernerx display font (var(--font-fredoka)). Defaults to true for h1–h3 */
	display?: boolean;
	/** Optional uppercase kicker/eyebrow rendered above the heading */
	eyebrow?: React.ReactNode;
	/** Optional supporting subtitle/description rendered below the heading */
	subtitle?: React.ReactNode;
	/** Optional leading icon rendered beside the heading */
	icon?: React.ReactNode;
	/** Optional trailing badge or inline tag rendered beside the heading */
	badge?: React.ReactNode;
	/** Text alignment (default 'left') */
	align?: HeadingAlign;
	/** Truncate heading text on a single line */
	truncate?: boolean;
	/** When paired with `id`, renders a hover anchor link button that copies the #hash URL */
	anchor?: boolean;
	children: React.ReactNode;
}

const DEFAULT_SIZE_FOR_LEVEL: Record<HeadingLevel, HeadingSize> = {
	h1: '2xl',
	h2: 'xl',
	h3: 'lg',
	h4: 'md',
	h5: 'sm',
	h6: 'xs',
};

const HEADING_SIZES: Record<HeadingSize, string> = {
	'xs': 'text-xs font-bold tracking-wide',
	'sm': 'text-sm font-bold tracking-tight',
	'md': 'text-base font-bold tracking-tight',
	'lg': 'text-lg font-bold tracking-tight',
	'xl': 'text-xl font-bold tracking-tight sm:text-2xl',
	'2xl': 'text-2xl font-bold tracking-tight sm:text-3xl',
	'3xl': 'text-3xl font-extrabold tracking-tight sm:text-4xl',
};

const HEADING_VARIANTS: Record<HeadingVariant, string> = {
	default: 'text-(--text)',
	primary: 'text-(--accent)',
	muted: 'text-(--text-muted)',
	gradient: 'inline-block w-fit bg-clip-text text-transparent',
};

const ALIGN_CLASSES: Record<HeadingAlign, { wrap: string; row: string }> = {
	left: { wrap: 'items-start text-left', row: 'justify-start' },
	center: { wrap: 'items-center text-center', row: 'justify-center' },
	right: { wrap: 'items-end text-right', row: 'justify-end' },
};

const VALID_LEVELS: ReadonlySet<string> = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

export function Heading({
	as: explicitAs = 'h2',
	size: explicitSize,
	variant: explicitVariant = 'default',
	gradient = false,
	animate = false,
	glow = false,
	display,
	eyebrow,
	subtitle,
	icon,
	badge,
	align: explicitAlign = 'left',
	truncate = false,
	anchor = false,
	id,
	className = '',
	style,
	children,
	...props
}: HeadingProps) {
	const { toast } = useSafeToast();
	const { animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const [copied, setCopied] = useState(false);

	const level: HeadingLevel = explicitAs && VALID_LEVELS.has(explicitAs) ? explicitAs : 'h2';
	const size: HeadingSize = explicitSize && explicitSize in HEADING_SIZES ? explicitSize : DEFAULT_SIZE_FOR_LEVEL[level];
	const rawVariant: HeadingVariant = gradient ? 'gradient' : explicitVariant && explicitVariant in HEADING_VARIANTS ? explicitVariant : 'default';
	const variant: HeadingVariant = rawVariant === 'gradient' && !gradientsEnabled ? 'primary' : rawVariant;
	const align: HeadingAlign = explicitAlign && explicitAlign in ALIGN_CLASSES ? explicitAlign : 'left';
	const useDisplayFont = display !== undefined ? display : level === 'h1' || level === 'h2' || level === 'h3';

	const Tag = level;
	const alignSpec = ALIGN_CLASSES[align];
	const isGradient = variant === 'gradient';
	const anim = resolveXernerxAnimation(animate, { isGradient, defaultNonGradient: 'enter', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });

	const gradientStyle: React.CSSProperties | undefined = isGradient
		? {
				backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)',
				WebkitBackgroundClip: 'text',
				WebkitTextFillColor: 'transparent',
			}
		: undefined;
	const resolvedStyle = {
		...(useDisplayFont ? { fontFamily: 'var(--font-fredoka)' } : undefined),
		...gradientStyle,
		...style,
	};

	const handleCopyAnchor = () => {
		if (!id || typeof window === 'undefined') return;
		const url = `${window.location.origin}${window.location.pathname}#${id}`;
		void navigator.clipboard?.writeText(url);
		setCopied(true);
		toast({ type: 'success', title: 'Section link copied' });
		setTimeout(() => setCopied(false), 1800);
	};

	const headingEl = (
		<Tag
			id={id}
			data-animate={anim.mode ?? undefined}
			data-glow={anim.glowMode ?? undefined}
			style={resolvedStyle}
			className={`leading-tight ${HEADING_SIZES[size]} ${HEADING_VARIANTS[variant]} ${anim.className} ${truncate ? 'truncate' : ''} ${
				!eyebrow && !subtitle && !icon && !badge && !(anchor && id) ? className : ''
			}`.trim()}
			{...props}>
			{children}
		</Tag>
	);

	if (!eyebrow && !subtitle && !icon && !badge && !(anchor && id)) {
		return headingEl;
	}

	return (
		<div className={`group/heading flex flex-col gap-1 ${alignSpec.wrap} ${className}`.trim()}>
			{eyebrow && (
				<span data-skeleton="text" className="w-fit text-[0.6875rem] font-bold uppercase tracking-widest text-(--accent)">
					{eyebrow}
				</span>
			)}
			<div className={`flex flex-wrap items-center gap-2 ${alignSpec.row} ${truncate ? 'w-full min-w-0 flex-nowrap' : ''}`}>
				{icon && (
					<span data-skeleton="hide" className="inline-flex shrink-0 items-center text-(--accent)">
						{icon}
					</span>
				)}
				{headingEl}
				{badge && <span className="inline-flex shrink-0 items-center">{badge}</span>}
				{anchor && id && (
					<button
						type="button"
						aria-label={`Copy link to ${typeof children === 'string' ? children : id}`}
						onClick={handleCopyAnchor}
						className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-(--text-muted) opacity-0 transition-all hover:bg-(--border)/12 hover:text-(--accent) focus-visible:opacity-100 group-hover/heading:opacity-100">
						{copied ? <Check className="h-3.5 w-3.5 text-(--accent-green)" /> : <Link2 className="h-3.5 w-3.5" />}
					</button>
				)}
			</div>
			{subtitle && <p className="max-w-2xl text-xs leading-relaxed text-(--text-muted) sm:text-sm">{subtitle}</p>}
		</div>
	);
}
