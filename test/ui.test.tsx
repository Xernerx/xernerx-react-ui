/** @format */

import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Badge, Button, Card, Check, Confirm, Input, Modal, Selector, Tabs, Toggle } from '../src/index';

describe('@xernerx/react-ui', () => {
	it('renders Button, Badge, Card, and Input without needing any provider', () => {
		const onSearch = vi.fn();
		render(
			<Card>
				<Badge variant="green" dot>
					Online
				</Badge>
				<Input variant="search" shortcut placeholder="Find device..." onSearch={onSearch} />
				<Button loading>Saving</Button>
			</Card>
		);

		expect(screen.getByText('Online')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /Saving/i })).toBeDisabled();
		const searchInput = screen.getByPlaceholderText('Find device...');
		fireEvent.change(searchInput, { target: { value: 'node-1' } });
		fireEvent.keyDown(searchInput, { key: 'Enter' });
		expect(onSearch).toHaveBeenCalledWith('node-1');
	});

	it('handles Toggle, Check, Selector, Tabs, Modal, and Confirm interactions', () => {
		const onConfirm = vi.fn();

		function Harness() {
			const [enabled, setEnabled] = useState(false);
			const [selected, setSelected] = useState(false);
			const [choice, setChoice] = useState('a');
			const [tab, setTab] = useState('t1');
			const [modalOpen, setModalOpen] = useState(true);
			const [confirmOpen, setConfirmOpen] = useState(true);

			return (
				<div>
					<Toggle checked={enabled} onCheckedChange={setEnabled} label="Auto-start" />
					<Check checked={selected} onCheckedChange={setSelected} label="Item 1" />
					<Selector
						value={choice}
						onChange={setChoice}
						options={[
							{ value: 'a', label: 'Alpha' },
							{ value: 'b', label: 'Beta' },
						]}
					/>
					<Tabs
						activeTab={tab}
						onChange={setTab}
						tabs={[
							{ id: 't1', label: 'One' },
							{ id: 't2', label: 'Two' },
						]}
					/>
					<Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Inspect">
						<span>Modal body</span>
					</Modal>
					<Confirm open={confirmOpen} onCancel={() => setConfirmOpen(false)} title="Delete?" message="Cannot be undone" onConfirm={onConfirm} />
				</div>
			);
		}

		render(<Harness />);
		fireEvent.click(screen.getByText('Auto-start'));
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

		fireEvent.click(screen.getByText('Item 1'));
		expect(screen.getByRole('checkbox')).toBeChecked();

		expect(screen.getByText('Modal body')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});
});
