/** @format */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useOptionalDictionary } from '@xernerx/react-providers';
import { Confirm } from './Confirm';

export interface PreventLossConfirmationProps {
	active: boolean;
	title?: string;
	description?: string;
	confirmText?: string;
	cancelText?: string;
	onNavigate?: (url: string) => void;
}

export function PreventLossConfirmation({ active, title, description, confirmText, cancelText, onNavigate }: PreventLossConfirmationProps) {
	const { t } = useOptionalDictionary();
	const [showConfirm, setShowConfirm] = useState(false);
	const [pendingUrl, setPendingUrl] = useState<string | null>(null);
	const bypassRef = useRef(false);

	useEffect(() => {
		if (!active) return;

		const handleBeforeUnload = (e: BeforeUnloadEvent) => {
			if (bypassRef.current) return;
			e.preventDefault();
			e.returnValue = '';
		};

		window.addEventListener('beforeunload', handleBeforeUnload);
		return () => window.removeEventListener('beforeunload', handleBeforeUnload);
	}, [active]);

	useEffect(() => {
		if (!active) return;

		const handleAnchorClick = (e: MouseEvent) => {
			if (bypassRef.current) return;
			const target = (e.target as HTMLElement).closest('a');
			if (!target || !target.href) return;

			try {
				const targetUrl = new URL(target.href);
				const currentUrl = new URL(window.location.href);
				if (targetUrl.origin === currentUrl.origin && targetUrl.pathname !== currentUrl.pathname) {
					e.preventDefault();
					e.stopPropagation();
					setPendingUrl(target.href);
					setShowConfirm(true);
				}
			} catch {}
		};

		document.addEventListener('click', handleAnchorClick, true);
		return () => document.removeEventListener('click', handleAnchorClick, true);
	}, [active]);

	const handleConfirmLeave = () => {
		setShowConfirm(false);
		if (pendingUrl) {
			bypassRef.current = true;
			if (onNavigate) {
				onNavigate(pendingUrl);
			} else if (typeof window !== 'undefined') {
				window.location.assign(pendingUrl);
			}
		}
	};

	return (
		<Confirm
			open={showConfirm}
			onOpenChange={setShowConfirm}
			title={title || t('common.preventLoss.title')}
			description={description || t('common.preventLoss.description')}
			confirmText={confirmText || t('common.preventLoss.leave')}
			cancelText={cancelText || t('common.preventLoss.stay')}
			onConfirm={handleConfirmLeave}
		/>
	);
}
