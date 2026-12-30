/** @format */

'use client';

import React from 'react';
import { useSafeTheme } from '@xernerx/react-providers';
import { resolveLabelPosition, type LabelPosition } from './FieldLabel';

export type SpinnerVariant = 'ring' | 'dual-ring' | 'orbit' | 'pulse' | 'dots' | 'bars' | 'grid' | 'blocks' | 'sweep';
export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type SpinnerAccent = 'primary' | 'current' | 'muted' | 'success' | 'warning' | 'danger';

export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
	/** Visual animation style (default 'ring') */
	variant?: SpinnerVariant;
	/** Size preset; inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: SpinnerSize;
	/** Semantic accent color (use 'current' inside buttons/badges to inherit text color) */
	accent?: SpinnerAccent;
	/** Optional visible status label (can also be passed as children) */
	label?: React.ReactNode;
	/** Placement of label relative to spinner (default 'suffix') */
	labelPosition?: LabelPosition;
	children?: React.ReactNode;
}

const VALID_VARIANTS: ReadonlySet<string> = new Set(['ring', 'dual-ring', 'orbit', 'pulse', 'dots', 'bars', 'grid', 'blocks', 'sweep']);

const RING_SIZES: Record<SpinnerSize, string> = {
	xs: 'h-3 w-3 border-[0.09375rem]',
	sm: 'h-4 w-4 border-2',
	md: 'h-5 w-5 border-2',
	lg: 'h-7 w-7 border-[0.15625rem]',
	xl: 'h-9 w-9 border-[0.1875rem]',
};

const BOX_SIZES: Record<SpinnerSize, string> = {
	xs: 'h-3 w-3',
	sm: 'h-4 w-4',
	md: 'h-5 w-5',
	lg: 'h-7 w-7',
	xl: 'h-9 w-9',
};

const DUAL_RING_SPECS: Record<SpinnerSize, { outer: string; inner: string }> = {
	xs: { outer: 'h-3 w-3 border-[0.09375rem]', inner: 'inset-[0.1875rem] border-[0.0625rem]' },
	sm: { outer: 'h-4 w-4 border-[0.09375rem]', inner: 'inset-[0.25rem] border-[0.09375rem]' },
	md: { outer: 'h-5 w-5 border-2', inner: 'inset-[0.3125rem] border-[0.09375rem]' },
	lg: { outer: 'h-7 w-7 border-2', inner: 'inset-[0.4375rem] border-2' },
	xl: { outer: 'h-9 w-9 border-[0.15625rem]', inner: 'inset-[0.5625rem] border-2' },
};

const ORBIT_DOT_SIZES: Record<SpinnerSize, string> = {
	xs: 'h-1 w-1 -top-[0.125rem]',
	sm: 'h-1.5 w-1.5 -top-[0.1875rem]',
	md: 'h-1.5 w-1.5 -top-[0.1875rem]',
	lg: 'h-2 w-2 -top-[0.25rem]',
	xl: 'h-2.5 w-2.5 -top-[0.3125rem]',
};

const GRID_SPECS: Record<SpinnerSize, { wrap: string; gap: string }> = {
	xs: { wrap: 'h-3 w-3', gap: 'gap-[0.0625rem]' },
	sm: { wrap: 'h-4 w-4', gap: 'gap-[0.09375rem]' },
	md: { wrap: 'h-5 w-5', gap: 'gap-[0.125rem]' },
	lg: { wrap: 'h-7 w-7', gap: 'gap-[0.15625rem]' },
	xl: { wrap: 'h-9 w-9', gap: 'gap-[0.1875rem]' },
};

const SWEEP_SIZES: Record<SpinnerSize, string> = {
	xs: 'h-0.5 w-6',
	sm: 'h-1 w-8',
	md: 'h-1 w-11',
	lg: 'h-1.5 w-14',
	xl: 'h-1.5 w-18',
};

const GRID_DELAYS = [0, 110, 220, 110, 220, 330, 220, 330, 440];
// Clockwise chase order across 2x2 grid indices: 0 (TL) -> 1 (TR) -> 3 (BR) -> 2 (BL)
const BLOCK_DELAYS = [0, 180, 540, 360];

