/** @format */

'use client';

import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { ShortcutKeycap, useSafeLocale, useSafeTheme, useSafeToast, type ShortcutScope, type XernerxGlow } from '@xernerx/react-providers';
import { FieldLayout, type LabelPosition } from './FieldLabel';
import { Spinner } from './Spinner';
import { resolveAccentOverride, type AccentProp } from './accent';
import { resolveXernerxAnimation, type XernerxAnimation } from './animation';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'link' | 'copy' | 'unstyled';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon-xs' | 'icon-sm' | 'icon';
export type ButtonShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type ButtonFocusRing = 'offset' | 'inset' | 'none';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	shape?: ButtonShape;
	/** Hide the outer fill/border at rest while preserving the variant's semantic color and hover tint */
	ghost?: boolean;
	/** Local accent override: semantic keyword (`'primary'`, `'success'`, ...) OR 1–5 space-separated CSS colors (`"#10b981"`, `"#8b7cf6 #ec4899 #f59e0b"`) */
	accent?: AccentProp;
	/** Render button surface with the theme's var(--accent-gradient) (or gradient text when ghost=true) */
	gradient?: boolean;
	/** Animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`). Defaults to `'linear'` when `gradient` is set, `'glow'` otherwise. */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` and `animate`. */
	glow?: boolean | XernerxGlow;
	/** Composable border visibility: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean (`true` = `'always'`, `false` = `'none'`). */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Render inline inside running prose (removes fixed button height/padding and omits the in-page arrow while keeping target="_blank" external icon) */
	inline?: boolean;
	/** When set, renders an anchor (<a>) element with full button styling */
	href?: string;
	target?: React.HTMLAttributeAnchorTarget;
	rel?: string;
	/** Automatically append an ArrowUpRight (target="_blank") or ArrowRight (in-page) suffix icon. Defaults to true when variant="link" */
	linkIcon?: boolean;
	/** Text to copy to clipboard when clicked (also falls back to string `value` or string `children` on variant="copy") */
	copyValue?: string;
	/** Temporary label rendered for 2s after copying */
	copiedLabel?: React.ReactNode;
	/** Optional success toast title triggered on copy */
	toastTitle?: string;
	/** Optional success toast description triggered on copy */
	toastDescription?: string;
	/** Show the Copy / Check suffix icon. Defaults to true when variant="copy" */
	copyIcon?: boolean;
	isLoading?: boolean;
	loading?: boolean;
	/** Optional external label rendered around the button */
	label?: React.ReactNode;
	/** Placement of the optional label relative to the button (default 'top') */
	labelPosition?: LabelPosition;
	/** Optional keyboard shortcut combo (e.g. `'Alt + A'` or `'Ctrl + /'`); pops up a corner keycap badge directly on this button when the user holds the matching modifier */
	shortcut?: string;
	/** Optional scope for `shortcut` (`'universal'` auto-mirrors `Ctrl` to `Alt` when `altMirror` is enabled) */
	shortcutScope?: ShortcutScope;
	/** Highlight button with a red error ring (also flashes automatically when a type="submit" button's parent form fails client-side validation) */
	error?: boolean;
	/** Keyboard focus ring placement: `'offset'` (default), `'inset'` (for scroll frames/tables/sidebars), or `'none'` (parent draws focus). */
	focusRing?: ButtonFocusRing;
	asChild?: boolean;
}

const BASE_BUTTON_STYLES =
	'group inline-flex items-center justify-center font-semibold transition-all cursor-pointer active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

const UNSTYLED_BASE_STYLES = 'cursor-pointer disabled:pointer-events-none disabled:opacity-50';

const FOCUS_RING_CLASSES: Record<ButtonFocusRing, string> = {
	offset: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2 focus-visible:ring-offset-(--background)',
	inset: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent)',
	none: 'focus-visible:outline-none',
};

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
	primary:
		'bg-(--accent) text-(--accent-contrast) border border-(--border)/15 shadow-[0_0.25rem_1rem_color-mix(in_srgb,var(--accent)_25%,transparent)] hover:bg-(--hover-accent) hover:shadow-[0_0_0.9375rem_color-mix(in_srgb,var(--accent-readable,var(--accent))_40%,transparent)]',
	secondary: 'border border-(--border)/12 bg-(--foreground)/30 text-(--text) shadow-xs hover:bg-(--foreground)/50 hover:border-(--accent)/45',
	outline: 'border border-(--border)/25 bg-transparent text-(--text) hover:bg-(--border)/10 hover:border-(--accent)/45',
	danger: 'bg-(--accent-red)/12 text-(--accent-red) border border-(--accent-red)/25 hover:bg-(--accent-red)/22 shadow-xs',
	link: 'border border-transparent bg-transparent text-(--accent) underline-offset-4 hover:underline',
	copy: 'border border-(--border)/12 bg-(--background)/65 text-(--text-muted) font-mono shadow-xs hover:bg-(--background) hover:border-(--accent)/35 hover:text-(--text)',
	unstyled: '',
};

const BUTTON_GHOST_VARIANTS: Record<ButtonVariant, string> = {
	primary: 'border border-transparent bg-transparent text-(--accent) hover:bg-(--accent)/12',
	secondary: 'border border-transparent bg-transparent text-(--text-muted) hover:bg-(--border)/10 hover:text-(--text)',
	outline: 'border border-transparent bg-transparent text-(--text) hover:bg-(--border)/10',
	danger: 'border border-transparent bg-transparent text-(--accent-red) hover:bg-(--accent-red)/12',
	link: 'border border-transparent bg-transparent text-(--text-muted) underline-offset-4 hover:text-(--accent) hover:underline',
	copy: 'border border-transparent bg-transparent text-(--text-muted) font-mono hover:bg-(--border)/10 hover:text-(--text)',
	unstyled: '',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
	xs: 'h-6 px-2 text-[0.6875rem] gap-1',
	sm: 'h-8 px-3 text-xs gap-1.5',
	md: 'h-10 px-4 text-sm gap-2',
	lg: 'h-12 px-6 text-base gap-2.5',
	'icon-xs': 'h-5 w-5 shrink-0',
	'icon-sm': 'h-7 w-7 shrink-0',
	icon: 'h-10 w-10 shrink-0',
};

const BUTTON_SHAPES: Record<ButtonShape, Record<ButtonSize, string>> = {
	square: {
		xs: 'rounded-none',
		sm: 'rounded-none',
		md: 'rounded-none',
		lg: 'rounded-none',
		'icon-xs': 'rounded-none',
		'icon-sm': 'rounded-none',
		icon: 'rounded-none',
	},
	sharp: {
		xs: 'rounded-[0.0625rem]',
		sm: 'rounded-[0.0625rem]',
		md: 'rounded-[0.125rem]',
		lg: 'rounded-[0.125rem]',
		'icon-xs': 'rounded-[0.0625rem]',
		'icon-sm': 'rounded-[0.0625rem]',
		icon: 'rounded-[0.125rem]',
	},
	soft: {
		xs: 'rounded-[0.25rem]',
		sm: 'rounded-[0.25rem]',
		md: 'rounded-[0.375rem]',
		lg: 'rounded-[0.5rem]',
		'icon-xs': 'rounded-[0.25rem]',
		'icon-sm': 'rounded-[0.25rem]',
		icon: 'rounded-[0.375rem]',
	},
	bevel: {
		xs: 'rounded-[0.3125rem] [corner-shape:bevel]',
		sm: 'rounded-[0.375rem] [corner-shape:bevel]',
		md: 'rounded-[0.5rem] [corner-shape:bevel]',
		lg: 'rounded-[0.625rem] [corner-shape:bevel]',
		'icon-xs': 'rounded-[0.25rem] [corner-shape:bevel]',
		'icon-sm': 'rounded-[0.3125rem] [corner-shape:bevel]',
		icon: 'rounded-[0.5rem] [corner-shape:bevel]',
	},
	chamfer: {
		xs: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]',
		sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
		md: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
		lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]',
		'icon-xs': 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]',
		'icon-sm': 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]',
		icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
	},
	rounded: {
		xs: 'rounded-md',
		sm: 'rounded-lg',
		md: 'rounded-xl',
		lg: 'rounded-2xl',
		'icon-xs': 'rounded-md',
		'icon-sm': 'rounded-lg',
		icon: 'rounded-xl',
	},
	deep: {
		xs: 'rounded-[0.625rem]',
		sm: 'rounded-[0.75rem]',
		md: 'rounded-[1rem]',
		lg: 'rounded-[1.25rem]',
		'icon-xs': 'rounded-[0.375rem]',
		'icon-sm': 'rounded-[0.5rem]',
		icon: 'rounded-[1rem]',
	},
	squircle: {
		xs: 'rounded-[0.5rem] [corner-shape:squircle]',
		sm: 'rounded-[0.6875rem] [corner-shape:squircle]',
		md: 'rounded-[0.9375rem] [corner-shape:squircle]',
		lg: 'rounded-[1.25rem] [corner-shape:squircle]',
		'icon-xs': 'rounded-[0.375rem] [corner-shape:squircle]',
		'icon-sm': 'rounded-[0.5rem] [corner-shape:squircle]',
		icon: 'rounded-[0.9375rem] [corner-shape:squircle]',
	},
	pill: {
		xs: 'rounded-full',
		sm: 'rounded-full',
		md: 'rounded-full',
		lg: 'rounded-full',
		'icon-xs': 'rounded-full',
		'icon-sm': 'rounded-full',
		icon: 'rounded-full',
	},
};

const ICON_DENSITY_SIZES: Record<'sm' | 'md' | 'lg', string> = {
	sm: 'h-8 w-8 shrink-0',
	md: 'h-10 w-10 shrink-0',
	lg: 'h-12 w-12 shrink-0',
};

const ICON_DENSITY_SHAPES: Record<ButtonShape, Record<'sm' | 'md' | 'lg', string>> = {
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

const INLINE_BUTTON_SIZE = 'h-auto p-0 gap-1 align-baseline font-medium rounded-sm active:scale-100';

export function getButtonClasses({
	variant = 'primary',
	size = 'md',
	shape = 'squircle',
	ghost = false,
	inline = false,
	focusRing = 'offset',
	iconScale,
	className = '',
}: { variant?: ButtonVariant; size?: ButtonSize; shape?: ButtonShape; ghost?: boolean; inline?: boolean; focusRing?: ButtonFocusRing; iconScale?: 'sm' | 'md' | 'lg'; className?: string } = {}): string {
	const safeVariant: ButtonVariant = variant && variant in BUTTON_VARIANTS ? variant : 'primary';
	const safeSize: ButtonSize = size && size in BUTTON_SIZES ? size : 'md';
	const safeShape: ButtonShape = shape && shape in BUTTON_SHAPES ? shape : 'squircle';
	const safeFocusRing: ButtonFocusRing = focusRing && focusRing in FOCUS_RING_CLASSES ? focusRing : 'offset';
	if (safeVariant === 'unstyled') {
		return `${UNSTYLED_BASE_STYLES} ${FOCUS_RING_CLASSES[safeFocusRing]} ${className}`.trim();
	}
	const safeIconScale = iconScale && iconScale in ICON_DENSITY_SIZES ? iconScale : undefined;
	const variantClasses = ghost ? BUTTON_GHOST_VARIANTS[safeVariant] : BUTTON_VARIANTS[safeVariant];
	const sizingClasses = inline
		? INLINE_BUTTON_SIZE
		: safeSize === 'icon' && safeIconScale
			? `${ICON_DENSITY_SIZES[safeIconScale]} ${ICON_DENSITY_SHAPES[safeShape][safeIconScale]}`
			: `${BUTTON_SIZES[safeSize]} ${BUTTON_SHAPES[safeShape][safeSize]}`;
	return `${BASE_BUTTON_STYLES} ${FOCUS_RING_CLASSES[safeFocusRing]} ${variantClasses} ${sizingClasses} ${className}`.trim();
}

function renderLinkSuffix(isNewTab: boolean, size: ButtonSize, inline: boolean) {
	const iconSize = inline ? 12 : size === 'lg' ? 16 : size === 'sm' ? 13 : 14;
	return isNewTab ? (
		<ArrowUpRight size={iconSize} aria-hidden="true" className="shrink-0 opacity-75 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
	) : (
		<ArrowRight size={iconSize} aria-hidden="true" className="shrink-0 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
	);
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
	(
		{
			className = '',
			variant = 'primary',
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
			href,
			target,
			rel,
			linkIcon,
			copyValue,
			copiedLabel,
			toastTitle,
			toastDescription,
			copyIcon,
			isLoading = false,
			loading = false,
			label,
			labelPosition = 'top',
			shortcut,
			shortcutScope,
			error = false,
			focusRing = 'offset',
			asChild = false,
			disabled,
			type = 'button',
			value,
			onClick,
			children,
			...props
		},
		ref
	) => {
		const generatedId = useId();
		const controlId = props.id ?? (label !== undefined ? generatedId : undefined);
		const { t } = useSafeLocale();
		const { toast } = useSafeToast();
		const { controlSize, shape: themeShape, animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
		const safeVariant: ButtonVariant = variant && variant in BUTTON_VARIANTS ? variant : 'primary';
		const resolvedShapeInput = explicitShape ?? themeShape;
		const safeShape: ButtonShape = resolvedShapeInput && resolvedShapeInput in BUTTON_SHAPES ? resolvedShapeInput : 'squircle';
		const effectiveGradient = Boolean(gradient && gradientsEnabled);
		const size: ButtonSize = explicitSize && explicitSize in BUTTON_SIZES ? explicitSize : controlSize;
		const [copied, setCopied] = useState(false);
		const [submitFlash, setSubmitFlash] = useState(false);
		const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
		const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

		useEffect(() => {
			return () => {
				if (timerRef.current) clearTimeout(timerRef.current);
				if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
			};
		}, []);

		const activeLoading = isLoading || loading;
		const showErrorRing = Boolean(error || submitFlash);
		const accentOverride = resolveAccentOverride(accent);
		const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });
		const resolvedBorder = resolveXernerxBorder(border, borderVariant);
		const isTextFlow = Boolean(effectiveGradient && ghost && anim.backgroundImage);
		const gradientClasses = effectiveGradient
			? ghost
				? 'border-transparent bg-transparent hover:bg-(--accent)/10'
				: 'border-white/15 text-(--accent-contrast)! shadow-[0_0.25rem_1.125rem_color-mix(in_srgb,var(--accent)_30%,transparent)] hover:brightness-110 hover:shadow-[0_0_1.375rem_color-mix(in_srgb,var(--accent-secondary,var(--accent))_45%,transparent)]'
			: '';
		const gradientStyle: React.CSSProperties | undefined =
			accentOverride.style || (effectiveGradient && !ghost)
				? {
						...accentOverride.style,
						...(effectiveGradient && !ghost ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' } : undefined),
						...props.style,
					}
				: props.style;
		const resolvedClasses = getButtonClasses({
			variant: safeVariant,
			size,
			shape: safeShape,
			ghost,
			inline,
			focusRing,
			iconScale: size === 'icon' ? controlSize : undefined,
			className: `${shortcut ? `gap-0! ${size === 'icon' ? 'w-auto! min-w-10 px-2.5' : ''}` : ''} ${gradientClasses} ${!isTextFlow ? anim.className : anim.glowClassName} ${resolvedBorder.className} ${showErrorRing ? 'border-(--accent-red)/75! ring-2 ring-(--accent-red)/35!' : ''} ${className}`.trim(),
		});

		const resolvedCopyText =
			copyValue ?? (safeVariant === 'copy' ? (typeof value === 'string' ? value : typeof children === 'string' ? children : undefined) : undefined);
		const isCopyAction = safeVariant === 'copy' || copyValue !== undefined;
		const showCopyIcon = copyIcon !== undefined ? copyIcon : isCopyAction;
		const copyIconSize = inline || size === 'xs' || size === 'icon-xs' ? 12 : size === 'lg' ? 16 : size === 'sm' || size === 'icon-sm' ? 13 : 15;

		const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
			if (type === 'submit' && !props.formNoValidate) {
				const form = e.currentTarget.form;
				if (form && !form.noValidate && !form.checkValidity()) {
					setSubmitFlash(true);
					if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
					submitTimerRef.current = setTimeout(() => setSubmitFlash(false), 1800);
					const firstInvalid = form.querySelector<HTMLElement>('[aria-invalid="true"], :invalid');
					firstInvalid?.focus();
				}
			}
			if (isCopyAction && resolvedCopyText) {
				e.stopPropagation();
				void navigator.clipboard?.writeText(resolvedCopyText);
				setCopied(true);
				if (toastTitle) {
					toast({
						type: 'success',
						title: toastTitle,
						description: toastDescription,
					});
				}
				if (timerRef.current) clearTimeout(timerRef.current);
				timerRef.current = setTimeout(() => setCopied(false), 2000);
			}
			onClick?.(e);
		};

		const resolveLinkIcon = (resolvedTarget?: string) => {
			if (size === 'icon' || showCopyIcon) return null;
			const isNewTab = resolvedTarget === '_blank';
			const shouldShow = linkIcon !== undefined ? linkIcon : safeVariant === 'link' && (!inline || isNewTab);
			return shouldShow ? renderLinkSuffix(isNewTab, size, inline) : null;
		};

		const copySuffix = showCopyIcon ? (
			copied ? (
				<Check size={copyIconSize} aria-hidden="true" className="shrink-0 text-(--accent-green)" />
			) : (
				<Copy size={copyIconSize} aria-hidden="true" className="shrink-0 opacity-80 transition-opacity group-hover:opacity-100" />
			)
		) : null;

		const displayChildren = copied && copiedLabel ? copiedLabel : children;
		const renderedLabel =
			effectiveGradient && ghost ? (
				<span
					className={`inline-block bg-clip-text text-transparent ${isTextFlow ? anim.motionClassName : ''}`.trim()}
					style={{
						backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)',
						WebkitBackgroundClip: 'text',
						WebkitTextFillColor: 'transparent',
					}}>
					{displayChildren}
				</span>
			) : (
				displayChildren
			);

		const wrapLabel = (node: React.ReactNode) => {
			if (label === undefined) return node;
			return (
				<FieldLayout label={label} labelPosition={labelPosition} defaultLabelPosition="top" htmlFor={controlId} invalid={showErrorRing} inline={inline} fullWidth={false}>
					{node}
				</FieldLayout>
			);
		};

		if (asChild && React.isValidElement(children)) {
			const child = children as React.ReactElement<{
				id?: string;
				className?: string;
				style?: React.CSSProperties;
				target?: string;
				'data-animate'?: string;
				'data-glow'?: string;
				'data-border'?: string;
				'data-border-variant'?: string;
				children?: React.ReactNode;
			}>;
			const suffix = resolveLinkIcon(target ?? child.props.target);
			return wrapLabel(
				React.cloneElement(
					child,
					{
						...(props as Record<string, unknown>),
						id: controlId,
						'data-animate': anim.mode ?? undefined,
						'data-glow': anim.glowMode ?? undefined,
						'data-border': resolvedBorder.mode ?? undefined,
						'data-border-variant': resolvedBorder.mode ? resolvedBorder.variant : undefined,
						style: gradientStyle ? { ...gradientStyle, ...child.props.style } : child.props.style,
						className: `${resolvedClasses} ${child.props.className || ''}`.trim(),
					},
					suffix ? (
						<>
							{child.props.children}
							{suffix}
						</>
					) : (
						child.props.children
					)
				)
			);
		}

		const suffix = copySuffix ?? resolveLinkIcon(target);
		const shortcutKeycap = shortcut ? <ShortcutKeycap shortcut={shortcut} scope={shortcutScope} /> : null;
		const innerGapClass = size === 'lg' ? 'gap-2.5' : size === 'xs' ? 'gap-1' : size === 'sm' ? 'gap-1.5' : 'gap-2';
		const buttonInner = (
			<>
				{activeLoading && <Spinner size={size === 'xs' || size === 'sm' || size === 'icon-xs' || size === 'icon-sm' ? 'xs' : 'sm'} accent="current" aria-hidden="true" />}
				{renderedLabel}
				{suffix}
			</>
		);
		const renderedBody = shortcut ? (
			<>
				<span className={`inline-flex items-center justify-center ${innerGapClass}`}>{buttonInner}</span>
				{shortcutKeycap}
			</>
		) : (
			buttonInner
		);

		if (href) {
			const isDisabled = Boolean(disabled || activeLoading);
			const resolvedRel = rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined);
			return wrapLabel(
				<a
					ref={ref as React.Ref<HTMLAnchorElement>}
					id={controlId}
					href={isDisabled ? undefined : href}
					target={target}
					rel={resolvedRel}
					aria-disabled={isDisabled || undefined}
					data-animate={anim.mode ?? undefined}
					data-glow={anim.glowMode ?? undefined}
					data-border={resolvedBorder.mode ?? undefined}
					data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
					tabIndex={isDisabled ? -1 : props.tabIndex}
					className={`${resolvedClasses} ${isDisabled ? 'pointer-events-none opacity-50' : ''}`.trim()}
					{...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
					style={gradientStyle}>
					{renderedBody}
				</a>
			);
		}

		const resolvedAriaLabel = props['aria-label'] ?? (isCopyAction && !children ? t('common.copy') : undefined);

		return wrapLabel(
			<button
				ref={ref as React.Ref<HTMLButtonElement>}
				id={controlId}
				type={type}
				value={value}
				disabled={disabled || activeLoading}
				aria-label={resolvedAriaLabel}
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				data-border={resolvedBorder.mode ?? undefined}
				data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
				onClick={handleClick}
				className={resolvedClasses}
				{...props}
				style={gradientStyle}>
				{renderedBody}
			</button>
		);
	}
);

Button.displayName = 'Button';
