/** @format */

'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Info, Loader2 } from 'lucide-react';
import { useOptionalDictionary } from '@xernerx/react-providers';
import { Input } from './Input';

export interface ConfirmProps {
	open: boolean;
	onOpenChange?: (open: boolean) => void;
	onCancel?: () => void;
	title: string;
	description?: string;
	message?: string;
	confirmText?: string;
	confirmLabel?: string;
	cancelText?: string;
	cancelLabel?: string;
	onConfirm: () => void | Promise<void>;
	loading?: boolean;
	variant?: 'danger' | 'warning' | 'primary';
	danger?: boolean;
	confirmKeyword?: string;
}

const variantStyles = {
	danger: {
		icon: AlertTriangle,
		iconWrapper: 'bg-(--accent-red)/10 text-(--accent-red)',
		button: 'bg-(--accent-red) text-white hover:bg-(--accent-red)/85',
	},
	warning: {
		icon: AlertTriangle,
		iconWrapper: 'bg-(--accent-orange)/10 text-(--accent-orange)',
		button: 'bg-(--accent-orange) text-white hover:bg-(--accent-orange)/80',
	},
	primary: {
		icon: Info,
		iconWrapper: 'bg-(--accent)/10 text-(--accent)',
		button: 'bg-(--accent) text-(--accent-contrast) border border-(--border)/15 hover:bg-(--hover-accent)',
	},
};

export function Confirm({
	open,
	onOpenChange,
	onCancel,
	title,
	description,
	message,
	confirmText,
	confirmLabel,
	cancelText,
	cancelLabel,
	onConfirm,
	loading = false,
	variant,
	danger,
	confirmKeyword,
}: ConfirmProps) {
	const { t } = useOptionalDictionary();
	const [mounted, setMounted] = useState(false);
	const [typedValue, setTypedValue] = useState('');

	const resolvedVariant: 'danger' | 'warning' | 'primary' = variant ?? (danger ? 'danger' : danger === false ? 'primary' : 'danger');
	const resolvedDescription = description ?? message ?? '';
	const resolvedConfirm = confirmText ?? confirmLabel ?? t('common.confirm.confirm');
	const resolvedCancel = cancelText ?? cancelLabel ?? t('common.confirm.cancel');

	const handleClose = React.useCallback(() => {
		onCancel?.();
		onOpenChange?.(false);
	}, [onCancel, onOpenChange]);

	useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		if (!open) setTypedValue('');
	}, [open]);

	useEffect(() => {
		if (!open) return;
		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === 'Escape' && !loading) {
				handleClose();
			}
		}
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [open, loading, handleClose]);

	if (!open || !mounted) return null;

	const { icon: Icon, iconWrapper, button } = variantStyles[resolvedVariant];
	const isKeywordMatched = !confirmKeyword || typedValue === confirmKeyword;

	const confirmContent = (
		<div
			className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4 font-sans text-(--text) antialiased backdrop-blur-xs"
			onMouseDown={() => {
				if (!loading) handleClose();
			}}>
			<div
				role="dialog"
				aria-modal="true"
				onMouseDown={(e) => e.stopPropagation()}
				className="xrx-overlay-surface flex w-full max-w-md flex-col rounded-3xl border border-(--border)/12 bg-(--background)/95 shadow-[0_0_30px_color-mix(in_srgb,var(--accent)_10%,transparent)] backdrop-blur-md"
				style={{ padding: 'var(--ui-gap)', gap: 'var(--ui-gap)' }}>
				<div className="flex items-start" style={{ gap: 'var(--ui-gap)' }}>
					<div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconWrapper}`}>
						<Icon size={24} />
					</div>
					<div className="flex flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.25)' }}>
						<h2 className="text-xl font-bold text-(--text)" style={{ fontFamily: 'var(--font-fredoka)' }}>
							{title}
						</h2>
						{resolvedDescription && <p className="text-xs leading-relaxed text-(--text-muted)">{resolvedDescription}</p>}
					</div>
				</div>

				{confirmKeyword && (
					<div className="flex flex-col gap-2 pt-1">
						<label className="flex flex-wrap items-center gap-1.5 text-xs text-(--text-muted)">
							<span>{t('common.confirm.typeToConfirm', { keyword: confirmKeyword })}</span>
						</label>
						<Input
							type="text"
							value={typedValue}
							onChange={(e) => setTypedValue(e.target.value)}
							placeholder={confirmKeyword}
							autoFocus
							onKeyDown={(e) => {
								if (e.key === 'Enter' && isKeywordMatched && !loading) {
									if (e.nativeEvent.isComposing || e.keyCode === 229) return;
									e.preventDefault();
									void onConfirm();
								}
							}}
						/>
					</div>
				)}

				<div className="flex items-center justify-end" style={{ gap: 'calc(var(--ui-gap) * 0.5)', paddingTop: 'calc(var(--ui-gap) * 0.5)' }}>
					<button
						type="button"
						disabled={loading}
						onClick={handleClose}
						className="cursor-pointer rounded-2xl text-sm font-medium text-(--text) transition-colors hover:bg-(--border)/10 disabled:opacity-50"
						style={{ padding: 'calc(var(--ui-gap) * 0.5) var(--ui-gap)' }}>
						{resolvedCancel}
					</button>
					<button
						type="button"
						disabled={loading || !isKeywordMatched}
						onClick={() => void onConfirm()}
						className={`flex cursor-pointer items-center justify-center rounded-2xl text-sm font-medium shadow-sm transition-colors disabled:pointer-events-none disabled:opacity-50 ${button}`}
						style={{ padding: 'calc(var(--ui-gap) * 0.5) calc(var(--ui-gap) * 1.25)', gap: 'calc(var(--ui-gap) * 0.5)' }}>
						{loading && <Loader2 size={16} className="animate-spin" />}
						<span>{resolvedConfirm}</span>
					</button>
				</div>
			</div>
		</div>
	);

	if (typeof document !== 'undefined') {
		return createPortal(confirmContent, document.body);
	}
	return null;
}

export const ConfirmModal = Confirm;
