/** @format */

'use client';

import React from 'react';

export interface EmptyStateProps {
	icon?: React.ReactNode;
	title: string;
	description?: string;
	action?: React.ReactNode;
	className?: string;
}

export function EmptyState({ icon, title, description, action, className = '' }: EmptyStateProps) {
	return (
		<div
			className={`flex flex-col items-center justify-center rounded-3xl border border-dashed border-(--border)/15 bg-(--foreground)/30 text-center backdrop-blur-md ${className}`}
			style={{
				padding: 'calc(var(--ui-gap) * 2.5) var(--ui-gap)',
				gap: 'calc(var(--ui-gap) * 0.65)',
			}}>
			{icon && <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl border border-(--accent)/20 bg-(--accent)/10 text-(--accent)">{icon}</div>}
			<h2 className="text-lg font-bold text-(--text)" style={{ fontFamily: 'var(--font-fredoka)' }}>
				{title}
			</h2>
			{description && <p className="max-w-md text-xs leading-relaxed text-(--text-muted)">{description}</p>}
			{action && <div className="mt-2">{action}</div>}
		</div>
	);
}
