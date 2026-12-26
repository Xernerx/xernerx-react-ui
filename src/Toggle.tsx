/** @format */

'use client';

import React, { forwardRef } from 'react';

export interface ToggleProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
	checked: boolean;
	size?: 'sm' | 'md';
	label?: React.ReactNode;
	description?: React.ReactNode;
	onCheckedChange?: (checked: boolean) => void;
}

/**
 * Strictly for On / Off boolean settings per the Xernerx Design System.
 * Supports both standalone switch mode and labeled settings-row mode.
 */
export const Toggle = forwardRef<HTMLInputElement, ToggleProps>(({ className = '', checked, disabled = false, size = 'md', label, description, onChange, onCheckedChange, ...props }, ref) => {
	const dimensions = {
		sm: {
			track: 'h-5 w-9',
			thumb: 'h-4 w-4 top-[1px] left-[2px]',
			translate: checked ? 'translate-x-4' : 'translate-x-0',
		},
		md: {
			track: 'h-6 w-11',
			thumb: 'h-5 w-5 top-[1px] left-[2px]',
			translate: checked ? 'translate-x-5' : 'translate-x-0',
		},
	};

	const activeSize = dimensions[size];

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		onChange?.(e);
		onCheckedChange?.(e.target.checked);
	};

	const switchTrack = (
		<span
			className={`relative inline-flex shrink-0 items-center rounded-full border border-(--border)/15 transition-colors duration-200 ease-in-out ${activeSize.track} ${
				checked ? 'bg-(--accent)' : 'bg-(--text-muted)/30'
			}`}>
			<span
				className={`absolute transform rounded-full shadow-xs transition duration-200 ease-in-out ${checked ? 'bg-(--accent-contrast)' : 'bg-white'} ${activeSize.thumb} ${activeSize.translate}`}
			/>
		</span>
	);

	if (label !== undefined || description !== undefined) {
		return (
			<label
				className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-(--border)/10 bg-(--background)/50 px-4 py-3 text-left transition hover:border-(--accent)/30 focus-within:ring-2 focus-within:ring-(--accent) ${
					disabled ? 'cursor-not-allowed opacity-55' : ''
				} ${className}`}>
				<input type="checkbox" role="switch" aria-checked={checked} ref={ref} className="sr-only" checked={checked} disabled={disabled} onChange={handleChange} {...props} />
				<div className="min-w-0">
					{label !== undefined && <div className="text-sm font-semibold text-(--text)">{label}</div>}
					{description !== undefined && <div className="text-xs text-(--text-muted)">{description}</div>}
				</div>
				{switchTrack}
			</label>
		);
	}

	return (
		<label
			className={`relative inline-flex shrink-0 cursor-pointer items-center rounded-full focus-within:ring-2 focus-within:ring-(--accent) focus-within:ring-offset-2 focus-within:ring-offset-(--background) ${
				disabled ? 'cursor-not-allowed opacity-60' : ''
			} ${className}`}>
			<input type="checkbox" role="switch" aria-checked={checked} ref={ref} className="sr-only" checked={checked} disabled={disabled} onChange={handleChange} {...props} />
			{switchTrack}
		</label>
	);
});

Toggle.displayName = 'Toggle';
