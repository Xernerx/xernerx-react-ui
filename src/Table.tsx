/** @format */

'use client';

import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, Filter } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Toggle } from './Toggle';
import { resolveXernerxBorder, type XernerxBorderMode, type XernerxBorderVariant } from './border';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type TableSize = 'sm' | 'md' | 'lg';
export type TableShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type TableSortDirection = 'ascending' | 'descending' | null;
export type TableResponsiveBreakpoint = boolean | 'sm' | 'md' | 'lg';

type TableSection = 'head' | 'body' | 'foot';

const TABLE_TOP_CORNER_SHAPES: Record<TableShape, Record<TableSize, string>> = {
	square: { sm: 'rounded-t-none', md: 'rounded-t-none', lg: 'rounded-t-none' },
	sharp: { sm: 'rounded-t-[0.125rem]', md: 'rounded-t-[0.125rem]', lg: 'rounded-t-[0.1875rem]' },
	soft: { sm: 'rounded-t-[0.375rem]', md: 'rounded-t-[0.5rem]', lg: 'rounded-t-[0.5rem]' },
	bevel: { sm: 'rounded-t-[0.625rem] [corner-shape:bevel]', md: 'rounded-t-[0.875rem] [corner-shape:bevel]', lg: 'rounded-t-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-tr-[0.625rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-tr-[0.875rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-tr-[1rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-t-xl', md: 'rounded-t-2xl', lg: 'rounded-t-2xl' },
	deep: { sm: 'rounded-t-[1rem]', md: 'rounded-t-[1.375rem]', lg: 'rounded-t-[1.5rem]' },
	squircle: {
		sm: 'rounded-t-[0.9375rem]',
		md: 'rounded-t-[1.25rem]',
		lg: 'rounded-t-[1.5rem]',
	},
	pill: { sm: 'rounded-t-2xl', md: 'rounded-t-3xl', lg: 'rounded-t-3xl' },
};

interface TableContextValue {
	size: TableSize;
	shape: TableShape;
	ghost: boolean;
	striped: boolean;
	hoverable: boolean;
	stickyHeader: boolean;
	stickyFirstColumn: boolean;
	selectable: boolean;
	selectAllLabel: string;
	selectedSet: ReadonlySet<string>;
	registeredRowIds: string[];
	registerRowId: (id: string) => () => void;
	toggleRowId: (id: string) => void;
	toggleAllRows: () => void;
}

const TableContext = createContext<TableContextValue>({
	size: 'md',
	shape: 'squircle',
	ghost: false,
	striped: false,
	hoverable: true,
	stickyHeader: false,
	stickyFirstColumn: false,
	selectable: false,
	selectAllLabel: 'Select all rows',
	selectedSet: new Set(),
	registeredRowIds: [],
	registerRowId: () => () => {},
	toggleRowId: () => {},
	toggleAllRows: () => {},
});

const TableSectionContext = createContext<TableSection>('body');

const CELL_PADDING: Record<TableSize, string> = {
	sm: 'px-3 py-2 text-xs',
	md: 'px-4 py-3 text-sm',
	lg: 'px-5 py-4 text-base',
};

const HEADER_PADDING: Record<TableSize, string> = {
	sm: 'px-3 py-2 text-[0.6875rem]',
	md: 'px-4 py-3 text-xs',
	lg: 'px-5 py-3.5 text-xs',
};

const HEADER_SORT_FILTER_PADDING: Record<TableSize, string> = {
	sm: 'pl-3 pr-2 py-2 text-[0.6875rem]',
	md: 'pl-4 pr-2 py-3 text-xs',
	lg: 'pl-5 pr-2 py-3.5 text-xs',
};

const HEADER_RIGHT_PADDING: Record<TableSize, string> = {
	sm: 'pr-3',
	md: 'pr-4',
	lg: 'pr-5',
};

