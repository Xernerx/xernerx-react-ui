/** @format */

'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export interface CollapsibleCardProps {
	id?: string;
	slug?: string;
	message: string;
	description: React.ReactNode | string;
	defaultOpen?: boolean;
	className?: string;
}

export function CollapsibleCard({ id, slug, message, description, defaultOpen = false, className = '' }: CollapsibleCardProps) {
	const [isOpen, setIsOpen] = useState(defaultOpen);
	const [isHighlighted, setIsHighlighted] = useState(false);
	const cardRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (defaultOpen) setIsOpen(true);
	}, [defaultOpen]);

	useEffect(() => {
		if (!id || typeof window === 'undefined') return;
		const params = new URLSearchParams(window.location.search);
		const rawCard = (params.get('card') || window.location.hash.replace(/^#/, '') || '').trim().toLowerCase();
		if (!rawCard) return;

		const rawCategory = (params.get('category') || params.get('view') || '').trim().toLowerCase();
		const targetId = id.trim().toLowerCase();
		const targetCat = targetId.includes('.') ? targetId.split('.')[0] || '' : '';
		const targetCardSuffix = targetId.includes('.') ? targetId.split('.').pop() || targetId : targetId;
		const normalizedSlug = slug?.trim().toLowerCase() || '';

		const hasExplicitCategory = rawCard.includes('.') || Boolean(rawCategory);
		const scopedQueryId = !rawCard.includes('.') && rawCategory ? `${rawCategory}.${rawCard}` : rawCard;
		const scopedSlugId = normalizedSlug && targetCat ? `${targetCat}.${normalizedSlug}` : normalizedSlug;

		const isMatch = hasExplicitCategory
			? targetId === scopedQueryId || (Boolean(scopedSlugId) && scopedSlugId === scopedQueryId)
			: targetId === rawCard || targetCardSuffix === rawCard || (Boolean(normalizedSlug) && normalizedSlug === rawCard);

		if (isMatch) {
			setIsOpen(true);
			setIsHighlighted(true);
			const timer = setTimeout(() => {
				cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			}, 150);
			return () => clearTimeout(timer);
		}
	}, [id, slug]);

	return (
		<div
			ref={cardRef}
			id={id}
			className={`group flex flex-col overflow-hidden rounded-3xl border ${
				isHighlighted ? 'border-(--accent)/60 bg-(--foreground)/50 ring-2 ring-(--accent)/20' : 'border-(--border)/10 bg-(--foreground)/30'
			} shadow-sm backdrop-blur-md transition-all hover:border-(--accent)/50 hover:bg-(--foreground)/50 hover:shadow-[0_0_15px_color-mix(in_srgb,var(--accent)_20%,transparent)] ${className}`}
			style={{ padding: 'var(--ui-gap)' }}>
			<button
				type="button"
				onClick={() => setIsOpen(!isOpen)}
				className="group flex w-full cursor-pointer items-center justify-between border-none bg-transparent p-0 text-left"
				style={{ gap: 'var(--ui-gap)' }}>
				<span className="text-base font-semibold text-(--text)">{message}</span>
				<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-(--border)/5 text-(--text-muted) transition-colors group-hover:bg-(--accent)/15 group-hover:text-(--accent)">
					<motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
						<ChevronDown size={16} />
					</motion.div>
				</div>
			</button>

			<AnimatePresence initial={false}>
				{isOpen && (
					<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: 'easeInOut' }}>
						<div className="mt-4 border-t border-(--border)/10 pt-4 text-sm leading-relaxed text-(--text-muted)">{description}</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