const DOT_SIZES: Record<SpinnerSize, string> = {
	xs: 'h-1 w-1',
	sm: 'h-1.5 w-1.5',
	md: 'h-2 w-2',
	lg: 'h-2.5 w-2.5',
	xl: 'h-3 w-3',
};

const BAR_SIZES: Record<SpinnerSize, { wrap: string; bar: string }> = {
	xs: { wrap: 'h-3 gap-0.5', bar: 'w-0.5' },
	sm: { wrap: 'h-4 gap-0.5', bar: 'w-[0.15625rem]' },
	md: { wrap: 'h-5 gap-1', bar: 'w-[0.1875rem]' },
	lg: { wrap: 'h-7 gap-1', bar: 'w-1' },
	xl: { wrap: 'h-9 gap-1.5', bar: 'w-1.5' },
};

const LABEL_SIZES: Record<SpinnerSize, string> = {
	xs: 'text-[0.6875rem]',
	sm: 'text-xs',
	md: 'text-sm',
	lg: 'text-base',
	xl: 'text-base',
};

const ACCENT_CLASSES: Record<SpinnerAccent, { text: string; bg: string; ring: string }> = {
	primary: {
		text: 'text-(--accent)',
		bg: 'bg-(--accent)',
		ring: 'border-(--accent)/25 border-t-(--accent)',
	},
	current: {
		text: 'text-current',
		bg: 'bg-current',
		ring: 'border-current/25 border-t-current',
	},
	muted: {
		text: 'text-(--text-muted)',
		bg: 'bg-(--text-muted)',
		ring: 'border-(--border)/25 border-t-(--text-muted)',
	},
	success: {
		text: 'text-(--accent-green)',
		bg: 'bg-(--accent-green)',
		ring: 'border-(--accent-green)/25 border-t-(--accent-green)',
	},
	warning: {
		text: 'text-(--accent-orange)',
		bg: 'bg-(--accent-orange)',
		ring: 'border-(--accent-orange)/25 border-t-(--accent-orange)',
	},
	danger: {
		text: 'text-(--accent-red)',
		bg: 'bg-(--accent-red)',
		ring: 'border-(--accent-red)/25 border-t-(--accent-red)',
	},
};