const TABLE_SHAPES: Record<TableShape, Record<TableSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', md: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', lg: 'rounded-tl-none rounded-br-none rounded-tr-[1rem] rounded-bl-[1rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-xl', md: 'rounded-2xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[1rem]', md: 'rounded-[1.375rem]', lg: 'rounded-[1.5rem]' },
	squircle: {
		sm: 'rounded-[0.9375rem]',
		md: 'rounded-[1.25rem]',
		lg: 'rounded-[1.5rem]',
	},
	pill: { sm: 'rounded-2xl', md: 'rounded-3xl', lg: 'rounded-3xl' },
};

export interface TableProps extends Omit<React.TableHTMLAttributes<HTMLTableElement>, 'border'> {
	/** Row & cell density; inherits controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: TableSize;
	/** Outer frame corner geometry (default 'rounded') */
	shape?: TableShape;
	/** Hide outer border & surface fill */
	ghost?: boolean;
	/** Composable border visibility around the table frame: `'default'`, `'none'`, `'hover'`, `'focus'`, `'always'`, or boolean. */
	border?: boolean | XernerxBorderMode;
	/** Composable border style/effect: `'solid'`, `'dashed'`, `'dotted'`, `'gradient'`, or `'spin'`. */
	borderVariant?: XernerxBorderVariant;
	/** Alternate subtle zebra striping on body rows */
	striped?: boolean;
	/** Highlight rows on hover (default true) */
	hoverable?: boolean;
	/** Pin TableHead to top when container scrolls vertically */
	stickyHeader?: boolean;
	/** Pin the first column (`th[scope='row']` / `TableRowHeader` and matching header cell) when scrolling horizontally */
	stickyFirstColumn?: boolean;
	/** Enable `@container`-driven stacked card layout below the chosen width (`true`/`'md'` = 48rem, `'sm'` = 37.5rem, `'lg'` = 57.5rem) */
	responsive?: TableResponsiveBreakpoint;
	/** Optional overlay/backdrop layer rendered behind `<table>` inside the scroll frame (ideal for smooth row hover banners) */
	backdrop?: React.ReactNode;
	/** Automatically prepends a checkbox selection column (with indeterminate select-all in TableHead) */
	selectable?: boolean;
	/** Controlled selected row IDs (matches `rowId` on `<TableRow>`) */
	selectedIds?: string[];
	/** Uncontrolled initial selected row IDs */
	defaultSelectedIds?: string[];
	/** Fired whenever row selection changes */
	onSelectionChange?: (ids: string[]) => void;
	/** Accessible label for the header select-all checkbox (default `'Select all rows'`) */
	selectAllLabel?: string;
	/** Optional max-height for vertical scroll container (e.g. '26.25rem' or 420) */
	maxHeight?: string | number;
	/** Accessible name for the scrollable region wrapper */
	ariaLabel?: string;
	containerClassName?: string;
}

