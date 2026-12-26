/** @format */

'use client';

import React, { useEffect, useRef } from 'react';
import { Command, Search } from 'lucide-react';
import { useOptionalPlatform } from '@xernerx/react-providers';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement> {
	variant?: 'text' | 'default' | 'search' | 'textarea' | 'date' | 'number' | 'inline';
	shortcut?: string | boolean;
	onSearch?: (value: string) => void;
	rows?: number;
	ref?: React.Ref<HTMLInputElement | HTMLTextAreaElement>;
}

export function Input({ variant = 'text', shortcut, onSearch, className = '', ref: externalRef, onKeyDown, ...props }: InputProps) {
	const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
	const setRefs = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
		inputRef.current = el;
		if (typeof externalRef === 'function') externalRef(el);
		else if (externalRef && typeof externalRef === 'object') (externalRef as React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>).current = el;
	};
	const { platform } = useOptionalPlatform();

	const activeShortcut = typeof shortcut === 'boolean' && shortcut ? 'K' : typeof shortcut === 'string' ? shortcut : null;

	useEffect(() => {
		if (!activeShortcut) return;

		const handleGlobalKey = (e: KeyboardEvent) => {
			if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === activeShortcut.toLowerCase()) {
				e.preventDefault();
				inputRef.current?.focus();
				if (inputRef.current && 'select' in inputRef.current) {
					inputRef.current.select();
				}
			}
		};

		window.addEventListener('keydown', handleGlobalKey);
		return () => window.removeEventListener('keydown', handleGlobalKey);
	}, [activeShortcut]);

	const handleBaseKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		if (e.nativeEvent.isComposing || e.keyCode === 229) return;
		onKeyDown?.(e);
	};

	const baseClasses =
		'bg-(--foreground)/30 backdrop-blur-md border border-(--border)/12 text-(--text) placeholder:text-(--text-muted) transition-all outline-none focus:ring-2 focus:ring-(--accent) focus:border-transparent';

	if (variant === 'textarea') {
		return (
			<textarea
				ref={setRefs}
				onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLTextAreaElement>}
				className={`${baseClasses} w-full rounded-2xl p-3 text-sm ${className}`}
				{...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
			/>
		);
	}

	if (variant === 'search') {
		const handleSearchClick = () => {
			if (onSearch && inputRef.current) {
				onSearch(inputRef.current.value);
			}
		};

		const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
			if (e.nativeEvent.isComposing || e.keyCode === 229) return;
			if (e.key === 'Enter') {
				handleSearchClick();
			}
			onKeyDown?.(e);
		};

		const showShortcut = Boolean(activeShortcut) && !['iphone', 'ipad', 'android'].includes(platform);
		const shortcutText = platform === 'macos' ? activeShortcut : `Ctrl + ${activeShortcut}`;

		return (
			<div
				className={`${baseClasses} group relative flex h-10 w-full items-center gap-1.5 rounded-2xl pl-4 pr-1.5 shadow-sm focus-within:border-transparent focus-within:ring-2 focus-within:ring-(--accent) ${className}`}>
				<input
					ref={setRefs}
					type="text"
					data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
					className="h-full min-w-0 flex-1 truncate border-none bg-transparent text-sm text-(--text) placeholder:text-(--text-muted) outline-none"
					onKeyDown={handleSearchKeyDown}
					{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
				/>
				{showShortcut && (
					<kbd className="pointer-events-none hidden shrink-0 items-center gap-1 rounded-lg border border-(--border)/10 bg-(--background) px-1.5 py-0.5 font-mono text-[11px] text-(--text-muted) sm:flex">
						{platform === 'macos' ? <Command className="h-3 w-3" /> : null}
						<span>{shortcutText}</span>
					</kbd>
				)}
				<button
					type="button"
					aria-label={props.placeholder ? String(props.placeholder) : 'Search'}
					className="flex aspect-square h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-(--accent) p-0 text-(--accent-contrast) shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_35%,transparent)] transition-colors hover:bg-(--hover-accent) active:scale-95"
					onClick={handleSearchClick}>
					<Search className="h-3.5 w-3.5" />
				</button>
			</div>
		);
	}

	if (variant === 'inline' || className.includes('!bg-transparent') || className.includes('bg-transparent!')) {
		return (
			<input
				ref={setRefs}
				type={props.type || 'text'}
				data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
				onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
				className={`w-full min-w-0 border-none bg-transparent p-0 text-sm text-(--text) placeholder:text-(--text-muted) outline-none ring-0 focus:ring-0 ${className}`}
				{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
			/>
		);
	}

	const inputType = props.type || (variant === 'default' ? 'text' : variant);

	return (
		<input
			ref={setRefs}
			type={inputType}
			data-search-shortcut={activeShortcut ? activeShortcut.toLowerCase() : undefined}
			onKeyDown={handleBaseKeyDown as React.KeyboardEventHandler<HTMLInputElement>}
			className={`${baseClasses} h-10 w-full rounded-2xl px-4 text-sm ${className}`}
			{...(props as React.InputHTMLAttributes<HTMLInputElement>)}
		/>
	);
}
