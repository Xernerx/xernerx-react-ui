/** @format */

export type XernerxBorderMode = 'default' | 'none' | 'hover' | 'focus' | 'always';
export type XernerxBorderVariant = 'solid' | 'dashed' | 'dotted' | 'gradient' | 'spin';

const VALID_MODES: ReadonlySet<string> = new Set(['default', 'none', 'hover', 'focus', 'always']);
const VALID_VARIANTS: ReadonlySet<string> = new Set(['solid', 'dashed', 'dotted', 'gradient', 'spin']);

export interface ResolveBorderOptions {
	/** Use `inset: 0` instead of `-1px` on `overflow-hidden` containers so the ring is never clipped */
	inside?: boolean;
	/** Automatically include `relative` when effect pseudo-elements are active (set `false` on `fixed`/`absolute` elements) */
	addRelative?: boolean;
}

export interface ResolvedXernerxBorder {
	/** Active explicit border mode (`null` when component default should remain untouched) */
	mode: Exclude<XernerxBorderMode, 'default'> | null;
	/** Resolved border drawing variant */
	variant: XernerxBorderVariant;
	/** `true` when rendered via masked `::before` pseudo-element (`gradient` or `spin`) */
	isEffect: boolean;
	/** Composed CSS classes ready to append to the outer surface element */
	className: string;
}

/**
 * Resolves composable `border` visibility (`'default' | 'none' | 'hover' | 'focus' | 'always'` or boolean)
 * and `borderVariant` rendering style (`'solid' | 'dashed' | 'dotted' | 'gradient' | 'spin'`).
 * Always reserves the existing 1px border box so hover/focus transitions produce zero layout shift.
 */
export function resolveXernerxBorder(
	border: boolean | XernerxBorderMode | undefined,
	borderVariant: XernerxBorderVariant | undefined,
	{ inside = false, addRelative = true }: ResolveBorderOptions = {}
): ResolvedXernerxBorder {
	const variant: XernerxBorderVariant = borderVariant && VALID_VARIANTS.has(borderVariant) ? borderVariant : 'solid';
	const hasExplicitNonSolidVariant = Boolean(borderVariant && VALID_VARIANTS.has(borderVariant) && borderVariant !== 'solid');

	let mode: Exclude<XernerxBorderMode, 'default'> | null = null;
	if (border === false) {
		mode = 'none';
	} else if (border === true) {
		mode = 'always';
	} else if (typeof border === 'string' && VALID_MODES.has(border)) {
		mode = border === 'default' ? (hasExplicitNonSolidVariant ? 'always' : null) : (border as Exclude<XernerxBorderMode, 'default'>);
	} else if (hasExplicitNonSolidVariant) {
		mode = 'always';
	}

	if (!mode) {
		return { mode: null, variant, isEffect: false, className: '' };
	}

	const isEffect = mode !== 'none' && (variant === 'gradient' || variant === 'spin');
	const classes: string[] = [];

	if (isEffect) {
		if (addRelative) classes.push('relative');
		classes.push('xrx-border-effect');
		classes.push(`xrx-border-${variant}`);
		if (inside) classes.push('xrx-border-inset-inside');
	} else if (mode !== 'none' && (variant === 'dashed' || variant === 'dotted')) {
		classes.push(`xrx-border-${variant}`);
	}

	classes.push(`xrx-border-${mode}`);

	return {
		mode,
		variant,
		isEffect,
		className: classes.join(' '),
	};
}