export function Table({
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	border,
	borderVariant,
	striped = false,
	hoverable = true,
	stickyHeader = false,
	stickyFirstColumn = false,
	responsive = false,
	backdrop,
	selectable = false,
	selectedIds: controlledSelectedIds,
	defaultSelectedIds = [],
	onSelectionChange,
	selectAllLabel = 'Select all rows',
	maxHeight,
	ariaLabel,
	containerClassName = '',
	className = '',
	children,
	...props
}: TableProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: TableSize = explicitSize && explicitSize in CELL_PADDING ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: TableShape = resolvedShapeInput && resolvedShapeInput in TABLE_SHAPES ? resolvedShapeInput : 'squircle';

	const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>(defaultSelectedIds);
	const isControlled = controlledSelectedIds !== undefined;
	const activeSelectedIds = isControlled ? controlledSelectedIds : internalSelectedIds;
	const selectedSet = useMemo(() => new Set(activeSelectedIds), [activeSelectedIds]);

	const rowIdsRef = useRef<Set<string>>(new Set());
	const [registeredRowIds, setRegisteredRowIds] = useState<string[]>([]);

	const registerRowId = useCallback((id: string) => {
		if (!rowIdsRef.current.has(id)) {
			rowIdsRef.current.add(id);
			setRegisteredRowIds(Array.from(rowIdsRef.current));
		}
		return () => {
			if (rowIdsRef.current.delete(id)) {
				setRegisteredRowIds(Array.from(rowIdsRef.current));
			}
		};
	}, []);

	const updateSelection = useCallback(
		(next: string[]) => {
			if (!isControlled) setInternalSelectedIds(next);
			onSelectionChange?.(next);
		},
		[isControlled, onSelectionChange]
	);

	const toggleRowId = useCallback(
		(id: string) => {
			const next = new Set(activeSelectedIds);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			updateSelection(Array.from(next));
		},
		[activeSelectedIds, updateSelection]
	);

	const toggleAllRows = useCallback(() => {
		const visible = Array.from(rowIdsRef.current);
		if (visible.length === 0) return;
		const allSelected = visible.every((id) => selectedSet.has(id));
		if (allSelected) {
			updateSelection(activeSelectedIds.filter((id) => !rowIdsRef.current.has(id)));
		} else {
			const next = new Set(activeSelectedIds);
			for (const id of visible) next.add(id);
			updateSelection(Array.from(next));
		}
	}, [activeSelectedIds, selectedSet, updateSelection]);

	const contextValue = useMemo<TableContextValue>(
		() => ({
			size,
			shape,
			ghost,
			striped,
			hoverable,
			stickyHeader,
			stickyFirstColumn,
			selectable,
			selectAllLabel,
			selectedSet,
			registeredRowIds,
			registerRowId,
			toggleRowId,
			toggleAllRows,
		}),
		[size, shape, ghost, striped, hoverable, stickyHeader, stickyFirstColumn, selectable, selectAllLabel, selectedSet, registeredRowIds, registerRowId, toggleRowId, toggleAllRows]
	);

	const responsiveMode = responsive === true ? 'md' : responsive === 'sm' || responsive === 'md' || responsive === 'lg' ? responsive : undefined;

	const wrapperSurface = ghost
		? 'border border-transparent bg-transparent'
		: `border border-(--border)/12 bg-(--foreground)/25 shadow-xs ${TABLE_SHAPES[shape][size]}`;
	const resolvedBorder = resolveXernerxBorder(border, borderVariant, { inside: true });

	const tableRegion = ghost ? (
		<div
			role="region"
			tabIndex={0}
			aria-label={ariaLabel ?? props['aria-label'] ?? 'Data table'}
			data-xrx-table-sticky-col={stickyFirstColumn ? 'true' : undefined}
			data-xrx-table-responsive={responsiveMode}
			data-border={resolvedBorder.mode ?? undefined}
			data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
			className={`relative w-full overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${wrapperSurface} ${resolvedBorder.className} ${containerClassName}`.trim()}
			style={maxHeight !== undefined ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight / 16}rem` : maxHeight } : undefined}>
			{backdrop && (
				<div aria-hidden="true" data-xrx-table-backdrop="" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
					{backdrop}
				</div>
			)}
			<table className={`relative z-10 w-full border-separate border-spacing-0 text-left text-(--text) ${className}`.trim()} {...props}>
				{children}
			</table>
		</div>
	) : (
		<div
			data-border={resolvedBorder.mode ?? undefined}
			data-border-variant={resolvedBorder.mode ? resolvedBorder.variant : undefined}
			className={`relative w-full overflow-hidden ${wrapperSurface} ${resolvedBorder.className} ${containerClassName}`.trim()}>
			{backdrop && (
				<div aria-hidden="true" data-xrx-table-backdrop="" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
					{backdrop}
				</div>
			)}
			<div
				role="region"
				tabIndex={0}
				aria-label={ariaLabel ?? props['aria-label'] ?? 'Data table'}
				data-xrx-table-sticky-col={stickyFirstColumn ? 'true' : undefined}
				data-xrx-table-responsive={responsiveMode}
				className="relative z-10 w-full overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent)"
				style={maxHeight !== undefined ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight / 16}rem` : maxHeight } : undefined}>
				<table className={`relative z-10 w-full border-separate border-spacing-0 text-left text-(--text) ${className}`.trim()} {...props}>
					{children}
				</table>
			</div>
		</div>
	);

	return (
		<TableContext.Provider value={contextValue}>
			{responsiveMode ? (
				<div data-xrx-table-container={responsiveMode} className="xrx-table-container w-full max-w-full">
					{tableRegion}
				</div>
			) : (
				tableRegion
			)}
		</TableContext.Provider>
	);
}