export function Spinner({
	variant: explicitVariant = 'ring',
	size: explicitSize,
	accent: explicitAccent = 'primary',
	label,
	labelPosition = 'suffix',
	children,
	className = '',
	'aria-label': ariaLabel,
	...props
}: SpinnerProps) {
	const { controlSize } = useSafeTheme();
	const variant: SpinnerVariant = explicitVariant && VALID_VARIANTS.has(explicitVariant) ? explicitVariant : 'ring';
	const size: SpinnerSize = explicitSize && explicitSize in RING_SIZES ? explicitSize : controlSize;
	const accent: SpinnerAccent = explicitAccent && explicitAccent in ACCENT_CLASSES ? explicitAccent : 'primary';

	const resolvedLabel = label ?? children;
	const pos = resolveLabelPosition(labelPosition, 'suffix');
	const isVertical = pos === 'top' || pos === 'under';
	const toneSpec = ACCENT_CLASSES[accent];

	const indicator =
		variant === 'dual-ring' ? (
			<span aria-hidden="true" className={`relative inline-block shrink-0 ${BOX_SIZES[size]}`}>
				<span
					className={`block h-full w-full animate-spin rounded-full border-transparent border-t-current border-r-current ${DUAL_RING_SPECS[size].outer}`}
					style={{ animationDuration: '0.95s' }}
				/>
				<span className={`xrx-spinner-dual-inner absolute rounded-full border-transparent border-b-current border-l-current opacity-65 ${DUAL_RING_SPECS[size].inner}`} />
			</span>
		) : variant === 'orbit' ? (
			<span aria-hidden="true" className={`relative inline-block shrink-0 rounded-full border border-current/25 ${BOX_SIZES[size]}`}>
				<span className="absolute inset-0 animate-spin" style={{ animationDuration: '1.1s' }}>
					<span className={`absolute left-1/2 -translate-x-1/2 rounded-full ${ORBIT_DOT_SIZES[size]} ${toneSpec.bg}`} />
				</span>
			</span>
		) : variant === 'pulse' ? (
			<span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center ${BOX_SIZES[size]}`}>
				<span className="xrx-spinner-pulse-ring absolute inset-0 rounded-full border-2 border-current" />
				<span className="xrx-spinner-pulse-ring absolute inset-0 rounded-full border-2 border-current" style={{ animationDelay: '0.65s' }} />
				<span className={`h-1/4 w-1/4 rounded-full ${toneSpec.bg}`} />
			</span>
		) : variant === 'grid' ? (
			<span aria-hidden="true" className={`inline-grid shrink-0 grid-cols-3 grid-rows-3 ${GRID_SPECS[size].wrap} ${GRID_SPECS[size].gap}`}>
				{GRID_DELAYS.map((delay, i) => (
					<span key={i} className={`xrx-spinner-cell rounded-[0.0625rem] ${toneSpec.bg}`} style={{ animationDelay: `${delay}ms` }} />
				))}
			</span>
		) : variant === 'blocks' ? (
			<span aria-hidden="true" className={`inline-grid shrink-0 grid-cols-2 grid-rows-2 ${GRID_SPECS[size].wrap} ${GRID_SPECS[size].gap}`}>
				{BLOCK_DELAYS.map((delay, i) => (
					<span key={i} className={`xrx-spinner-cell rounded-[0.125rem] ${toneSpec.bg}`} style={{ animationDelay: `${delay}ms`, animationDuration: '0.9s' }} />
				))}
			</span>
		) : variant === 'sweep' ? (
			<span aria-hidden="true" className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-current/20 ${SWEEP_SIZES[size]}`}>
				<span className={`xrx-spinner-sweep-bar block h-full w-2/5 rounded-full ${toneSpec.bg}`} />
			</span>
		) : variant === 'dots' ? (
			<span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1">
				{[0, 1, 2].map((i) => (
					<span
						key={i}
						className={`rounded-full animate-bounce ${DOT_SIZES[size]} ${toneSpec.bg}`}
						style={{ animationDelay: `${i * 120}ms`, animationDuration: '800ms' }}
					/>
				))}
			</span>
		) : variant === 'bars' ? (
			<span aria-hidden="true" className={`inline-flex shrink-0 items-end ${BAR_SIZES[size].wrap}`}>
				{[0.55, 1, 0.72, 0.9].map((scale, i) => (
					<span
						key={i}
						className={`rounded-full animate-pulse ${BAR_SIZES[size].bar} ${toneSpec.bg}`}
						style={{
							height: `${Math.round(scale * 100)}%`,
							animationDelay: `${i * 110}ms`,
							animationDuration: '900ms',
						}}
					/>
				))}
			</span>
		) : (
			<span aria-hidden="true" className={`inline-block shrink-0 animate-spin rounded-full ${RING_SIZES[size]} ${toneSpec.ring}`} />
		);

	const labelNode =
		resolvedLabel !== undefined ? (
			<span className={`font-medium leading-snug text-(--text-muted) ${LABEL_SIZES[size]}`}>{resolvedLabel}</span>
		) : null;

	return (
		<span
			role="status"
			aria-live="polite"
			data-variant={variant}
			aria-label={resolvedLabel === undefined ? (ariaLabel ?? 'Loading') : ariaLabel}
			className={`inline-flex items-center justify-center gap-2 ${isVertical ? 'flex-col' : 'flex-row'} ${toneSpec.text} ${className}`.trim()}
			{...props}>
			{(pos === 'prefix' || pos === 'top') && labelNode}
			{indicator}
			{(pos === 'suffix' || pos === 'under') && labelNode}
			{resolvedLabel === undefined && <span className="sr-only">{ariaLabel ?? 'Loading'}</span>}
		</span>
	);
}
