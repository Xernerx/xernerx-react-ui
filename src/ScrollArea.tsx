/** @format */

'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useSafeTheme } from '@xernerx/react-providers';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';
export type ScrollAreaScrollbar = 'thin' | 'auto' | 'accent' | 'hidden';
export type ScrollAreaVisibility = 'always' | 'hover' | 'scroll' | 'hidden';
export type ScrollAreaSize = 'sm' | 'md' | 'lg';
export type ScrollAreaAccent = 'accent' | 'primary' | 'muted' | 'success' | 'warning' | 'danger';
export type ScrollAreaShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type ScrollAreaHint = 'none' | 'fade' | 'shadow';
export type ScrollAreaGutter = 'auto' | 'stable' | 'both-edges';

export interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
	/** Scroll axis: `'vertical'` (default), `'horizontal'`, or `'both'` */
	orientation?: ScrollAreaOrientation;
	/** Overlay scrollbar visibility: `'always'` (default), `'hover'`, `'scroll'`, or `'hidden'` */
	visibility?: ScrollAreaVisibility;
	/** Overlay scrollbar thumb thickness: `'sm'` (`0.25rem`), `'md'` (`0.375rem`, default), or `'lg'` (`0.5rem`) */
	size?: ScrollAreaSize;
	/** Shorthand scrollbar preset (`'hidden'` hides overlay bars; `'thin'` / `'auto'` / `'accent'` kept as aliases) */
	scrollbar?: ScrollAreaScrollbar;
	/** Overlay thumb accent color: `'accent'` (default, uses `--accent`), `'muted'`, `'success'`, `'warning'`, or `'danger'` */
	accent?: ScrollAreaAccent;
	/** Applies `var(--accent-gradient)` to the overlay scrollbar thumb (default `true`, respects global `--gradient: none`) */
	gradient?: boolean;
	/** Custom CSS color override for the overlay scrollbar thumb (overrides `accent`) */
	color?: string;
	/** Corner geometry for both the container and the overlay scrollbar thumb (`'square' | 'rounded' | 'squircle' | 'pill'`, default `'rounded'`) */
	shape?: ScrollAreaShape;
	/** Edge scrollability affordance hint on the viewport: `'none'` (default), `'fade'` (CSS mask), or `'shadow'` (sticky radial shadow) */
	hint?: ScrollAreaHint;
	/** Kept for API compatibility — overlay scrollbars float over content without causing layout shift */
	gutter?: ScrollAreaGutter;
	/** Prevents scroll chaining to parent containers (`overscroll-behavior: contain`, default `true`) */
	containOverscroll?: boolean;
	/** Custom CSS length for the fade edge size when `hint="fade"` (e.g. `'2.5rem'`) */
	fadeSize?: string;
	/** Optional CSS max-height (e.g. `'20rem'`) */
	maxHeight?: string;
	/** Optional CSS max-width (e.g. `'100%'`) */
	maxWidth?: string;
	/** Extra classes applied directly to the inner scrollable viewport (ideal for inner padding like `'p-3'`) */
	viewportClassName?: string;
	/** Optional inline styles applied directly to the inner scrollable viewport */
	viewportStyle?: React.CSSProperties;
	/** Optional explicit DOM id for the inner scrollable viewport (e.g. `'main-scroll-container'`) */
	viewportId?: string;
	/** Extra classes applied to the inner content wrapper inside the viewport */
	contentClassName?: string;
	/** Which horizontal edge the vertical overlay scrollbar attaches to (`'right'` default, or `'left'`) */
	scrollbarSide?: 'right' | 'left';
	/** Makes the scroll viewport keyboard-focusable (`tabIndex={0}`) for arrow / PageUp / PageDown scrolling (default `true`) */
	focusable?: boolean;
	/** Omit outer/viewport border-radius & corner-shape clipping when mounted inside an already-clipped shell frame (keeps thumb shape) */
	frameless?: boolean;
	/** Remaps vertical mouse-wheel scrolling (`deltaY`) to horizontal scrolling (`scrollLeft`) without requiring Shift. Preserves Shift+Scroll, pinch-zoom, trackpad horizontal swipes, and releases scroll cleanly at the left/right edges. */
	wheelToHorizontal?: boolean;
	/** Composable border visibility around the scroll container: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	ref?: React.Ref<HTMLDivElement>;
}

interface ScrollMetrics {
	hasV: boolean;
	hasH: boolean;
	vThumbPct: number;
	vTopPct: number;
	vProgress: number;
	hThumbPct: number;
	hLeftPct: number;
	hProgress: number;
}

const EMPTY_METRICS: ScrollMetrics = {
	hasV: false,
	hasH: false,
	vThumbPct: 100,
	vTopPct: 0,
	vProgress: 0,
	hThumbPct: 100,
	hLeftPct: 0,
	hProgress: 0,
};

const ORIENTATION_CLASSES: Record<ScrollAreaOrientation, string> = {
	vertical: 'overflow-y-auto overflow-x-hidden',
	horizontal: 'overflow-x-auto overflow-y-hidden',
	both: 'overflow-auto',
};

const CONTAINER_SHAPES: Record<ScrollAreaShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[0.875rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.5rem]',
	squircle: 'rounded-[1.25rem] [corner-shape:squircle]',
	pill: 'rounded-[1.75rem]',
};

const THUMB_SHAPES: Record<ScrollAreaShape, string> = {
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

const SIZE_SPECS: Record<ScrollAreaSize, { vTrack: string; vThumb: string; hTrack: string; hThumb: string }> = {
	sm: { vTrack: 'w-2.5', vThumb: 'w-1 group-hover/bar:w-1.5', hTrack: 'h-2.5', hThumb: 'h-1 group-hover/bar:h-1.5' },
	md: { vTrack: 'w-3', vThumb: 'w-1.5 group-hover/bar:w-2', hTrack: 'h-3', hThumb: 'h-1.5 group-hover/bar:h-2' },
	lg: { vTrack: 'w-3.5', vThumb: 'w-2 group-hover/bar:w-2.5', hTrack: 'h-3.5', hThumb: 'h-2 group-hover/bar:h-2.5' },
};

const ACCENT_BG: Record<Exclude<ScrollAreaAccent, 'primary'>, string> = {
	accent: 'bg-(--accent)',
	muted: 'bg-(--border)/65',
	success: 'bg-(--accent-green)',
	warning: 'bg-(--accent-orange)',
	danger: 'bg-(--accent-red)',
};

function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>): React.RefCallback<T> {
	return (node) => {
		for (const ref of refs) {
			if (!ref) continue;
			if (typeof ref === 'function') {
				ref(node);
			} else {
				(ref as React.MutableRefObject<T | null>).current = node;
			}
		}
	};
}

export function ScrollArea({
	orientation = 'vertical',
	visibility: explicitVisibility,
	size: explicitSize,
	scrollbar,
	accent = 'accent',
	gradient = true,
	color,
	shape: explicitShape,
	hint = 'none',
	gutter: _gutter,
	containOverscroll = true,
	fadeSize,
	maxHeight,
	maxWidth,
	viewportClassName = '',
	viewportStyle: extraViewportStyle,
	viewportId: explicitViewportId,
	contentClassName = '',
	scrollbarSide = 'right',
	focusable = true,
	frameless = false,
	wheelToHorizontal = false,
	border,
	borderVariant,
	tabIndex,
	className = '',
	style,
	children,
	ref,
	'aria-label': ariaLabel,
	'aria-labelledby': ariaLabelledBy,
	...props
}: ScrollAreaProps) {
	const generatedViewportId = useId();
	const viewportId = explicitViewportId ?? generatedViewportId;
	const viewportRef = useRef<HTMLDivElement | null>(null);
	const contentRef = useRef<HTMLDivElement | null>(null);
	const vTrackRef = useRef<HTMLDivElement | null>(null);
	const hTrackRef = useRef<HTMLDivElement | null>(null);
	const vThumbRef = useRef<HTMLDivElement | null>(null);
	const hThumbRef = useRef<HTMLDivElement | null>(null);
	const isScrollingRef = useRef(false);
	const scrollPosRef = useRef({ vTopPct: 0, vProgress: 0, hLeftPct: 0, hProgress: 0 });
	const scrollIdleTimerRef = useRef<number | null>(null);

	const [metrics, setMetrics] = useState<ScrollMetrics>(EMPTY_METRICS);
	const [isHovered, setIsHovered] = useState(false);
	const [isTrackHovered, setIsTrackHovered] = useState(false);
	const [isScrolling, setIsScrolling] = useState(false);
	const [draggingAxis, setDraggingAxis] = useState<'vertical' | 'horizontal' | null>(null);

	const { shape: themeShape, gradientsEnabled } = useSafeTheme();
	const resolvedShapeInput = explicitShape ?? themeShape;
	const resolvedShape: ScrollAreaShape = resolvedShapeInput in CONTAINER_SHAPES ? resolvedShapeInput : 'squircle';
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const resolvedAccent: Exclude<ScrollAreaAccent, 'primary'> = accent === 'primary' ? 'accent' : accent in ACCENT_BG ? (accent as Exclude<ScrollAreaAccent, 'primary'>) : 'accent';
	const resolvedVisibility: ScrollAreaVisibility = explicitVisibility ?? (scrollbar === 'hidden' ? 'hidden' : 'always');
	const resolvedSize: ScrollAreaSize = explicitSize ?? (scrollbar === 'thin' ? 'sm' : 'md');
	const sizeSpec = SIZE_SPECS[resolvedSize];

	const canScrollV = orientation === 'vertical' || orientation === 'both';
	const canScrollH = orientation === 'horizontal' || orientation === 'both';

	const measure = useCallback(() => {
		const vp = viewportRef.current;
		if (!vp) return;

		const maxV = Math.max(0, vp.scrollHeight - vp.clientHeight);
		const maxH = Math.max(0, vp.scrollWidth - vp.clientWidth);
		const hasV = canScrollV && maxV > 1;
		const hasH = canScrollH && maxH > 1;

		const vThumbPct = hasV ? Math.max(12, Math.min(100, (vp.clientHeight / Math.max(1, vp.scrollHeight)) * 100)) : 100;
		const vProgress = hasV ? Math.min(1, Math.max(0, vp.scrollTop / maxV)) : 0;
		const vTopPct = (100 - vThumbPct) * vProgress;

		const hThumbPct = hasH ? Math.max(12, Math.min(100, (vp.clientWidth / Math.max(1, vp.scrollWidth)) * 100)) : 100;
		const hProgress = hasH ? Math.min(1, Math.max(0, vp.scrollLeft / maxH)) : 0;
		const hLeftPct = (100 - hThumbPct) * hProgress;

		scrollPosRef.current = { vTopPct, vProgress, hLeftPct, hProgress };

		// Update thumb positions & ARIA values directly on the DOM so scrolling causes zero React re-renders
		if (vThumbRef.current) {
			vThumbRef.current.style.top = `${vTopPct}%`;
			vThumbRef.current.style.height = `${vThumbPct}%`;
		}
		if (vTrackRef.current) {
			vTrackRef.current.setAttribute('aria-valuenow', String(Math.round(vProgress * 100)));
		}
		if (hThumbRef.current) {
			hThumbRef.current.style.left = `${hLeftPct}%`;
			hThumbRef.current.style.width = `${hThumbPct}%`;
		}
		if (hTrackRef.current) {
			hTrackRef.current.setAttribute('aria-valuenow', String(Math.round(hProgress * 100)));
		}

		setMetrics((prev) => {
			if (
				prev.hasV === hasV &&
				prev.hasH === hasH &&
				Math.abs(prev.vThumbPct - vThumbPct) < 0.05 &&
				Math.abs(prev.hThumbPct - hThumbPct) < 0.05
			) {
				return prev;
			}
			return { hasV, hasH, vThumbPct, vTopPct, vProgress, hThumbPct, hLeftPct, hProgress };
		});

		// Progressive fallback data attributes for edge hints when native scroll-driven / scroll-state CSS isn't available
		if (hint !== 'none') {
			const supportsScrollTimeline = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline', 'scroll()');
			const supportsScrollState = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('container-type', 'scroll-state');
			const needsJsFallback = hint === 'fade' ? !supportsScrollTimeline : !supportsScrollState && !supportsScrollTimeline;
			if (needsJsFallback) {
				if (orientation === 'horizontal') {
					vp.dataset.moreStart = vp.scrollLeft > 1 ? 'true' : 'false';
					vp.dataset.moreEnd = maxH > 1 && vp.scrollLeft < maxH - 1 ? 'true' : 'false';
				} else {
					vp.dataset.moreStart = vp.scrollTop > 1 ? 'true' : 'false';
					vp.dataset.moreEnd = maxV > 1 && vp.scrollTop < maxV - 1 ? 'true' : 'false';
				}
			}
		}
	}, [canScrollH, canScrollV, hint, orientation]);

	useEffect(() => {
		const vp = viewportRef.current;
		if (!vp) return;

		let rafId: number | null = null;
		let rafPending = false;
		const scheduleMeasure = () => {
			if (rafPending) return;
			if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
				rafPending = true;
				rafId = window.requestAnimationFrame(() => {
					rafPending = false;
					rafId = null;
					measure();
				});
			} else {
				measure();
			}
		};

		const onScroll = () => {
			scheduleMeasure();
			if (resolvedVisibility === 'scroll' || resolvedVisibility === 'hover') {
				if (!isScrollingRef.current) {
					isScrollingRef.current = true;
					setIsScrolling(true);
				}
				if (scrollIdleTimerRef.current !== null) window.clearTimeout(scrollIdleTimerRef.current);
				scrollIdleTimerRef.current = window.setTimeout(() => {
					isScrollingRef.current = false;
					setIsScrolling(false);
					scrollIdleTimerRef.current = null;
				}, 800);
			}
		};

		measure();
		vp.addEventListener('scroll', onScroll, { passive: true });

		let ro: ResizeObserver | null = null;
		if (typeof ResizeObserver !== 'undefined') {
			ro = new ResizeObserver(scheduleMeasure);
			ro.observe(vp);
			if (contentRef.current) ro.observe(contentRef.current);
		}

		return () => {
			vp.removeEventListener('scroll', onScroll);
			ro?.disconnect();
			if (rafId !== null && typeof window !== 'undefined') window.cancelAnimationFrame(rafId);
			if (scrollIdleTimerRef.current !== null && typeof window !== 'undefined') window.clearTimeout(scrollIdleTimerRef.current);
			isScrollingRef.current = false;
		};
	}, [measure, resolvedVisibility]);

	useEffect(() => {
		if (!wheelToHorizontal || !canScrollH) return;
		const vp = viewportRef.current;
		if (!vp) return;

		const onWheel = (e: WheelEvent) => {
			if (e.ctrlKey || e.metaKey || e.shiftKey) return;
			if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;

			const maxH = Math.max(0, vp.scrollWidth - vp.clientWidth);
			if (maxH <= 1) return;

			const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vp.clientWidth : 1;
			const delta = e.deltaY * factor;
			const atStart = vp.scrollLeft <= 1 && delta < 0;
			const atEnd = vp.scrollLeft >= maxH - 1 && delta > 0;
			if (atStart || atEnd) return;

			e.preventDefault();
			vp.scrollLeft = Math.min(maxH, Math.max(0, vp.scrollLeft + delta));
			measure();
		};

		vp.addEventListener('wheel', onWheel, { passive: false });
		return () => vp.removeEventListener('wheel', onWheel);
	}, [canScrollH, measure, wheelToHorizontal]);

	const handleThumbPointerDown = (axis: 'vertical' | 'horizontal') => (e: React.PointerEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();

		const vp = viewportRef.current;
		const track = axis === 'vertical' ? vTrackRef.current : hTrackRef.current;
		if (!vp || !track) return;

		const thumbEl = e.currentTarget;
		const pointerId = e.pointerId;
		try {
			thumbEl.setPointerCapture(pointerId);
		} catch {}

		const startPointer = axis === 'vertical' ? e.clientY : e.clientX;
		const startScroll = axis === 'vertical' ? vp.scrollTop : vp.scrollLeft;
		const trackRect = track.getBoundingClientRect();
		const trackSize = axis === 'vertical' ? trackRect.height : trackRect.width;
		const thumbPct = axis === 'vertical' ? metrics.vThumbPct : metrics.hThumbPct;
		const thumbSize = (trackSize * thumbPct) / 100;
		const travel = Math.max(1, trackSize - thumbSize);
		const maxScroll = axis === 'vertical' ? Math.max(0, vp.scrollHeight - vp.clientHeight) : Math.max(0, vp.scrollWidth - vp.clientWidth);

		setDraggingAxis(axis);

		const onMove = (moveEvent: PointerEvent) => {
			const currentPointer = axis === 'vertical' ? moveEvent.clientY : moveEvent.clientX;
			const deltaRatio = (currentPointer - startPointer) / travel;
			const nextScroll = Math.min(maxScroll, Math.max(0, startScroll + deltaRatio * maxScroll));
			if (axis === 'vertical') {
				vp.scrollTop = nextScroll;
			} else {
				vp.scrollLeft = nextScroll;
			}
			measure();
		};

		const onUp = () => {
			setDraggingAxis(null);
			try {
				thumbEl.releasePointerCapture(pointerId);
			} catch {}
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			window.removeEventListener('pointercancel', onUp);
		};

		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		window.addEventListener('pointercancel', onUp);
	};

	const handleTrackPointerDown = (axis: 'vertical' | 'horizontal') => (e: React.PointerEvent<HTMLDivElement>) => {
		if (e.target !== e.currentTarget) return;
		e.preventDefault();
		const vp = viewportRef.current;
		const track = axis === 'vertical' ? vTrackRef.current : hTrackRef.current;
		if (!vp || !track) return;

		const rect = track.getBoundingClientRect();
		const clickOffset = axis === 'vertical' ? e.clientY - rect.top : e.clientX - rect.left;
		const trackSize = Math.max(1, axis === 'vertical' ? rect.height : rect.width);
		const thumbPct = axis === 'vertical' ? metrics.vThumbPct : metrics.hThumbPct;
		const thumbSize = (trackSize * thumbPct) / 100;
		const ratio = Math.min(1, Math.max(0, (clickOffset - thumbSize / 2) / Math.max(1, trackSize - thumbSize)));

		if (axis === 'vertical') {
			const maxScroll = Math.max(0, vp.scrollHeight - vp.clientHeight);
			vp.scrollTo?.({ top: ratio * maxScroll, behavior: 'smooth' }) ?? (vp.scrollTop = ratio * maxScroll);
		} else {
			const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
			vp.scrollTo?.({ left: ratio * maxScroll, behavior: 'smooth' }) ?? (vp.scrollLeft = ratio * maxScroll);
		}
	};

	const showBars =
		resolvedVisibility !== 'hidden' &&
		(resolvedVisibility === 'always' ||
			draggingAxis !== null ||
			isScrolling ||
			isTrackHovered ||
			(resolvedVisibility === 'hover' && isHovered));

	const thumbColorStyle: React.CSSProperties = color
		? { backgroundColor: color }
		: effectiveGradient
			? { backgroundImage: 'var(--accent-gradient)' }
			: {};

	const thumbAccentClass = color || effectiveGradient ? '' : ACCENT_BG[resolvedAccent];

	const viewportStyle: React.CSSProperties = {
		...(containOverscroll ? { overscrollBehavior: 'contain' } : undefined),
		...(maxHeight ? { maxHeight } : undefined),
		...(maxWidth ? { maxWidth } : undefined),
		...(fadeSize ? { ['--xrx-fade-size' as string]: fadeSize } : undefined),
		...extraViewportStyle,
	};

	const outerStyle: React.CSSProperties = {
		...(maxHeight ? { maxHeight } : undefined),
		...(maxWidth ? { maxWidth } : undefined),
		...style,
	};

	const resolvedTabIndex = tabIndex !== undefined ? tabIndex : focusable ? 0 : undefined;

	const containerShapeClass = frameless ? '' : CONTAINER_SHAPES[resolvedShape];
	const resolvedBorder = resolveXernerxBorder(border, borderVariant, { inside: true });
	const borderWidthClass = resolvedBorder.mode ? 'border border-transparent' : '';

	return (
		<div
			data-xrx-scroll-area=""
			data-orientation={orientation}
			data-visibility={resolvedVisibility}
			data-size={resolvedSize}
			data-accent={resolvedAccent}
			data-shape={resolvedShape}
			data-hint={hint}
			data-gradient={gradient ? 'true' : 'false'}
			data-wheel-horizontal={wheelToHorizontal && canScrollH ? 'true' : undefined}
			data-border={resolvedBorder.mode ?? undefined}
			data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
			onMouseEnter={() => setIsHovered(true)}
			onMouseLeave={() => setIsHovered(false)}
			className={`relative ${frameless ? 'overflow-clip' : 'overflow-hidden'} ${containerShapeClass} ${borderWidthClass} ${resolvedBorder.className} ${className}`.trim()}
			style={outerStyle}
			{...props}>
			<div
				id={viewportId}
				ref={mergeRefs(viewportRef, ref)}
				data-xrx-scroll-viewport=""
				data-orientation={orientation}
				data-hint={hint}
				tabIndex={resolvedTabIndex}
				aria-label={ariaLabel}
				aria-labelledby={ariaLabelledBy}
				className={`xrx-scroll-area no-scrollbar h-full w-full ${ORIENTATION_CLASSES[orientation]} ${containerShapeClass} ${
					focusable ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent)/50' : ''
				} ${viewportClassName}`.trim()}
				style={viewportStyle}>
				<div
					ref={contentRef}
					className={`${orientation === 'horizontal' ? 'w-max min-w-full' : orientation === 'both' ? 'min-w-full' : 'min-w-0'} ${contentClassName}`.trim()}>
					{children}
				</div>
			</div>

			{/* Overlay Vertical Scrollbar */}
			{metrics.hasV && resolvedVisibility !== 'hidden' && (
				<div
					ref={vTrackRef}
					role="scrollbar"
					aria-orientation="vertical"
					aria-controls={viewportId}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(scrollPosRef.current.vProgress * 100)}
					data-xrx-scrollbar="vertical"
					onMouseEnter={() => setIsTrackHovered(true)}
					onMouseLeave={() => setIsTrackHovered(false)}
					onPointerDown={handleTrackPointerDown('vertical')}
					className={`group/bar absolute top-1.5 z-20 flex touch-none select-none justify-center transition-opacity duration-200 ${
						scrollbarSide === 'left' ? 'left-1' : 'right-1'
					} ${metrics.hasH ? 'bottom-4' : 'bottom-1.5'} ${sizeSpec.vTrack} ${THUMB_SHAPES[resolvedShape]} ${
						showBars ? 'opacity-100' : 'opacity-0'
					} hover:bg-(--border)/10`}>
					<div
						ref={vThumbRef}
						data-xrx-scroll-thumb="vertical"
						onPointerDown={handleThumbPointerDown('vertical')}
						className={`absolute cursor-grab transition-[width,opacity] duration-150 active:cursor-grabbing ${sizeSpec.vThumb} ${THUMB_SHAPES[resolvedShape]} ${thumbAccentClass} ${
							draggingAxis === 'vertical' ? 'opacity-100' : 'opacity-75 group-hover/bar:opacity-100'
						}`}
						style={{
							top: `${scrollPosRef.current.vTopPct}%`,
							height: `${metrics.vThumbPct}%`,
							...thumbColorStyle,
						}}
					/>
				</div>
			)}

			{/* Overlay Horizontal Scrollbar */}
			{metrics.hasH && resolvedVisibility !== 'hidden' && (
				<div
					ref={hTrackRef}
					role="scrollbar"
					aria-orientation="horizontal"
					aria-controls={viewportId}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(scrollPosRef.current.hProgress * 100)}
					data-xrx-scrollbar="horizontal"
					onMouseEnter={() => setIsTrackHovered(true)}
					onMouseLeave={() => setIsTrackHovered(false)}
					onPointerDown={handleTrackPointerDown('horizontal')}
					className={`group/bar absolute bottom-1 left-1.5 z-20 flex touch-none select-none items-center transition-opacity duration-200 ${
						metrics.hasV ? 'right-4' : 'right-1.5'
					} ${sizeSpec.hTrack} ${THUMB_SHAPES[resolvedShape]} ${
						showBars ? 'opacity-100' : 'opacity-0'
					} hover:bg-(--border)/10`}>
					<div
						ref={hThumbRef}
						data-xrx-scroll-thumb="horizontal"
						onPointerDown={handleThumbPointerDown('horizontal')}
						className={`absolute cursor-grab transition-[height,opacity] duration-150 active:cursor-grabbing ${sizeSpec.hThumb} ${THUMB_SHAPES[resolvedShape]} ${thumbAccentClass} ${
							draggingAxis === 'horizontal' ? 'opacity-100' : 'opacity-75 group-hover/bar:opacity-100'
						}`}
						style={{
							left: `${scrollPosRef.current.hLeftPct}%`,
							width: `${metrics.hThumbPct}%`,
							...thumbColorStyle,
						}}
					/>
				</div>
			)}
		</div>
	);
}