export function TableCaption({ className = '', ...props }: React.HTMLAttributes<HTMLTableCaptionElement>) {
	return <caption className={`px-4 py-2.5 text-left text-xs font-medium text-(--text-muted) ${className}`.trim()} {...props} />;
}

export function TableHead({ className = '', ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
	const { stickyHeader, ghost, shape, size } = useContext(TableContext);
	const topShape = ghost ? '' : TABLE_TOP_CORNER_SHAPES[shape][size];
	return (
		<TableSectionContext.Provider value="head">
			<thead
				className={`${stickyHeader ? 'sticky top-0 z-20 backdrop-blur-md' : ''} ${topShape} bg-(--background)/85 ${className}`.trim()}
				{...props}
			/>
		</TableSectionContext.Provider>
	);
}

export function TableBody({ className = '', ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
	return (
		<TableSectionContext.Provider value="body">
			<tbody className={`divide-y divide-(--border)/10 ${className}`.trim()} {...props} />
		</TableSectionContext.Provider>
	);
}

export function TableFooter({ className = '', ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
	return (
		<TableSectionContext.Provider value="foot">
			<tfoot
				className={`border-t border-(--border)/15 bg-(--foreground)/35 font-semibold text-(--text) ${className}`.trim()}
				{...props}
			/>
		</TableSectionContext.Provider>
	);
}

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
	/** Stable row identifier used when `<Table selectable>` is enabled */
	rowId?: string;
	/** Opt out a specific body row (e.g. full-width empty/summary row) from rendering a selection checkbox */
	selectable?: boolean;
	/** Accessible label for this row's selection checkbox */
	selectLabel?: string;
	/** Highlights the row with accent tint (auto-derived from `rowId` when `<Table selectable>` is enabled) */
	selected?: boolean;
	/** Adds pointer cursor for clickable rows */
	interactive?: boolean;
}

export function TableRow({
	rowId,
	selectable: rowSelectable,
	selectLabel,
	selected: explicitSelected,
	interactive = false,
	className = '',
	children,
	...props
}: TableRowProps) {
	const {
		size,
		shape,
		striped,
		hoverable,
		selectable: tableSelectable,
		selectAllLabel,
		selectedSet,
		registeredRowIds,
		registerRowId,
		toggleRowId,
		toggleAllRows,
	} = useContext(TableContext);
	const section = useContext(TableSectionContext);

	const showCheckbox = tableSelectable && rowSelectable !== false && (section === 'head' || (section === 'body' && rowId !== undefined));

	useEffect(() => {
		if (!showCheckbox || section !== 'body' || rowId === undefined) return;
		return registerRowId(rowId);
	}, [showCheckbox, section, rowId, registerRowId]);

	const isChecked = section === 'body' && rowId !== undefined ? selectedSet.has(rowId) : false;
	const selected = explicitSelected ?? isChecked;

	const selectedVisibleCount = registeredRowIds.filter((id) => selectedSet.has(id)).length;
	const allSelected = registeredRowIds.length > 0 && selectedVisibleCount === registeredRowIds.length;
	const someSelected = selectedVisibleCount > 0 && selectedVisibleCount < registeredRowIds.length;

	const stateClasses = selected
		? 'bg-(--accent)/12'
		: striped
			? 'even:bg-(--foreground)/20'
			: '';
	const hoverClasses = hoverable ? 'hover:bg-(--foreground)/45' : '';

	return (
		<tr
			data-selected={selected || undefined}
			className={`transition-colors ${stateClasses} ${hoverClasses} ${interactive ? 'cursor-pointer' : ''} ${className}`.trim()}
			{...props}>
			{tableSelectable && rowSelectable !== false && section === 'head' && (
				<th scope="col" className={`w-10 border-b border-(--border)/12 ${HEADER_PADDING[size]}`}>
					<Toggle
						variant="check"
						size="sm"
						shape={shape}
						checked={allSelected}
						indeterminate={someSelected}
						disabled={registeredRowIds.length === 0}
						onCheckedChange={toggleAllRows}
						aria-label={selectAllLabel}
					/>
				</th>
			)}
			{tableSelectable && rowSelectable !== false && section === 'body' && rowId !== undefined && (
				<td
					className={`w-10 border-b border-(--border)/8 align-middle ${CELL_PADDING[size]}`}
					onClick={(e) => e.stopPropagation()}>
					<Toggle
						variant="check"
						size="sm"
						shape={shape}
						checked={isChecked}
						onCheckedChange={() => toggleRowId(rowId)}
						aria-label={selectLabel ?? `Select row ${rowId}`}
					/>
				</td>
			)}
			{tableSelectable && rowSelectable !== false && section === 'foot' && (
				<td className={`w-10 border-b border-(--border)/8 align-middle ${CELL_PADDING[size]}`} />
			)}
			{children}
		</tr>
	);
}

export interface TableFilterTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	active?: boolean;
}

/** Compact filter icon button for column headers (pairs cleanly with Selector trigger or custom filter popovers) */
export function TableFilterTrigger({ active = false, className = '', ...props }: TableFilterTriggerProps) {
	return (
		<button
			type="button"
			className={`relative inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${
				active ? 'bg-(--accent)/15 text-(--accent)' : 'text-(--text-muted)/65 hover:bg-(--border)/12 hover:text-(--text)'
			} ${className}`.trim()}
			{...props}>
			<Filter className="h-3 w-3" aria-hidden="true" />
			{active && (
				<span aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-(--accent) ring-2 ring-(--background)" />
			)}
		</button>
	);
}

export interface TableHeaderProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
	/** Renders an accessible sort button inside the header cell */
	sortable?: boolean;
	/** Active sort direction (omits aria-sort when null/undefined per WCAG/APG) */
	sortDirection?: TableSortDirection;
	/** Fired when the user activates the sort button */
	onSort?: () => void;
	/** Shows a compact filter icon button directly inside the column header (no extra toolbar needed) */
	filterable?: boolean;
	/** Highlights the column filter icon in accent color when a filter is active */
	filterActive?: boolean;
	/** Custom filter control (e.g. a `<Selector variant="multi" trigger={<TableFilterTrigger />} />`) rendered directly inside the header */
	filterControl?: React.ReactNode;
	/** Popover content rendered in a Xernerx glass overlay when the column filter icon is clicked */
	filterContent?: React.ReactNode | ((close: () => void) => React.ReactNode);
	/** Optional click handler if managing filter UI externally without filterContent */
	onFilterClick?: () => void;
	/** Accessible label for the column filter button */
	filterLabel?: string;
	align?: 'left' | 'center' | 'right';
}

