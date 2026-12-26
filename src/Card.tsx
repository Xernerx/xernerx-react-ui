/** @format */

'use client';

import React, { forwardRef } from 'react';

export type CardVariant = 'default' | 'accent' | 'recessed';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
	variant?: CardVariant;
	padded?: boolean;
}

const CARD_VARIANTS: Record<CardVariant, string> = {
	default: 'rounded-3xl bg-(--foreground)/30 backdrop-blur-md border border-(--border)/10 shadow-sm',
	accent: 'rounded-3xl bg-(--foreground)/40 backdrop-blur-md border border-(--accent)/30 shadow-[0_0_20px_color-mix(in_srgb,var(--accent)_20%,transparent)]',
	recessed: 'rounded-2xl bg-(--background)/50 border border-(--border)/10',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(({ variant = 'default', padded = true, className = '', style, ...props }, ref) => {
	return <div ref={ref} className={`${CARD_VARIANTS[variant]} ${className}`.trim()} style={padded ? { padding: 'var(--ui-gap)', ...style } : style} {...props} />;
});

Card.displayName = 'Card';
