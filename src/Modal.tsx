/** @format */

'use client';

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useOptionalDictionary } from '@xernerx/react-providers';
import { Button } from './Button';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | '8xl' | '9xl' | 'page' | 'full';

const MODAL_SIZE_CLASSES: Record<ModalSize, string> = {
	'sm': 'max-w-sm',
	'md': 'max-w-md',
	'lg': 'max-w-lg',
	'xl': 'max-w-xl',
	'2xl': 'max-w-2xl',
	'3xl': 'max-w-3xl',
	'4xl': 'max-w-4xl',
	'5xl': 'max-w-5xl',
	'6xl': 'max-w-6xl',
	'7xl': 'max-w-7xl',
	'8xl': 'max-w-8xl',
	'9xl': 'max-w-9xl',
	'page': 'max-w-(--page-width)',
	'full': 'max-w-[96vw]',
};

export interface ModalProps {
	open: boolean;
	onOpenChange?: (open: boolean) => void;
	onClose?: () => void;
	title?: string;
	description?: string;
	subtitle?: string;
	children: React.ReactNode;
	maxWidth?: string;
	size?: ModalSize;
	closeOnBackdrop?: boolean;
}

export function Modal({ open, onOpenChange, onClose, title, description, subtitle, children, maxWidth, size = 'md', closeOnBackdrop = true }: ModalProps) {
	const resolvedMaxWidth = maxWidth || MODAL_SIZE_CLASSES[size] || 'max-w-md';
	const resolvedDescription = description ?? subtitle;
	const { t } = useOptionalDictionary();
	const ref = useRef<HTMLDivElement>(null);
	const [mounted, setMounted] = React.useState(false);

	const handleClose = React.useCallback(() => {
		onClose?.();
		onOpenChange?.(false);
	}, [onClose, onOpenChange]);

	React.useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		if (!open) return;
		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === 'Escape') {
				handleClose();
			}
		}
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [open, handleClose]);

	if (!open || !mounted) return null;

	const modalContent = (
		<div
			className="fixed inset-0 z-[9999] overflow-hidden bg-black/55 font-sans text-(--text) antialiased backdrop-blur-sm"
			onMouseDown={() => {
				if (closeOnBackdrop) handleClose();
			}}>
			<div
				className="flex h-full w-full flex-col items-center justify-center p-4 sm:p-6"
				style={{
					paddingTop: 'calc(2.5rem + env(safe-area-inset-top, 0px))',
					paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
					paddingLeft: 'calc(1rem + env(safe-area-inset-left, 0px))',
					paddingRight: 'calc(1rem + env(safe-area-inset-right, 0px))',
				}}>
				<div
					ref={ref}
					role="dialog"
					aria-modal="true"
					onMouseDown={(e) => e.stopPropagation()}
					className={`xrx-overlay-surface relative flex max-h-full w-full flex-col overflow-hidden ${resolvedMaxWidth} rounded-3xl border border-(--border)/12 bg-(--background)/95 text-left shadow-[0_0_30px_color-mix(in_srgb,var(--accent)_10%,transparent)] backdrop-blur-xl`}
					style={{ padding: 'var(--ui-gap)', gap: 'var(--ui-gap)' }}>
					{(title || resolvedDescription) && (
						<div className="flex shrink-0 items-start justify-between" style={{ gap: 'var(--ui-gap)' }}>
							<div className="flex flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.25)' }}>
								{title && (
									<h2 className="text-xl font-bold text-(--text)" style={{ fontFamily: 'var(--font-fredoka)' }}>
										{title}
									</h2>
								)}
								{resolvedDescription && <p className="text-xs leading-relaxed text-(--text-muted)">{resolvedDescription}</p>}
							</div>
							<Button type="button" variant="ghost" size="icon" onClick={handleClose} aria-label={t('common.modal.close')} className="shrink-0">
								<X size={16} />
							</Button>
						</div>
					)}

					<div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain pr-1" style={{ gap: 'var(--ui-gap)' }}>
						{children}
					</div>
				</div>
			</div>
		</div>
	);

	if (typeof document !== 'undefined') {
		return createPortal(modalContent, document.body);
	}
	return null;
}