const ALIGN_CLASSES: Record<'left' | 'center' | 'right', string> = {
	left: 'text-left',
	center: 'text-center',
	right: 'text-right',
};

const JUSTIFY_CLASSES: Record<'left' | 'center' | 'right', string> = {
	left: 'justify-start',
	center: 'justify-center',
	right: 'justify-end',
};

export function TableHeader({
	sortable = false,
	sortDirection = null,
	onSort,
	filterable = false,
	filterActive = false,
	filterControl: customFilterControl,
	filterContent,
	onFilterClick,
	filterLabel,
	align = 'left',
	scope = 'col',
	className = '',
	children,
	...props
}: TableHeaderProps) {
	const { size } = useContext(TableContext);
	const safeAlign = align in ALIGN_CLASSES ? align : 'left';
	const ariaSort = sortDirection === 'ascending' || sortDirection === 'descending' ? sortDirection : undefined;
	const showFilter = Boolean(customFilterControl !== undefined || filterable || filterContent !== undefined);

	const [filterOpen, setFilterOpen] = useState(false);
	const [mounted, setMounted] = useState(false);
	const [coords, setCoords] = useState<{ top?: number; bottom?: number; left?: number; right?: number; openUpwards: boolean } | null>(null);
	const filterBtnRef = useRef<HTMLButtonElement>(null);
	const popoverRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setMounted(true);
	}, []);

	const updatePosition = useCallback(() => {
		const btn = filterBtnRef.current;
		if (!btn || typeof window === 'undefined') return;
		const rect = btn.getBoundingClientRect();
		const popW = 240;
		const popH = 260;
		const openUpwards = window.innerHeight - rect.bottom < popH && rect.top > window.innerHeight - rect.bottom;
		const alignRight = rect.left + popW > window.innerWidth - 12 && rect.right > popW;
		setCoords({
			top: openUpwards ? undefined : rect.bottom + 6,
			bottom: openUpwards ? window.innerHeight - rect.top + 6 : undefined,
			left: alignRight ? undefined : Math.max(8, rect.left),
			right: alignRight ? Math.max(8, window.innerWidth - rect.right) : undefined,
			openUpwards,
		});
	}, []);

	useIsomorphicLayoutEffect(() => {
		if (!filterOpen) return;
		updatePosition();
		window.addEventListener('scroll', updatePosition, true);
		window.addEventListener('resize', updatePosition);
		return () => {
			window.removeEventListener('scroll', updatePosition, true);
			window.removeEventListener('resize', updatePosition);
		};
	}, [filterOpen, updatePosition]);

	useEffect(() => {
		if (!filterOpen) return;
		const handleOutside = (e: MouseEvent) => {
			const target = e.target as Node;
			if (!filterBtnRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
				setFilterOpen(false);
			}
		};
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.stopPropagation();
				setFilterOpen(false);
				filterBtnRef.current?.focus();
			}
		};
		document.addEventListener('mousedown', handleOutside);
		window.addEventListener('keydown', handleEsc, true);
		return () => {
			document.removeEventListener('mousedown', handleOutside);
			window.removeEventListener('keydown', handleEsc, true);
		};
	}, [filterOpen]);

	const resolvedFilterLabel = filterLabel ?? (typeof children === 'string' ? `Filter ${children}` : 'Filter column');

	const filterControl =
		customFilterControl !== undefined ? (
			customFilterControl
		) : showFilter ? (
		<>
			<button
				ref={filterBtnRef}
				type="button"
				aria-label={resolvedFilterLabel}
				aria-expanded={filterContent !== undefined ? filterOpen : undefined}
				aria-haspopup={filterContent !== undefined ? 'dialog' : undefined}
				onClick={(e) => {
					e.stopPropagation();
					onFilterClick?.();
					if (filterContent !== undefined) setFilterOpen((o) => !o);
				}}
				className={`relative inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${
					filterActive || filterOpen
						? 'bg-(--accent)/15 text-(--accent)'
						: 'text-(--text-muted)/65 hover:bg-(--border)/12 hover:text-(--text)'
				}`}>
				<Filter className="h-3 w-3" aria-hidden="true" />
				{filterActive && (
					<span aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-(--accent) ring-2 ring-(--background)" />
				)}
			</button>

			{mounted &&
				typeof document !== 'undefined' &&
				filterContent !== undefined &&
				createPortal(
					<AnimatePresence>
						{filterOpen && coords && (
							<motion.div
								ref={popoverRef}
								role="dialog"
								aria-label={resolvedFilterLabel}
								initial={{ opacity: 0, y: coords.openUpwards ? 4 : -4, scale: 0.98 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: coords.openUpwards ? 4 : -4, scale: 0.98 }}
								transition={{ duration: 0.14, ease: 'easeOut' }}
								className="xrx-overlay-surface fixed z-[100055] flex w-[15rem] flex-col gap-2.5 rounded-2xl border border-(--border)/15 bg-(--background)/96 p-3 font-sans text-xs font-normal normal-case tracking-normal text-(--text) antialiased shadow-2xl backdrop-blur-xl"
								style={{
									top: coords.top,
									bottom: coords.bottom,
									left: coords.left,
									right: coords.right,
								}}>
								{typeof filterContent === 'function' ? filterContent(() => setFilterOpen(false)) : filterContent}
							</motion.div>
						)}
					</AnimatePresence>,
					document.body
				)}
		</>
	) : null;

	return (
		<th
			scope={scope}
			aria-sort={ariaSort}
			className={`border-b border-(--border)/12 font-bold uppercase tracking-wider text-(--text-muted) ${
				sortable ? 'p-0' : HEADER_PADDING[size]
			} ${ALIGN_CLASSES[safeAlign]} ${className}`.trim()}
			{...props}>
			{sortable ? (
				<div className={`flex w-full items-center gap-1 ${showFilter ? HEADER_RIGHT_PADDING[size] : ''} ${JUSTIFY_CLASSES[safeAlign]}`}>
					<button
						type="button"
						onClick={onSort}
						aria-description="Sortable"
						className={`inline-flex min-h-8 ${showFilter ? 'min-w-0 flex-1' : 'w-full'} cursor-pointer items-center gap-1.5 font-bold uppercase tracking-wider transition-colors hover:text-(--text) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent) ${
							ariaSort ? 'text-(--accent)' : 'text-(--text-muted)'
						} ${showFilter ? HEADER_SORT_FILTER_PADDING[size] : HEADER_PADDING[size]} ${JUSTIFY_CLASSES[safeAlign]}`}>
						<span>{children}</span>
						<span aria-hidden="true" className="inline-flex shrink-0 items-center">
							{sortDirection === 'ascending' ? (
								<ArrowUp className="h-3.5 w-3.5" />
							) : sortDirection === 'descending' ? (
								<ArrowDown className="h-3.5 w-3.5" />
							) : (
								<ArrowUpDown className="h-3.5 w-3.5 opacity-45" />
							)}
						</span>
					</button>
					{filterControl}
				</div>
			) : showFilter ? (
				<div className="flex w-full items-center justify-between gap-2">
					<span className={`min-w-0 flex-1 ${ALIGN_CLASSES[safeAlign]}`}>{children}</span>
					{filterControl}
				</div>
			) : (
				children
			)}
		</th>
	);
}

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
	/** Render semantic `<th scope="row">` for row headers (pairs with `stickyFirstColumn` and `responsive` card headers) */
	as?: 'td' | 'th';
	scope?: 'row' | 'col' | 'rowgroup' | 'colgroup';
	/** Column label injected via `::before` in `@container` responsive card layout */
	label?: string;
	/** Span the full card row width in `@container` responsive card layout (ideal for summary/overall columns) */
	fullWidth?: boolean;
	align?: 'left' | 'center' | 'right';
	/** Applies tabular-nums font-mono styling for aligned numeric columns */
	numeric?: boolean;
	/** Truncates overflowing text on a single line */
	truncate?: boolean;
}

