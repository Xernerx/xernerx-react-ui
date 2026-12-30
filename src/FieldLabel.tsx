/** @format */

'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

export type LabelPosition = 'prefix' | 'top' | 'suffix' | 'under';

export function resolveLabelPosition(pos: LabelPosition | undefined, fallback: LabelPosition = 'top'): LabelPosition {
	return pos === 'prefix' || pos === 'top' || pos === 'suffix' || pos === 'under' ? pos : fallback;
}

export interface FieldLayoutProps {
	label?: React.ReactNode;
	labelPosition?: LabelPosition;
	defaultLabelPosition?: LabelPosition;
	htmlFor?: string;
	required?: boolean;
	invalid?: boolean;
	errorText?: string | null;
	errorId?: string;
	inline?: boolean;
	fullWidth?: boolean;
	className?: string;
	children: React.ReactNode;
}

export function FieldLayout({
	label,
	labelPosition,
	defaultLabelPosition = 'top',
	htmlFor,
	required = false,
	invalid = false,
	errorText,
	errorId,
	inline = false,
	fullWidth = true,
	className = '',
	children,
}: FieldLayoutProps) {
	if (label === undefined && !errorText) {
		return <>{children}</>;
	}

	const pos = resolveLabelPosition(labelPosition, defaultLabelPosition);
	const isHorizontal = pos === 'prefix' || pos === 'suffix';

	const labelNode =
		label !== undefined ? (
			<label
				htmlFor={htmlFor}
				className={`shrink-0 select-none text-xs font-semibold leading-snug ${invalid ? 'text-(--accent-red)' : 'text-(--text-muted)'} ${
					htmlFor ? 'cursor-pointer' : ''
				}`.trim()}>
				{label}
				{required && (
					<span className="ml-0.5 text-(--accent-red)" aria-hidden="true">
						*
					</span>
				)}
			</label>
		) : null;

	const errorNode = errorText ? (
		<p id={errorId} className="flex items-center gap-1.5 px-1 text-xs font-medium text-(--accent-red)">
			<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
			<span>{errorText}</span>
		</p>
	) : null;

	const widthClass = inline ? 'inline-flex' : fullWidth ? 'flex w-full' : 'inline-flex';

	if (isHorizontal) {
		const row = (
			<div className={`${inline || !fullWidth ? 'inline-flex' : 'flex w-full'} items-center gap-2.5 ${className}`.trim()}>
				{pos === 'prefix' && labelNode}
				<div className={inline || !fullWidth ? 'inline-flex min-w-0' : 'min-w-0 flex-1'}>{children}</div>
				{pos === 'suffix' && labelNode}
			</div>
		);

		if (!errorNode) return row;

		return (
			<div className={`${widthClass} flex-col gap-1`.trim()}>
				{row}
				{errorNode}
			</div>
		);
	}

	return (
		<div className={`${widthClass} flex-col gap-1.5 ${className}`.trim()}>
			{pos === 'top' && labelNode}
			{children}
			{pos === 'under' && labelNode}
			{errorNode}
		</div>
	);
}
