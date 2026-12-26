/** @format */

'use client';

import React from 'react';

export type BadgeVariant = 'accent' | 'success' | 'warning' | 'danger' | 'muted' | 'outline' | 'green' | 'orange' | 'red';

export interface BadgeProps {
	children: React.ReactNode;
	variant?: BadgeVariant;
	size?: 'sm' | 'md';
	icon?: React.ReactNode;
	dot?: boolean;
	className?: string;
}

const NORMALIZED_VARIANT: Record<BadgeVariant, 'accent' | 'success' | 'warning' | 'danger' | 'muted' | 'outline'> = {
	accent: 'accent',
	success: 'success',
	green: 'success',
	warning: 'warning',
	orange: 'warning',
	danger: 'danger',
	red: 'danger',
	muted: 'muted',
	outline: 'outline',
};

export function Badge({ children, variant = 'accent', size = 'sm', icon, dot = false, className = '' }: BadgeProps) {
	const resolved = NORMALIZED_VARIANT[variant];

	const variantClasses = {
		accent: 'bg-(--accent)/12 text-(--accent) border-(--accent)/30 backdrop-blur-md',
		success: 'bg-(--accent-green)/12 text-(--accent-green) border-(--accent-green)/30 backdrop-blur-md',
		warning: 'bg-(--accent-orange)/12 text-(--accent-orange) border-(--accent-orange)/30 backdrop-blur-md',
		danger: 'bg-(--accent-red)/12 text-(--accent-red) border-(--accent-red)/30 backdrop-blur-md',
		muted: 'bg-(--foreground)/35 text-(--text-muted) border-(--border)/12 backdrop-blur-md',
		outline: 'bg-(--foreground)/30 text-(--text) border-(--border)/20 backdrop-blur-md',
	}[resolved];

	const dotClasses = {
		accent: 'bg-(--accent)',
		success: 'bg-(--accent-green)',
		warning: 'bg-(--accent-orange)',
		danger: 'bg-(--accent-red)',
		muted: 'bg-(--text-muted)',
		outline: 'bg-(--text)',
	}[resolved];

	const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

	return (
		<span className={`inline-flex shrink-0 flex-row items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold tracking-wide ${variantClasses} ${sizeClasses} ${className}`}>
			{dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClasses}`} />}
			{icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
			<span className="inline-flex flex-row items-center gap-1 whitespace-nowrap">{children}</span>
		</span>
	);
}