export function TableCell({ as = 'td', scope, label, fullWidth = false, align = 'left', numeric = false, truncate = false, className = '', ...props }: TableCellProps) {
	const { size, stickyFirstColumn } = useContext(TableContext);
	const safeAlign = align in ALIGN_CLASSES ? align : 'left';
	const isRowHeader = as === 'th' || scope === 'row';
	const classes = `border-b border-(--border)/8 align-middle text-(--text) ${CELL_PADDING[size]} ${ALIGN_CLASSES[safeAlign]} ${
		numeric ? 'font-mono tabular-nums' : ''
	} ${truncate ? 'max-w-[15rem] truncate' : ''} ${
		isRowHeader && stickyFirstColumn ? 'xrx-table-sticky-cell sticky left-0 z-10 bg-(--background)/92 backdrop-blur-sm' : ''
	} ${className}`.trim();

	if (isRowHeader) {
		return (
			<th
				scope={scope ?? 'row'}
				data-label={label}
				data-xrx-full-width={fullWidth ? 'true' : undefined}
				className={`font-normal ${classes}`}
				{...(props as React.ThHTMLAttributes<HTMLTableCellElement>)}
			/>
		);
	}

	return <td data-label={label} data-xrx-full-width={fullWidth ? 'true' : undefined} className={classes} {...props} />;
}

/** Semantic shorthand for `<TableCell as="th" scope="row">` (supports `stickyFirstColumn` and `responsive` card headers). */
export function TableRowHeader(props: Omit<TableCellProps, 'as' | 'scope'>) {
	return <TableCell as="th" scope="row" {...props} />;
}
