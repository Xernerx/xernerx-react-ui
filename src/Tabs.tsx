/** @format */

'use client';

import React, { useId } from 'react';
import { motion } from 'framer-motion';

export type TabItem = {
	id: string;
	label: string;
	icon?: React.ReactNode;
	count?: number;
};

export interface TabsProps {
	tabs: TabItem[];
	activeTab: string;
	onChange: (id: string) => void;
	size?: 'sm' | 'md';
	fullWidth?: boolean;
	className?: string;
}

export function Tabs({ tabs, activeTab, onChange, size = 'md', fullWidth = true, className = '' }: TabsProps) {
	const layoutGroupId = useId();

	return (
		<div
			onWheel={(e) => {
				if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.shiftKey) return;
				if (e.shiftKey && e.deltaY !== 0) {
					e.currentTarget.scrollLeft += e.deltaY;
				}
			}}
			className={`flex items-center gap-1.5 overflow-x-auto overflow-y-hidden rounded-2xl border border-(--border)/10 bg-(--foreground)/30 p-1.5 backdrop-blur-md ${fullWidth ? 'w-full' : 'w-fit'} ${className}`}>
			{tabs.map((tab) => {
				const isActive = activeTab === tab.id;
				return (
					<button
						key={tab.id}
						type="button"
						onClick={() => onChange(tab.id)}
						className={`relative z-10 ${fullWidth ? 'flex-1' : ''} flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl font-bold transition-colors duration-200 ${
							size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
						} ${isActive ? 'text-(--accent-contrast)' : 'text-(--text-muted) hover:bg-(--border)/5 hover:text-(--text)'}`}>
						{isActive && (
							<motion.div
								layoutId={`activeTabBg-${layoutGroupId}`}
								className="absolute inset-0 rounded-xl bg-(--accent) shadow-[0_0_15px_color-mix(in_srgb,var(--accent)_30%,transparent)]"
								style={{ zIndex: -1 }}
								transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
							/>
						)}
						{tab.icon && <span className={`relative z-10 flex items-center ${isActive ? 'text-(--accent-contrast)' : 'opacity-70'}`}>{tab.icon}</span>}
						<span className="relative z-10">{tab.label}</span>
						{typeof tab.count === 'number' && (
							<span
								className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
									isActive ? 'bg-(--background)/25 text-(--accent-contrast)' : 'bg-(--background)/60 text-(--text-muted)'
								}`}>
								{tab.count}
							</span>
						)}
					</button>
				);
			})}
		</div>
	);
}
