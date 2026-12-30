/** @format */

import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ShortcutsProvider, ThemeProvider } from '@xernerx/react-providers';
import { Badge, Button, Card, Divider, Heading, Input, Kbd, Progress, RadioGroup, ScrollArea, Selector, Slider, Spinner, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader, Toggle, Tooltip } from '../src/index';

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

	it('handles Toggle (switch & check) and Selector interactions', () => {
		function Harness() {
			const [enabled, setEnabled] = useState(false);
			const [selected, setSelected] = useState(false);
			const [choice, setChoice] = useState('a');

			return (
				<div>
					<Toggle checked={enabled} onCheckedChange={setEnabled} label="Auto-start" />
					<Toggle variant="check" checked={selected} onCheckedChange={setSelected} label="Item 1" />
					<Selector
						value={choice}
						onChange={setChoice}
						options={[
							{ value: 'a', label: 'Alpha' },
							{ value: 'b', label: 'Beta' },
						]}
					/>
				</div>
			);
		}

		render(<Harness />);
		fireEvent.click(screen.getByText('Auto-start'));
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

		fireEvent.click(screen.getByText('Item 1'));
		expect(screen.getByRole('checkbox')).toBeChecked();
	});

	it('falls back cleanly to defaults when invalid runtime size, shape, or variant props are passed', () => {
		render(
			<Card variant={'unknown' as any}>
				<Button size={'s' as any} variant={'bad' as any} shape={'hex' as any}>
					Fallback Button
				</Button>
				<Input size={'xs' as any} shape={'oval' as any} variant={'unknown' as any} placeholder="Fallback Input" />
				<Selector
					size={'tiny' as any}
					shape={'hex' as any}
					value="a"
					onChange={() => {}}
					options={[{ value: 'a', label: 'Alpha' }]}
				/>
				<Toggle variant={'star' as any} checked={false} size={'s' as any} shape={'hex' as any} label="Fallback Check" />
				<Toggle variant="check" indeterminate checked={false} size={'s' as any} label="Fallback Toggle" />
				<Badge variant={'nope' as any} size={'xl' as any}>
					Fallback Badge
				</Badge>
			</Card>
		);

		const btn = screen.getByRole('button', { name: 'Fallback Button' });
		expect(btn.className).toContain('h-10');
		expect(btn.className).toContain('[corner-shape:squircle]');
		expect(btn.className).not.toContain('undefined');

		const input = screen.getByPlaceholderText('Fallback Input');
		expect(input.className).toContain('h-10');
		expect(input.className).toContain('[corner-shape:squircle]');
		expect(input.className).not.toContain('undefined');

		expect(screen.getByText('Fallback Check')).toBeInTheDocument();
		expect(screen.getByText('Fallback Toggle')).toBeInTheDocument();
		expect(screen.getByText('Fallback Badge')).toBeInTheDocument();
	});

	it('controls Selector searchbar visibility via the searchable prop', () => {
		const options = [
			{ value: 'a', label: 'Alpha' },
			{ value: 'b', label: 'Beta' },
		];

		const { rerender } = render(<Selector value="a" onChange={() => {}} options={options} />);
		fireEvent.click(screen.getByRole('button', { name: /Alpha/i }));
		expect(screen.queryByPlaceholderText(/search/i)).not.toBeInTheDocument();

		rerender(<Selector value="a" onChange={() => {}} options={options} searchable searchPlaceholder="Filter options..." />);
		expect(screen.getByPlaceholderText('Filter options...')).toBeInTheDocument();
	});

	it('enforces min and max bounds on Selector (multi) and Input (text & number)', () => {
		function BoundsHarness() {
			const [picked, setPicked] = useState(['a']);
			const [port, setPort] = useState('4060');
			return (
				<div>
					<Selector
						variant="multi"
						value={picked}
						onChange={setPicked}
						min={1}
						max={2}
						options={[
							{ value: 'a', label: 'Alpha' },
							{ value: 'b', label: 'Beta' },
							{ value: 'c', label: 'Gamma' },
						]}
					/>
					<Input min={3} max={10} defaultValue="ab" placeholder="Username" />
					<Input variant="number" min={1000} max={9000} value={port} onChange={(e) => setPort(e.target.value)} placeholder="Port" />
				</div>
			);
		}

		render(<BoundsHarness />);

		// Text min/max -> minLength/maxLength + live counter + aria-invalid when under min
		const textInput = screen.getByPlaceholderText('Username');
		expect(textInput).toHaveAttribute('minlength', '3');
		expect(textInput).toHaveAttribute('maxlength', '10');
		expect(textInput).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('2/10')).toBeInTheDocument();

		// Number min/max -> clamps on blur
		const numInput = screen.getByPlaceholderText('Port') as HTMLInputElement;
		fireEvent.change(numInput, { target: { value: '99999' } });
		expect(numInput).toHaveAttribute('aria-invalid', 'true');
		fireEvent.blur(numInput);
		expect(numInput.value).toBe('9000');

		// Selector multi min=1, max=2
		fireEvent.click(screen.getByRole('button', { name: /Alpha/i }));
		// Attempting to deselect Alpha at min=1 is ignored
		fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
		expect(screen.getByRole('option', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'true');
		// Selecting Beta hits max=2, disabling Gamma
		fireEvent.click(screen.getByRole('option', { name: 'Beta' }));
		expect(screen.getByRole('option', { name: 'Gamma' })).toBeDisabled();
	});

	it('clears Input value via clearable prop', () => {
		function ClearableHarness() {
			const [val, setVal] = useState('hello');
			return <Input value={val} onChange={(e) => setVal(e.target.value)} clearable placeholder="Clearable field" />;
		}

		render(<ClearableHarness />);
		const field = screen.getByPlaceholderText('Clearable field') as HTMLInputElement;
		expect(field.value).toBe('hello');
		fireEvent.click(screen.getByRole('button', { name: 'Clear input' }));
		expect(field.value).toBe('');
		expect(screen.queryByRole('button', { name: 'Clear input' })).not.toBeInTheDocument();
	});

	it('derives indeterminate and syncs/inverts child toggles via Toggle linked prop', () => {
		function LinkedHarness() {
			const [a, setA] = useState(true);
			const [b, setB] = useState(false);
			return (
				<div>
					<Toggle variant="check" checked={a} onCheckedChange={setA} label="Item A" />
					<Toggle variant="circle" checked={b} onCheckedChange={setB} label="Item B" />
					<Toggle
						variant="check"
						linked={[
							[a, setA],
							[b, setB],
						]}
						label="Select all"
					/>
				</div>
			);
		}

		render(<LinkedHarness />);
		const allBox = screen.getByLabelText('Select all') as HTMLInputElement;
		const boxA = screen.getByLabelText('Item A') as HTMLInputElement;
		const boxB = screen.getByLabelText('Item B') as HTMLInputElement;

		// 10 -> indeterminate (mixed)
		expect(allBox.checked).toBe(false);
		expect(allBox.indeterminate).toBe(true);
		expect(allBox).toHaveAttribute('aria-checked', 'mixed');

		// Click indeterminate -> aligns all to true (11)
		fireEvent.click(allBox);
		expect(boxA.checked).toBe(true);
		expect(boxB.checked).toBe(true);
		expect(allBox.checked).toBe(true);
		expect(allBox.indeterminate).toBe(false);

		// Click checked -> inverts all to false (00)
		fireEvent.click(allBox);
		expect(boxA.checked).toBe(false);
		expect(boxB.checked).toBe(false);
		expect(allBox.checked).toBe(false);
		expect(allBox.indeterminate).toBe(false);

		// Toggle B only -> 01 -> indeterminate again
		fireEvent.click(boxB);
		expect(allBox.indeterminate).toBe(true);
	});

	it('supports Badge variants (primary/secondary), shapes, sizes, ghost, custom role color, and deletable/onDelete', () => {
		const onDelete = vi.fn();
		render(
			<div>
				<Badge variant="primary">Primary</Badge>
				<Badge variant="secondary">Secondary</Badge>
				<Badge color="#8b7cf6" dot shape="squircle" size="lg" onDelete={onDelete} deleteLabel="Remove Admin">
					Admin
				</Badge>
			</div>
		);

		expect(screen.getByText('Primary')).toBeInTheDocument();
		expect(screen.getByText('Secondary')).toBeInTheDocument();
		expect(screen.getByText('Admin')).toBeInTheDocument();
		const removeBtn = screen.getByRole('button', { name: 'Remove Admin' });
		fireEvent.click(removeBtn);
		expect(onDelete).toHaveBeenCalledTimes(1);
	});

	it('lights up required Input, Selector, Toggle, and submit Button on client-side form validation', () => {
		const onSubmit = vi.fn();

		function FormHarness() {
			const [name, setName] = useState('');
			const [region, setRegion] = useState('');
			const [accepted, setAccepted] = useState(false);

			return (
				<form
					onSubmit={(e) => {
						e.preventDefault();
						onSubmit();
					}}>
					<Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" />
					<Selector
						required
						label="Region"
						value={region}
						onChange={setRegion}
						options={[{ value: 'ams', label: 'Amsterdam' }]}
					/>
					<Toggle variant="check" required checked={accepted} onCheckedChange={setAccepted} label="Accept Terms" />
					<Button type="submit">Create</Button>
				</form>
			);
		}

		render(<FormHarness />);
		const nameInput = screen.getByPlaceholderText('Project name');
		const regionBtn = screen.getByRole('button', { name: 'Region' });
		const termsCheck = screen.getByLabelText(/Accept Terms/i);
		const submitBtn = screen.getByRole('button', { name: 'Create' });

		// Before interaction, fields are NOT prematurely marked aria-invalid="true"
		expect(nameInput).toHaveAttribute('aria-invalid', 'false');
		expect(regionBtn).toHaveAttribute('aria-invalid', 'false');
		expect(termsCheck).toHaveAttribute('aria-invalid', 'false');

		// Clicking submit triggers invalid on every empty required control
		fireEvent.click(submitBtn);
		expect(onSubmit).not.toHaveBeenCalled();
		expect(nameInput).toHaveAttribute('aria-invalid', 'true');
		expect(regionBtn).toHaveAttribute('aria-invalid', 'true');
		expect(termsCheck).toHaveAttribute('aria-invalid', 'true');
		expect(submitBtn.className).toContain('--accent-red');

		// Fixing a field clears aria-invalid immediately
		fireEvent.change(nameInput, { target: { value: 'xernerx-api' } });
		expect(nameInput).toHaveAttribute('aria-invalid', 'false');
		fireEvent.click(termsCheck);
		expect(termsCheck).toHaveAttribute('aria-invalid', 'false');
	});

	it('renders label and labelPosition (prefix, top, suffix, under) across Button, Input, Selector, and Toggle', () => {
		render(
			<div>
				<Input label="Top Label" labelPosition="top" placeholder="top-input" />
				<Input label="Prefix Label" labelPosition="prefix" placeholder="prefix-input" />
				<Input label="Under Label" labelPosition="under" placeholder="under-input" />
				<Selector label="Suffix Label" labelPosition="suffix" value="a" onChange={() => {}} options={[{ value: 'a', label: 'Alpha' }]} />
				<Toggle variant="check" label="Before Check" labelPosition="prefix" checked={true} onCheckedChange={() => {}} />
				<Button label="Action" labelPosition="under">
					Run
				</Button>
			</div>
		);

		expect(screen.getByLabelText('Top Label')).toHaveAttribute('placeholder', 'top-input');
		expect(screen.getByLabelText('Prefix Label')).toHaveAttribute('placeholder', 'prefix-input');
		expect(screen.getByLabelText('Under Label')).toHaveAttribute('placeholder', 'under-input');
		expect(screen.getByLabelText('Suffix Label')).toBeInTheDocument();
		expect(screen.getByLabelText('Before Check')).toBeChecked();
		expect(screen.getByLabelText('Action')).toHaveTextContent('Run');
	});

	it('blocks form submission via setCustomValidity whenever error prop is set', () => {
		const onSubmit = vi.fn();

		function ErrorForm() {
			const [host, setHost] = useState('bad host!');
			const hasError = /[\s!]/.test(host) ? 'Invalid hostname' : undefined;
			return (
				<form
					onSubmit={(e) => {
						e.preventDefault();
						onSubmit();
					}}>
					<Input label="Host" value={host} onChange={(e) => setHost(e.target.value)} error={hasError} />
					<Button type="submit">Save</Button>
				</form>
			);
		}

		render(<ErrorForm />);
		const hostInput = screen.getByLabelText('Host');
		const saveBtn = screen.getByRole('button', { name: 'Save' });

		// Blocked while error is present
		fireEvent.click(saveBtn);
		expect(onSubmit).not.toHaveBeenCalled();

		// Fixing the value clears error & aria-invalid immediately (before blur) and allows submit
		fireEvent.change(hostInput, { target: { value: 'api.xernerx.com' } });
		expect(hostInput).toHaveAttribute('aria-invalid', 'false');
		fireEvent.click(saveBtn);
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('accepts children as a shorthand for label on Input, Selector, and Toggle', () => {
		render(
			<div>
				<Input placeholder="child-input">Service Name</Input>
				<Selector value="a" onChange={() => {}} options={[{ value: 'a', label: 'Alpha' }]}>
					Deployment Region
				</Selector>
				<Toggle variant="check" checked={true} onCheckedChange={() => {}}>
					Accept Policy
				</Toggle>
			</div>
		);

		expect(screen.getByLabelText('Service Name')).toHaveAttribute('placeholder', 'child-input');
		expect(screen.getByLabelText('Deployment Region')).toBeInTheDocument();
		expect(screen.getByLabelText('Accept Policy')).toBeChecked();
	});

	it('shows live invalid state immediately when clearing or editing a required input', () => {
		function LiveInput() {
			const [val, setVal] = useState('xernerx-api');
			return (
				<Input value={val} onChange={(e) => setVal(e.target.value)} min={3} max={24} clearable required>
					Service Name
				</Input>
			);
		}

		render(<LiveInput />);
		const field = screen.getByLabelText(/Service Name/i);
		expect(field).toHaveAttribute('aria-invalid', 'false');

		// Clearing immediately marks field invalid without needing blur or submit
		fireEvent.click(screen.getByRole('button', { name: 'Clear input' }));
		expect(field).toHaveAttribute('aria-invalid', 'true');
		expect(field.parentElement?.className).toContain('border-(--accent-red)');

		// Typing 3+ chars immediately clears invalid state
		fireEvent.change(field, { target: { value: 'api' } });
		expect(field).toHaveAttribute('aria-invalid', 'false');
	});

	it('validates Input match prop (string & RegExp) live with inline error message and valid check', () => {
		function MatchHarness() {
			const [val, setVal] = useState('');
			return <Input required match="DELETE" label="Confirm" value={val} onChange={(e) => setVal(e.target.value)} />;
		}

		const { container } = render(<MatchHarness />);
		const input = screen.getByLabelText(/Confirm/i);
		expect(input).toHaveAttribute('aria-invalid', 'false');

		// Typing wrong casing immediately triggers live error & inline message
		fireEvent.change(input, { target: { value: 'Delete' } });
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('Must match "DELETE"')).toBeInTheDocument();

		// Exact match clears error and renders green check
		fireEvent.change(input, { target: { value: 'DELETE' } });
		expect(input).toHaveAttribute('aria-invalid', 'false');
		expect(screen.queryByText('Must match "DELETE"')).not.toBeInTheDocument();
		expect(container.querySelector('[data-xrx-match-valid="true"]')).toBeInTheDocument();
	});

	it('supports Slider single & range variants, keyboard stepping, marks, and children label', () => {
		function SliderHarness() {
			const [val, setVal] = useState(50);
			const [range, setRange] = useState<[number, number]>([20, 80]);
			return (
				<div>
					<Slider value={val} onChange={setVal} min={0} max={100} step={10} unit="%" marks={[{ value: 100, label: 'Max' }]}>
						Volume
					</Slider>
					<Slider variant="range" value={range} onChange={setRange} min={0} max={100} step={5} unit="%">
						Window
					</Slider>
				</div>
			);
		}

		render(<SliderHarness />);
		const volumeThumb = screen.getByRole('slider', { name: 'Volume' });
		expect(volumeThumb).toHaveAttribute('aria-valuenow', '50');
		fireEvent.keyDown(volumeThumb, { key: 'ArrowRight' });
		expect(volumeThumb).toHaveAttribute('aria-valuenow', '60');
		fireEvent.click(screen.getByRole('button', { name: 'Max' }));
		expect(volumeThumb).toHaveAttribute('aria-valuenow', '100');

		const minThumb = screen.getByRole('slider', { name: 'Window (minimum)' });
		const maxThumb = screen.getByRole('slider', { name: 'Window (maximum)' });
		fireEvent.keyDown(minThumb, { key: 'ArrowRight' });
		fireEvent.keyDown(maxThumb, { key: 'ArrowLeft' });
		expect(minThumb).toHaveAttribute('aria-valuenow', '25');
		expect(maxThumb).toHaveAttribute('aria-valuenow', '75');
	});

	it('snaps Slider strictly between non-uniform marks when snapToMarks is enabled', () => {
		function SnapHarness() {
			const [val, setVal] = useState(16);
			const [range, setRange] = useState<[number, number]>([8, 64]);
			return (
				<div>
					<Slider value={val} onChange={setVal} min={0} max={128} marks={[2, 8, 16, 64, 128]} snapToMarks>
						Workers
					</Slider>
					<Slider variant="range" value={range} onChange={setRange} min={0} max={128} marks={[2, 8, 16, 64, 128]} snapToMarks>
						Limits
					</Slider>
				</div>
			);
		}

		render(<SnapHarness />);
		const workers = screen.getByRole('slider', { name: 'Workers' });
		expect(workers).toHaveAttribute('aria-valuenow', '16');
		fireEvent.keyDown(workers, { key: 'ArrowRight' });
		expect(workers).toHaveAttribute('aria-valuenow', '64');
		fireEvent.keyDown(workers, { key: 'ArrowRight' });
		expect(workers).toHaveAttribute('aria-valuenow', '128');
		fireEvent.keyDown(workers, { key: 'Home' });
		expect(workers).toHaveAttribute('aria-valuenow', '2');

		const minThumb = screen.getByRole('slider', { name: 'Limits (minimum)' });
		const maxThumb = screen.getByRole('slider', { name: 'Limits (maximum)' });
		fireEvent.keyDown(minThumb, { key: 'ArrowRight' });
		expect(minThumb).toHaveAttribute('aria-valuenow', '16');
		fireEvent.keyDown(maxThumb, { key: 'ArrowLeft' });
		expect(maxThumb).toHaveAttribute('aria-valuenow', '16');
		fireEvent.keyDown(minThumb, { key: 'ArrowRight' });
		expect(minThumb).toHaveAttribute('aria-valuenow', '16');
	});

	it('wires animate and glow onto Progress bar and ring variants from ThemeProvider', () => {
		const { container } = render(
			<ThemeProvider defaultAnimate="linear" defaultGlow="pulse">
				<Progress value={68} gradient animate glow label="Deploy" />
				<Progress variant="ring" value={68} gradient animate glow label="Build" />
			</ThemeProvider>
		);
		const bar = container.querySelector('progress[data-progress-variant="bar"]');
		expect(bar).toHaveAttribute('data-animate', 'linear');
		expect(bar).toHaveAttribute('data-glow', 'pulse');
		expect(bar?.className).toContain('xrx-glow-pulse');

		const ring = container.querySelector('[data-progress-variant="ring"]');
		expect(ring).toHaveAttribute('data-animate', 'linear');
		expect(ring).toHaveAttribute('data-glow', 'pulse');
		const arc = ring?.querySelector('[data-progress-ring="primary"]');
		expect(arc?.getAttribute('class')).toContain('xrx-glow-pulse');
		expect(arc?.getAttribute('class')).toContain('xrx-animate-pulse');
	});

	it('wires gradient, animate, glow, and rounded-full circle variant onto Toggle', () => {
		const { container } = render(
			<ThemeProvider defaultShape="squircle" defaultAnimate="linear" defaultGlow="pulse">
				<Toggle variant="switch" checked gradient animate glow onCheckedChange={() => {}} label="Active" />
				<Toggle variant="circle" checked gradient animate glow onCheckedChange={() => {}} label="Round" />
				<Toggle variant="switch" checked={false} gradient animate glow onCheckedChange={() => {}} label="Off" />
			</ThemeProvider>
		);
		const animNodes = container.querySelectorAll('[data-animate="linear"]');
		expect(animNodes).toHaveLength(2);
		expect(animNodes[0]).toHaveAttribute('data-glow', 'pulse');
		expect(animNodes[0].className).toContain('xrx-glow-pulse');
		expect(animNodes[1].className).toContain('rounded-full');
		expect(animNodes[1].className).toContain('xrx-glow-pulse');
	});

	it('supports local 1-color and multi-stop accent overrides across UI primitives', () => {
		const { container } = render(
			<div>
				<Badge accent="#10b981">Emerald</Badge>
				<Badge accent="#8b7cf6 #ec4899 #f59e0b" gradient animate glow>
					Tri
				</Badge>
				<Button accent="#f59e0b #ef4444" gradient>
					Go
				</Button>
				<Progress variant="ring" value={70} accent="#06b6d4 #8b7cf6 #ec4899" gradient />
				<Slider value={40} onChange={() => {}} accent="#10b981" label="Vol" />
				<Toggle checked onCheckedChange={() => {}} accent="#ec4899 #8b7cf6" gradient label="Glow" />
			</div>
		);

		const badges = container.querySelectorAll('[data-xrx-badge]');
		expect((badges[0] as HTMLElement).style.getPropertyValue('--accent')).toBe('#10b981');
		expect((badges[1] as HTMLElement).style.getPropertyValue('--accent-2')).toBe('#ec4899');
		expect((badges[1] as HTMLElement).style.getPropertyValue('--accent-3')).toBe('#f59e0b');
		expect((badges[1] as HTMLElement).style.getPropertyValue('--accent-gradient')).toContain('#8b7cf6 0%, #ec4899 50%, #f59e0b 100%');
		expect((badges[1] as HTMLElement).style.getPropertyValue('--accent-contrast')).toBe('#fafafa');

		const btn = screen.getByRole('button', { name: 'Go' });
		expect(btn.style.getPropertyValue('--accent-1')).toBe('#f59e0b');
		expect(btn.style.getPropertyValue('--accent-contrast')).toBe('#09090b');

		const stops = container.querySelectorAll('linearGradient stop');
		expect(stops).toHaveLength(3);
		expect(stops[1]).toHaveAttribute('stop-color', '#8b7cf6');
	});

	it('supports gradient, animate, glow, and custom accent on Tooltip portal', () => {
		render(
			<ThemeProvider defaultAnimate="linear" defaultGlow="pulse">
				<Tooltip open content="Glowing tip" accent="#8b7cf6 #ec4899 #f59e0b" gradient animate glow>
					<Button>Trigger</Button>
				</Tooltip>
			</ThemeProvider>
		);
		const tip = screen.getByRole('tooltip');
		const surface = tip.firstElementChild as HTMLElement;
		expect(surface).toHaveAttribute('data-animate', 'linear');
		expect(surface).toHaveAttribute('data-glow', 'pulse');
		expect(surface.className).toContain('xrx-animate-linear');
		expect(surface.className).toContain('xrx-glow-pulse');
		expect(surface.style.getPropertyValue('--accent-1')).toBe('#8b7cf6');
		expect(surface.style.getPropertyValue('--accent-3')).toBe('#f59e0b');
	});

	it('supports Slider fill={false} for scale settings and dedicated Progress bar, ring, and double-ring variants', () => {
		const { container } = render(
			<div>
				<Slider value={14} onChange={() => {}} min={10} max={20} unit="rem" fill={false}>
					Font Size
				</Slider>
				<Progress value={68} min={0} max={100} accent="success">
					Build Progress
				</Progress>
				<Progress indeterminate label="Uploading assets" />
				<Progress variant="ring" value={74} label="Storage" />
				<Progress variant="double-ring" value={64} secondaryValue={24} secondaryLabel="Service" label="CPU" color="#f97316" secondaryColor="#e879f9">
					64%
				</Progress>
			</div>
		);

		// fill={false} slider omits fill segment
		expect(screen.getAllByRole('slider')).toHaveLength(1);
		expect(container.querySelectorAll('[data-slider-fill="true"]')).toHaveLength(0);

		// Native <progress> bar, indeterminate bar, circular ring & Panel-style double-ring
		const bar = screen.getByRole('progressbar', { name: 'Build Progress' });
		expect(bar.tagName).toBe('PROGRESS');
		expect(bar).toHaveAttribute('value', '68');
		expect(bar).toHaveAttribute('aria-valuetext', '68%');

		const indet = screen.getByRole('progressbar', { name: 'Uploading assets' });
		expect(indet).not.toHaveAttribute('value');

		const ring = screen.getByRole('progressbar', { name: 'Storage' });
		expect(ring).toHaveAttribute('value', '74');
		expect(container.querySelector('[data-progress-variant="ring"]')).toBeInTheDocument();

		const doubleRing = screen.getByRole('progressbar', { name: 'CPU' });
		expect(doubleRing).toHaveAttribute('aria-valuetext', '64% (Service: 24%)');
		expect(container.querySelector('[data-progress-variant="double-ring"]')).toBeInTheDocument();
		expect(container.querySelector('[data-progress-ring="primary"]')).toBeInTheDocument();
		expect(container.querySelector('[data-progress-ring="secondary"]')).toBeInTheDocument();
	});

	it('renders accessible Tooltip with role="tooltip", shortcut keycaps, and Escape dismissal', async () => {
		render(
			<Tooltip content="Toggle sidebar" shortcut="Ctrl + B" position="right" variant="primary" delay={0}>
				<Button>Sidebar</Button>
			</Tooltip>
		);

		const trigger = screen.getByRole('button', { name: 'Sidebar' });
		fireEvent.mouseEnter(trigger);

		const tip = screen.getByRole('tooltip');
		expect(tip).toHaveTextContent('Toggle sidebar');
		expect(tip).toHaveTextContent('Ctrl + B');

		fireEvent.keyDown(window, { key: 'Escape' });
		await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
	});

	it('renders Divider with horizontal/vertical orientation and labeled children', () => {
		render(
			<div>
				<Divider variant="dashed">OR</Divider>
				<Divider orientation="vertical" variant="muted" />
			</div>
		);

		const separators = screen.getAllByRole('separator');
		expect(separators).toHaveLength(2);
		expect(separators[0]).toHaveAttribute('aria-orientation', 'horizontal');
		expect(separators[0]).toHaveTextContent('OR');
		expect(separators[1]).toHaveAttribute('aria-orientation', 'vertical');
	});

	it('supports Card variants, structured slots, and collapsible accordion mode', async () => {
		render(
			<Card variant="primary" collapsible title="Expandable Details" footer={<span>Card footer</span>}>
				<span>Hidden body</span>
			</Card>
		);

		const trigger = screen.getByRole('button', { name: 'Expandable Details' });
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(screen.queryByText('Hidden body')).not.toBeInTheDocument();

		fireEvent.click(trigger);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByText('Hidden body')).toBeInTheDocument();
		expect(screen.getByText('Card footer')).toBeInTheDocument();
	});

	it('renders Spinner variants/tones and Kbd keycaps', () => {
		render(
			<div>
				<Spinner variant="dots" accent="success" label="Deploying..." />
				<Kbd keys={['Ctrl', 'Shift', 'P']} variant="primary" />
			</div>
		);

		expect(screen.getByRole('status')).toHaveTextContent('Deploying...');
		expect(screen.getByText('Ctrl')).toBeInTheDocument();
		expect(screen.getByText('Shift')).toBeInTheDocument();
		expect(screen.getByText('P')).toBeInTheDocument();
	});

	it('renders semantic Table primitives with accessible sortable header buttons', () => {
		const onSort = vi.fn();
		render(
			<Table ariaLabel="Deployments" striped stickyHeader>
				<TableHead>
					<TableRow>
						<TableHeader sortable sortDirection="ascending" onSort={onSort}>
							Service
						</TableHeader>
						<TableHeader align="right">Port</TableHeader>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow selected>
						<TableCell>xernerx-api</TableCell>
						<TableCell align="right" numeric>
							4060
						</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		);

		expect(screen.getByRole('region', { name: 'Deployments' })).toBeInTheDocument();
		const sortHeader = screen.getByRole('columnheader', { name: 'Service' });
		expect(sortHeader).toHaveAttribute('aria-sort', 'ascending');
		fireEvent.click(screen.getByRole('button', { name: 'Service' }));
		expect(onSort).toHaveBeenCalledTimes(1);
		expect(screen.getByText('xernerx-api')).toBeInTheDocument();
	});

	it('opens TableHeader column filter popover directly from the header icon', () => {
		render(
			<Table ariaLabel="Filtered Table">
				<TableHead>
					<TableRow>
						<TableHeader filterable filterActive filterContent={<span>Column filter body</span>}>
							Status
						</TableHeader>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow>
						<TableCell>Healthy</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		);

		fireEvent.click(screen.getByRole('button', { name: 'Filter Status' }));
		expect(screen.getByRole('dialog', { name: 'Filter Status' })).toHaveTextContent('Column filter body');
	});

	it('supports built-in selectable checkbox column with indeterminate select-all directly on Table', () => {
		const onSelectionChange = vi.fn();
		render(
			<Table ariaLabel="Selectable Table" selectable defaultSelectedIds={['a']} onSelectionChange={onSelectionChange}>
				<TableHead>
					<TableRow>
						<TableHeader>Service</TableHeader>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow rowId="a">
						<TableCell>xernerx-api</TableCell>
					</TableRow>
					<TableRow rowId="b">
						<TableCell>panel-daemon</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		);

		const selectAll = screen.getByLabelText('Select all rows') as HTMLInputElement;
		const rowA = screen.getByLabelText('Select row a') as HTMLInputElement;
		const rowB = screen.getByLabelText('Select row b') as HTMLInputElement;

		expect(rowA.checked).toBe(true);
		expect(rowB.checked).toBe(false);
		expect(selectAll.indeterminate).toBe(true);

		// Clicking indeterminate select-all selects every row
		fireEvent.click(selectAll);
		expect(onSelectionChange).toHaveBeenLastCalledWith(['a', 'b']);
		expect(rowB.checked).toBe(true);
		expect(selectAll.checked).toBe(true);

		// Clicking checked select-all clears selection
		fireEvent.click(selectAll);
		expect(onSelectionChange).toHaveBeenLastCalledWith([]);
		expect(rowA.checked).toBe(false);
	});

	it('supports Input color, otp, and tags variants', () => {
		const onComplete = vi.fn();
		function InputVariantsHarness() {
			const [color, setColor] = useState('#8b7cf6');
			const [otp, setOtp] = useState('');
			const [tags, setTags] = useState(['nextjs', 'docker']);
			return (
				<div>
					<Input variant="color" label="Accent" value={color} onChange={(e) => setColor(e.target.value)} />
					<Input variant="otp" label="Code" length={4} value={otp} onChange={(e) => setOtp(e.target.value)} onComplete={onComplete} />
					<Input variant="tags" label="Tags" tags={tags} onTagsChange={setTags} max={4} />
				</div>
			);
		}

		render(<InputVariantsHarness />);

		// Color picker opens custom popover & updates via preset swatch
		fireEvent.click(screen.getByRole('button', { name: 'Open color picker' }));
		expect(screen.getByRole('dialog', { name: 'Color picker' })).toBeInTheDocument();
		const colorField = screen.getByLabelText('Accent') as HTMLInputElement;
		expect(colorField.value).toBe('#8b7cf6');

		// OTP single accessible input fires onComplete when filled
		const otpField = screen.getByLabelText('Code') as HTMLInputElement;
		fireEvent.change(otpField, { target: { value: '4829' } });
		expect(onComplete).toHaveBeenCalledWith('4829');

		// Tags adds & removes Xernerx Badge chips
		const tagsField = screen.getByLabelText('Tags');
		fireEvent.change(tagsField, { target: { value: 'redis' } });
		fireEvent.keyDown(tagsField, { key: 'Enter' });
		expect(screen.getByText('redis')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Remove docker' }));
		expect(screen.queryByText('docker')).not.toBeInTheDocument();
	});

	it('supports Selector variant="menu" action dropdown with custom trigger and per-item onSelect', () => {
		const onDuplicate = vi.fn();
		const onDelete = vi.fn();
		render(
			<Selector
				variant="menu"
				trigger={<Button size="sm">Actions</Button>}
				options={[
					{ value: 'dup', label: 'Duplicate', shortcut: 'Ctrl+D', onSelect: onDuplicate },
					{ value: 'del', label: 'Delete', danger: true, divider: true, onSelect: onDelete },
				]}
			/>
		);

		fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
		expect(screen.getByRole('menu')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('menuitem', { name: /Duplicate/i }));
		expect(onDuplicate).toHaveBeenCalledTimes(1);
	});

	it('supports custom trigger and align on Selector variant="multi"', () => {
		function MultiTriggerHarness() {
			const [picked, setPicked] = useState<string[]>([]);
			return (
				<Selector
					variant="multi"
					align="right"
					value={picked}
					onChange={setPicked}
					options={[
						{ value: 'healthy', label: 'Healthy' },
						{ value: 'warming', label: 'Warming' },
					]}
					trigger={<Button size="sm">Filter Status</Button>}
				/>
			);
		}

		render(<MultiTriggerHarness />);
		fireEvent.click(screen.getByRole('button', { name: 'Filter Status' }));
		expect(screen.getByRole('listbox')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('option', { name: 'Warming' }));
		expect(screen.getByRole('option', { name: 'Warming' })).toHaveAttribute('aria-selected', 'true');
	});

	it('supports shape="square" (rounded-none) across primitives', () => {
		render(
			<div>
				<Button shape="square">Square Btn</Button>
				<Input shape="square" placeholder="Square Input" />
				<Badge shape="square">Square Badge</Badge>
				<Kbd shape="square">K</Kbd>
			</div>
		);

		expect(screen.getByRole('button', { name: 'Square Btn' }).className).toContain('rounded-none');
		expect(screen.getByPlaceholderText('Square Input').className).toContain('rounded-none');
		expect(screen.getByText('Square Badge').parentElement?.className).toContain('rounded-none');
		expect(screen.getByText('K').className).toContain('rounded-none');
	});

	it('renders Heading levels, eyebrow, subtitle, badge, and anchor copy button', () => {
		render(
			<Heading as="h1" id="overview" anchor eyebrow="Design System" subtitle="Unified primitives" badge={<Badge size="sm">v0.1.0</Badge>}>
				Xernerx UI
			</Heading>
		);

		const h1 = screen.getByRole('heading', { level: 1, name: 'Xernerx UI' });
		expect(h1).toHaveAttribute('id', 'overview');
		expect(screen.getByText('Design System')).toBeInTheDocument();
		expect(screen.getByText('Unified primitives')).toBeInTheDocument();
		expect(screen.getByText('v0.1.0')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Copy link to Xernerx UI' })).toBeInTheDocument();
	});

	it('applies var(--accent-gradient) across Button, Badge, Heading, Card, Slider, Progress, and Divider when gradient is enabled', () => {
		const { container } = render(
			<Card gradient>
				<Heading as="h2" gradient>
					Journey
				</Heading>
				<Button gradient>Launch</Button>
				<Badge gradient>Pro</Badge>
				<Slider value={60} onChange={() => {}} gradient />
				<Progress value={60} gradient label="Gradient Bar" />
				<Progress variant="ring" value={60} gradient label="Gradient Ring" />
				<Divider gradient />
			</Card>
		);

		expect(screen.getByRole('heading', { name: 'Journey' }).style.backgroundImage).toContain('var(--accent-gradient)');
		expect(screen.getByRole('button', { name: 'Launch' }).style.backgroundImage).toContain('var(--accent-gradient)');
		expect(screen.getByText('Pro').parentElement?.style.backgroundImage).toContain('var(--accent-gradient)');
		expect(container.querySelector('[data-slider-fill="true"]')?.getAttribute('style')).toContain('var(--accent-gradient)');
		expect(container.querySelector('[data-progress-variant="bar"]')?.getAttribute('data-progress-fill')).toBe('gradient');
		expect(container.querySelector('[data-progress-ring="primary"]')?.getAttribute('stroke')).toContain('url(#');
	});

	it('renders ScrollArea as an overlay scrollbar container with default accent tone, shape, gradient, and custom draggable thumb', () => {
		const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
			cb(0);
			return 1;
		});
		try {
			const { container } = render(
				<ScrollArea orientation="vertical" shape="squircle" gradient hint="fade" maxHeight="16rem" fadeSize="2rem" aria-label="Activity log">
					<div style={{ height: '40rem' }}>Scrollable rows</div>
				</ScrollArea>
			);

			const root = container.querySelector('[data-xrx-scroll-area]') as HTMLElement;
			const viewport = container.querySelector('[data-xrx-scroll-viewport]') as HTMLElement;
			expect(root).toBeTruthy();
			expect(viewport).toBeTruthy();
			expect(root).toHaveAttribute('data-orientation', 'vertical');
			expect(root).toHaveAttribute('data-visibility', 'always');
			expect(root).toHaveAttribute('data-accent', 'accent');
			expect(root).toHaveAttribute('data-shape', 'squircle');
			expect(root).toHaveAttribute('data-gradient', 'true');
			expect(root.className).toContain('[corner-shape:squircle]');
			expect(viewport).toHaveAttribute('tabindex', '0');
			expect(viewport.className).toContain('no-scrollbar');
			expect(viewport.style.overscrollBehavior).toBe('contain');
			expect(viewport.style.maxHeight).toBe('16rem');
			expect(viewport.style.getPropertyValue('--xrx-fade-size')).toBe('2rem');

			// Simulate vertical overflow and scroll position -> custom overlay scrollbar appears and updates thumb position
			Object.defineProperty(viewport, 'scrollHeight', { value: 640, configurable: true });
			Object.defineProperty(viewport, 'clientHeight', { value: 256, configurable: true });
			Object.defineProperty(viewport, 'scrollTop', { value: 192, configurable: true, writable: true });

			fireEvent.scroll(viewport);

			const scrollbar = container.querySelector('[role="scrollbar"]') as HTMLElement;
			const thumb = container.querySelector('[data-xrx-scroll-thumb="vertical"]') as HTMLElement;
			expect(scrollbar).toBeTruthy();
			expect(scrollbar).toHaveAttribute('aria-orientation', 'vertical');
			expect(thumb).toBeTruthy();
			expect(thumb.className).toContain('[corner-shape:squircle]');
			expect(thumb.style.backgroundImage).toContain('var(--accent-gradient)');
			expect(viewport.dataset.moreStart).toBe('true');
			expect(viewport.dataset.moreEnd).toBe('true');

			viewport.scrollTop = 384;
			fireEvent.scroll(viewport);
			expect(viewport.dataset.moreStart).toBe('true');
			expect(viewport.dataset.moreEnd).toBe('false');
		} finally {
			rafSpy.mockRestore();
		}
	});

	it('applies universal animate profiles (linear, reverse, ping-pong, pulse, glow, enter) across Heading, Button, Badge, Card, Divider, and Slider', () => {
		const { container } = render(
			<div>
				<Heading as="h1" gradient animate="linear">
					Flow Heading
				</Heading>
				<Heading as="h2" animate="glow">
					Glow Heading
				</Heading>
				<Button gradient animate="reverse">
					Reverse Button
				</Button>
				<Button animate>Glow Default Button</Button>
				<Badge gradient animate="ping-pong">
					PingPong Badge
				</Badge>
				<Card gradient animate="pulse">
					Pulse Card
				</Card>
				<Divider gradient animate="linear" />
				<Slider value={60} onChange={() => {}} gradient animate="glow" />
			</div>
		);

		const h1 = screen.getByRole('heading', { name: 'Flow Heading' });
		expect(h1).toHaveAttribute('data-animate', 'linear');
		expect(h1.className).toContain('xrx-animate-linear');

		const h2 = screen.getByRole('heading', { name: 'Glow Heading' });
		expect(h2).toHaveAttribute('data-animate', 'glow');
		expect(h2.className).toContain('xrx-animate-glow');

		const revBtn = screen.getByRole('button', { name: 'Reverse Button' });
		expect(revBtn).toHaveAttribute('data-animate', 'reverse');
		expect(revBtn.className).toContain('xrx-animate-reverse');

		const glowBtn = screen.getByRole('button', { name: 'Glow Default Button' });
		expect(glowBtn).toHaveAttribute('data-animate', 'glow');
		expect(glowBtn.className).toContain('xrx-animate-glow');

		const badge = container.querySelector('[data-xrx-badge][data-animate="ping-pong"]');
		expect(badge).toBeTruthy();

		const card = container.querySelector('[data-xrx-surface][data-animate="pulse"]');
		expect(card).toBeTruthy();

		const divider = screen.getByRole('separator');
		expect(divider).toHaveAttribute('data-animate', 'linear');

		const sliderFill = container.querySelector('[data-slider-fill="true"]');
		expect(sliderFill).toHaveAttribute('data-animate', 'glow');
	});

	it('inherits global shape, animate, and gradient kill-switch from ThemeProvider while allowing local prop overrides', () => {
		try {
			const { container } = render(
				<ThemeProvider persist={false} defaultShape="square" defaultAnimate="glow" defaultGradient="none">
					<Button>Global Square Button</Button>
					<Button shape="pill">Local Pill Override</Button>
					<Heading as="h1" gradient animate>
						Global Glow Heading
					</Heading>
					<Heading as="h2" animate="pulse">
						Local Pulse Override
					</Heading>
				</ThemeProvider>
			);

			const globalBtn = screen.getByRole('button', { name: 'Global Square Button' });
			expect(globalBtn.className).toContain('rounded-none');

			const localBtn = screen.getByRole('button', { name: 'Local Pill Override' });
			expect(localBtn.className).toContain('rounded-full');

			const h1 = screen.getByRole('heading', { name: 'Global Glow Heading' });
			expect(h1).toHaveAttribute('data-animate', 'glow');
			expect(h1.className).toContain('xrx-animate-glow');
			// Global gradient="none" disables gradient text -> falls back cleanly to accent primary color
			expect(h1.className).toContain('text-(--accent)');

			const h2 = screen.getByRole('heading', { name: 'Local Pulse Override' });
			expect(h2).toHaveAttribute('data-animate', 'pulse');
			expect(container.querySelector('[data-animate="pulse"]')).toBeTruthy();
		} finally {
			const root = document.documentElement;
			root.style.removeProperty('--shape');
			root.style.removeProperty('--animate');
			root.style.removeProperty('--gradient');
			root.style.removeProperty('--glow');
			root.removeAttribute('data-shape');
			root.removeAttribute('data-animate');
			root.removeAttribute('data-gradient');
			root.removeAttribute('data-glow');
		}
	});

	it('composes gradient + animate + glow simultaneously and respects global --glow defaults and kill-switch', () => {
		try {
			const { container } = render(
				<ThemeProvider persist={false} defaultAnimate="linear" defaultGlow="pulse">
					<Heading as="h1" gradient animate glow>
						Gradient Animated Glow
					</Heading>
					<Button gradient animate="reverse" glow="static">
						Static Glow Button
					</Button>
					<Card gradient animate glow>
						Glowing Surface Card
					</Card>
				</ThemeProvider>
			);

			const h1 = screen.getByRole('heading', { name: 'Gradient Animated Glow' });
			expect(h1).toHaveAttribute('data-animate', 'linear');
			expect(h1).toHaveAttribute('data-glow', 'pulse');
			expect(h1.className).toContain('xrx-animate-linear');
			expect(h1.className).toContain('xrx-glow-pulse');

			const btn = screen.getByRole('button', { name: 'Static Glow Button' });
			expect(btn).toHaveAttribute('data-animate', 'reverse');
			expect(btn).toHaveAttribute('data-glow', 'static');
			expect(btn.className).toContain('xrx-animate-reverse');
			expect(btn.className).toContain('xrx-glow');

			const card = container.querySelector('[data-xrx-surface]') as HTMLElement;
			expect(card).toHaveAttribute('data-animate', 'linear');
			expect(card).toHaveAttribute('data-glow', 'pulse');
			expect(card.className).toContain('xrx-animate-linear');
			expect(card.className).toContain('xrx-glow-surface-pulse');
		} finally {
			const root = document.documentElement;
			root.style.removeProperty('--animate');
			root.style.removeProperty('--glow');
			root.removeAttribute('data-animate');
			root.removeAttribute('data-glow');
		}
	});

	it('defers Slider onChange until pointer release when commitOnRelease is enabled', () => {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { container } = render(
			<Slider label="UI Zoom" value={100} onChange={onChange} onChangeEnd={onChangeEnd} min={80} max={120} step={5} unit="%" commitOnRelease />
		);

		const sliderThumb = screen.getByRole('slider', { name: 'UI Zoom' });
		const track = container.querySelector('.group\\/slider') as HTMLElement;
		vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({
			left: 0,
			right: 100,
			width: 100,
			top: 0,
			bottom: 20,
			height: 20,
			x: 0,
			y: 0,
			toJSON: () => ({}),
		});

		// Dragging updates visual preview (aria-valuenow) smoothly without firing onChange yet
		fireEvent(track, new MouseEvent('pointerdown', { bubbles: true, clientX: 75 }));
		expect(sliderThumb).toHaveAttribute('aria-valuenow', '110');
		expect(onChange).not.toHaveBeenCalled();

		fireEvent(track, new MouseEvent('pointermove', { bubbles: true, clientX: 100 }));
		expect(sliderThumb).toHaveAttribute('aria-valuenow', '120');
		expect(onChange).not.toHaveBeenCalled();

		// Releasing pointer commits final value once
		fireEvent(track, new MouseEvent('pointerup', { bubbles: true, clientX: 100 }));
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(120);
		expect(onChangeEnd).toHaveBeenCalledWith(120);
	});

	it('supports ColorInput swatches and recent colors (including empty swatches=[] and deduplicated recent updates)', async () => {
		const onRecentChange = vi.fn();

		function ColorHarness() {
			const [color, setColor] = useState('#8b7cf6');
			const [recent, setRecent] = useState<string[]>(['#10b981', '#f59e0b']);
			return (
				<div>
					<Input
						variant="color"
						label="Brand"
						value={color}
						onChange={(e) => setColor(e.target.value)}
						swatches={['#14b8a6', '#f43f5e', '#dc2626']}
						recent={recent}
						onRecentChange={(next) => {
							onRecentChange(next);
							setRecent(next);
						}}
						maxRecent={3}
					/>
					<Input variant="color" label="NoSwatches" defaultValue="#ffffff" swatches={[]} persistRecent={false} />
				</div>
			);
		}

		render(<ColorHarness />);

		// Brand picker shows both Recent and Swatches sections
		fireEvent.click(screen.getAllByRole('button', { name: 'Open color picker' })[0]!);
		const dialog = screen.getByRole('dialog', { name: 'Color picker' });
		expect(dialog.querySelector('[data-color-section="recent"]')).toBeInTheDocument();
		expect(dialog.querySelector('[data-color-section="swatches"]')).toBeInTheDocument();

		// Clicking a swatch prepends it to recent and respects maxRecent=3
		fireEvent.click(screen.getByRole('button', { name: 'Select color #14b8a6' }));
		expect(onRecentChange).toHaveBeenLastCalledWith(['#14b8a6', '#10b981', '#f59e0b']);

		// Clicking an already-recent color moves it to the front without duplicates
		fireEvent.click(screen.getByRole('button', { name: 'Select recent color #f59e0b' }));
		expect(onRecentChange).toHaveBeenLastCalledWith(['#f59e0b', '#14b8a6', '#10b981']);

		// Close and open NoSwatches picker -> neither section renders
		fireEvent.keyDown(window, { key: 'Escape' });
		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Color picker' })).not.toBeInTheDocument());
		fireEvent.click(screen.getAllByRole('button', { name: 'Open color picker' })[1]!);
		const emptyDialog = screen.getByRole('dialog', { name: 'Color picker' });
		expect(emptyDialog.querySelector('[data-color-section="recent"]')).toBeNull();
		expect(emptyDialog.querySelector('[data-color-section="swatches"]')).toBeNull();
	});

	it('hides HSV canvas, hue bar, and HSV readout when ColorInput palette={false}', () => {
		render(<Input variant="color" label="SwatchesOnly" defaultValue="#8b7cf6" palette={false} persistRecent={false} />);
		fireEvent.click(screen.getByRole('button', { name: 'Open color picker' }));
		const dialog = screen.getByRole('dialog', { name: 'Color picker' });
		expect(dialog.querySelector('[aria-label="Color saturation and brightness"]')).toBeNull();
		expect(dialog.querySelector('[aria-label="Hue"]')).toBeNull();
		expect(dialog.querySelector('[data-color-section="swatches"]')).toBeInTheDocument();
	});

	it('syncs uncontrolled recent colors live across sibling ColorInputs sharing the same recentKey', async () => {
		const storageKey = 'xernerx_test_recent_sync';
		const memoryStore = new Map<string, string>();
		const mockStorage = {
			getItem: (k: string) => memoryStore.get(k) ?? null,
			setItem: (k: string, v: string) => {
				memoryStore.set(k, v);
			},
			removeItem: (k: string) => {
				memoryStore.delete(k);
			},
		};
		const prevDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
		Object.defineProperty(window, 'localStorage', { value: mockStorage, configurable: true });
		try {
			render(
				<div>
					<Input variant="color" label="Primary" defaultValue="#8b7cf6" recentKey={storageKey} swatches={['#14b8a6']} />
					<Input variant="color" label="Secondary" defaultValue="#a855f7" recentKey={storageKey} swatches={['#f43f5e']} />
				</div>
			);

			// Pick #14b8a6 inside Primary picker
			fireEvent.click(screen.getAllByRole('button', { name: 'Open color picker' })[0]!);
			fireEvent.click(screen.getByRole('button', { name: 'Select color #14b8a6' }));
			fireEvent.keyDown(window, { key: 'Escape' });
			await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Color picker' })).not.toBeInTheDocument());

			// Open Secondary picker without reloading -> #14b8a6 must already appear in Recent
			fireEvent.click(screen.getAllByRole('button', { name: 'Open color picker' })[1]!);
			const secondaryDialog = screen.getByRole('dialog', { name: 'Color picker' });
			expect(secondaryDialog.querySelector('[data-color-section="recent"]')).toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Select recent color #14b8a6' })).toBeInTheDocument();
		} finally {
			if (prevDescriptor) {
				Object.defineProperty(window, 'localStorage', prevDescriptor);
			}
		}
	});

	it('renders RadioGroup variants with native radio inputs, FormData, reset, error, iconOnly tooltips, and fallbacks', () => {
		const onChange = vi.fn();

		function RadioHarness() {
			const [status, setStatus] = useState<'playing' | 'finished' | 'dropped'>('finished');
			return (
				<form aria-label="Game form">
					<RadioGroup
						name="status"
						label="Play status"
						description="Choose your current status"
						variant="pill"
						value={status}
						onChange={(val) => {
							setStatus(val);
							onChange(val);
						}}
						options={[
							{ value: 'playing', label: 'Playing', color: '#38bdf8' },
							{ value: 'finished', label: 'Finished', color: '#10b981' },
							{ value: 'dropped', label: 'Dropped', disabled: true },
						]}
					/>
					<RadioGroup
						name="platform"
						label="Platform"
						variant="segmented"
						defaultValue="pc"
						gradient
						glow
						options={[
							{ value: 'pc', label: 'PC' },
							{ value: 'ps5', label: 'PS5' },
						]}
					/>
					<RadioGroup
						name="plan"
						label="Plan"
						variant="card"
						columns={2}
						defaultValue="pro"
						options={[
							{ value: 'free', label: 'Free', description: 'Personal projects' },
							{ value: 'pro', label: 'Pro', description: 'Team workspaces' },
						]}
					/>
					<RadioGroup
						ariaLabel="View mode"
						variant="segmented"
						iconOnly
						defaultValue="list"
						options={[
							{ value: 'grid', label: 'Grid', icon: <span>G</span> },
							{ value: 'list', label: 'List', icon: <span>L</span> },
						]}
					/>
					<RadioGroup
						label="Fallback group"
						variant={'invalid' as any}
						size={'xs' as any}
						shape={'hex' as any}
						required
						error="Pick one option"
						options={[
							{ value: 'a', label: 'Alpha' },
							{ value: 'b', label: 'Beta' },
						]}
					/>
				</form>
			);
		}

		render(<RadioHarness />);

		// Native radiogroup + legend + FormData support
		const statusGroup = screen.getByRole('radiogroup', { name: 'Play status' });
		expect(statusGroup).toBeInTheDocument();
		expect(screen.getByRole('radio', { name: 'Finished' })).toBeChecked();
		expect(screen.getByRole('radio', { name: 'Dropped' })).toBeDisabled();

		fireEvent.click(screen.getByRole('radio', { name: 'Playing' }));
		expect(onChange).toHaveBeenCalledWith('playing');

		const form = screen.getByRole('form', { name: 'Game form' }) as HTMLFormElement;
		expect(new FormData(form).get('status')).toBe('playing');
		expect(new FormData(form).get('platform')).toBe('pc');
		expect(new FormData(form).get('plan')).toBe('pro');

		// Form reset restores uncontrolled defaultValue
		fireEvent.click(screen.getByRole('radio', { name: 'PS5' }));
		expect(screen.getByRole('radio', { name: 'PS5' })).toBeChecked();
		fireEvent.reset(form);
		expect(screen.getByRole('radio', { name: 'PC' })).toBeChecked();

		// iconOnly exposes accessible labels on radio inputs
		expect(screen.getByRole('radio', { name: 'Grid' })).toBeInTheDocument();
		expect(screen.getByRole('radio', { name: 'List' })).toBeChecked();

		// Error state links aria-invalid and error message
		const fallbackGroup = screen.getByRole('radiogroup', { name: /Fallback group/i });
		expect(fallbackGroup).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('Pick one option')).toBeInTheDocument();
	});

	it('submits Slider and Selector values natively in FormData via name prop (and omits disabled controls)', () => {
		render(
			<form aria-label="Filter form">
				<Slider name="score" min={0} max={10} step={0.5} value={8.5} onChange={() => {}} />
				<Slider variant="range" name="range" min={0} max={10} value={[2, 8]} onChange={() => {}} />
				<Slider name="lockedScore" value={5} disabled onChange={() => {}} />
				<Selector
					name="sort"
					value="rating"
					onChange={() => {}}
					options={[
						{ value: 'recent', label: 'Recent' },
						{ value: 'rating', label: 'Rating' },
					]}
				/>
				<Selector
					variant="multi"
					name="roles"
					value={['owner', 'dev']}
					onChange={() => {}}
					options={[
						{ value: 'owner', label: 'Owner' },
						{ value: 'dev', label: 'Dev' },
						{ value: 'viewer', label: 'Viewer' },
					]}
				/>
				<Selector name="disabledSel" value="x" disabled onChange={() => {}} options={[{ value: 'x', label: 'X' }]} />
			</form>
		);

		const form = screen.getByRole('form', { name: 'Filter form' }) as HTMLFormElement;
		const data = new FormData(form);
		expect(data.get('score')).toBe('8.5');
		expect(data.getAll('range')).toEqual(['2', '8']);
		expect(data.get('lockedScore')).toBeNull();
		expect(data.get('sort')).toBe('rating');
		expect(data.getAll('roles')).toEqual(['owner', 'dev']);
		expect(data.get('disabledSel')).toBeNull();
	});

	it('renders Input variant="search" with type="search" and custom searchLabel, and textarea with autoResize', () => {
		const onSearch = vi.fn();
		render(
			<div>
				<Input variant="search" placeholder="Search games..." searchLabel="Find Art" onSearch={onSearch} />
				<Input variant="textarea" label="Notes" autoResize />
			</div>
		);

		const searchInput = screen.getByRole('searchbox');
		expect(searchInput).toHaveAttribute('type', 'search');
		fireEvent.change(searchInput, { target: { value: 'Hades' } });
		fireEvent.click(screen.getByRole('button', { name: 'Find Art' }));
		expect(onSearch).toHaveBeenCalledWith('Hades');

		const textarea = screen.getByLabelText('Notes');
		expect(textarea).toHaveAttribute('data-auto-resize', 'true');
		expect(textarea.className).toContain('[field-sizing:content]');
	});

	it('supports Table stickyFirstColumn, TableRowHeader, responsive @container cards, data-label, and backdrop overlay slot', () => {
		const { container } = render(
			<Table
				ariaLabel="Leaderboard"
				stickyHeader
				stickyFirstColumn
				responsive="lg"
				backdrop={<div data-testid="hero-backdrop" />}>
				<TableHead>
					<TableRow>
						<TableHeader>Game</TableHeader>
						<TableHeader>Story</TableHeader>
						<TableHeader align="right">Overall</TableHeader>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow>
						<TableRowHeader>Hades II</TableRowHeader>
						<TableCell label="Story" numeric>
							9.4
						</TableCell>
						<TableCell label="Overall" fullWidth align="right" numeric>
							9.6
						</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		);

		expect(container.querySelector('[data-xrx-table-container="lg"]')).toBeInTheDocument();
		expect(container.querySelector('[data-xrx-table-responsive="lg"]')).toHaveAttribute('data-xrx-table-sticky-col', 'true');
		expect(container.querySelector('[data-xrx-table-backdrop]')).toContainElement(screen.getByTestId('hero-backdrop'));

		const rowHeader = screen.getByRole('rowheader', { name: 'Hades II' });
		expect(rowHeader).toHaveAttribute('scope', 'row');
		expect(rowHeader.className).toContain('sticky');

		const storyCell = screen.getByRole('cell', { name: '9.4' });
		expect(storyCell).toHaveAttribute('data-label', 'Story');
		const overallCell = screen.getByRole('cell', { name: '9.6' });
		expect(overallCell).toHaveAttribute('data-xrx-full-width', 'true');
	});

	it('collapses icon-equipped Inputs into compact icon buttons with expand={true}, expands on click or Ctrl+K, and collapses on Escape when empty', async () => {
		render(
			<div>
				<Input variant="search" expand placeholder="Quick find..." />
				<Input variant="password" expand placeholder="Secret token..." />
				<Input variant="date" expand placeholder="Pick date..." />
				<Input variant="time" expand placeholder="Pick time..." />
				<Input variant="color" expand placeholder="Pick color..." />
				<Input variant="tags" expand placeholder="Add tags..." />
			</div>
		);

		// All 6 icon-equipped inputs start collapsed with aria-expanded="false"
		const searchBtn = screen.getByRole('button', { name: 'Quick find...' });
		expect(searchBtn).toHaveAttribute('aria-expanded', 'false');
		expect(searchBtn).toHaveAttribute('data-xrx-input-expand', 'collapsed');
		expect(screen.getByRole('button', { name: 'Secret token...' })).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByRole('button', { name: 'Pick date...' })).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByRole('button', { name: 'Pick time...' })).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByRole('button', { name: 'Pick color...' })).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByRole('button', { name: 'Add tags...' })).toHaveAttribute('aria-expanded', 'false');

		// Ctrl + K expands the search input automatically
		fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
		const searchInput = await screen.findByPlaceholderText('Quick find...');
		expect(searchInput).toBeInTheDocument();

		// Escape while empty collapses back to the icon button
		fireEvent.keyDown(searchInput, { key: 'Escape' });
		expect(screen.getByRole('button', { name: 'Quick find...' })).toHaveAttribute('aria-expanded', 'false');

		// Clicking the icon expands it; typing keeps it open even on Escape
		fireEvent.click(screen.getByRole('button', { name: 'Quick find...' }));
		const expandedAgain = await screen.findByPlaceholderText('Quick find...');
		fireEvent.change(expandedAgain, { target: { value: 'pulse' } });
		fireEvent.keyDown(expandedAgain, { key: 'Escape' });
		expect(screen.getByPlaceholderText('Quick find...')).toHaveValue('pulse');
	});

	it('reveals ShortcutKeycap on collapsed expandable Input when holding Ctrl or Alt', async () => {
		const { container } = render(
			<ShortcutsProvider modifierHintDelay={0}>
				<Input variant="search" expand placeholder="Search playground" />
			</ShortcutsProvider>
		);

		expect(container.querySelector('[data-xrx-shortcut-keycap]')).toBeNull();

		fireEvent.keyDown(window, { key: 'Control', ctrlKey: true });
		expect(container.querySelector('[data-xrx-shortcut-keycap]')).toHaveTextContent('K');

		fireEvent.keyUp(window, { key: 'Control' });
		await waitFor(() => expect(container.querySelector('[data-xrx-shortcut-keycap]')).toBeNull());

		fireEvent.keyDown(window, { key: 'Alt', altKey: true });
		expect(container.querySelector('[data-xrx-shortcut-keycap]')).toHaveTextContent('K');
	});

	it('renders multi={n} ColorInput as a single gradient-mix icon with n simultaneous hue sliders inside one popout and FormData support', async () => {
		const onValuesChange = vi.fn();

		function MultiColorHarness() {
			const [pair, setPair] = useState(['#8b7cf6', '#a855f7']);
			return (
				<form aria-label="Colors form">
					<Input
						variant="color"
						name="stops"
						swatchOnly
						multi={2}
						aria-label="Accent colors"
						labels={['Primary', 'Secondary']}
						values={pair}
						onValuesChange={(next) => {
							onValuesChange(next);
							setPair(next);
						}}
						swatches={['#14b8a6', '#f43f5e']}
						persistRecent={false}
					/>
					<Input
						variant="color"
						swatchOnly
						multi={3}
						aria-label="Three stop gradient"
						defaultValues={['#ef4444', '#10b981', '#3b82f6']}
						persistRecent={false}
					/>
				</form>
			);
		}

		render(<MultiColorHarness />);

		// Single gradient-mix trigger button (not 2 separate swatch buttons)
		const trigger = screen.getByRole('button', { name: 'Accent colors' });
		expect(trigger).toHaveAttribute('data-xrx-color-multi', '2');
		const swatchSpan = trigger.querySelector('span');
		expect(swatchSpan?.getAttribute('style')).toContain('linear-gradient(135deg, #8b7cf6, #a855f7)');

		const form = screen.getByRole('form', { name: 'Colors form' }) as HTMLFormElement;
		expect(new FormData(form).getAll('stops')).toEqual(['#8b7cf6', '#a855f7']);

		// Opening the single trigger reveals the gradient mode label + BOTH hue sliders simultaneously inside one popout
		fireEvent.click(trigger);
		const dialog = screen.getByRole('dialog', { name: 'Color picker' });
		expect(dialog).toHaveTextContent('Custom stops');
		expect(dialog).toHaveTextContent('2 stops');
		expect(dialog.querySelectorAll('[data-color-slot-slider]')).toHaveLength(2);
		expect(screen.getByRole('slider', { name: 'Primary hue' })).toBeInTheDocument();
		const secondarySlider = screen.getByRole('slider', { name: 'Secondary hue' });
		expect(secondarySlider).toBeInTheDocument();

		// Adjusting Secondary hue slider updates only slot 1 while keeping slot 0 intact
		fireEvent.keyDown(secondarySlider, { key: 'ArrowRight' });
		expect(onValuesChange).toHaveBeenCalledTimes(1);
		const [afterHuePrimary, afterHueSecondary] = onValuesChange.mock.calls[0][0] as string[];
		expect(afterHuePrimary).toBe('#8b7cf6');
		expect(afterHueSecondary).not.toBe('#a855f7');

		// Picking a swatch now targets Secondary (the active slot after dragging its slider)
		fireEvent.click(screen.getByRole('button', { name: 'Select color #14b8a6' }));
		expect(onValuesChange).toHaveBeenLastCalledWith(['#8b7cf6', '#14b8a6']);
		expect(new FormData(form).getAll('stops')).toEqual(['#8b7cf6', '#14b8a6']);
		expect(swatchSpan?.getAttribute('style')).toContain('linear-gradient(135deg, #8b7cf6, #14b8a6)');

		// Close and wait for exit animation, then verify multi={3} renders 3-stop gradient icon + 3 simultaneous hue sliders
		fireEvent.click(trigger);
		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Color picker' })).not.toBeInTheDocument());
		const triTrigger = screen.getByRole('button', { name: 'Three stop gradient' });
		expect(triTrigger.querySelector('span')?.getAttribute('style')).toContain('linear-gradient(135deg, #ef4444, #10b981, #3b82f6)');
		fireEvent.click(triTrigger);
		const triDialog = screen.getByRole('dialog', { name: 'Color picker' });
		expect(triDialog.querySelectorAll('[data-color-slot-slider]')).toHaveLength(3);
	});

	it('renders menuTitle header inside Selector dropdown and inherits global ThemeProvider shape', () => {
		render(
			<ThemeProvider defaultShape="square">
				<Selector
					menuTitle="Global Shape"
					searchable
					value="squircle"
					onChange={() => {}}
					options={[
						{ value: 'square', label: 'Square' },
						{ value: 'squircle', label: 'Squircle' },
					]}
				/>
			</ThemeProvider>
		);

		fireEvent.click(screen.getByRole('button', { name: /Squircle/i }));
		expect(screen.getByText('Global Shape')).toBeInTheDocument();
		const listbox = screen.getByRole('listbox');
		expect(listbox).toHaveAttribute('data-shape', 'square');
		expect(listbox.className).toContain('rounded-none');
		expect(screen.getByRole('option', { name: 'Squircle' }).className).toContain('rounded-none');
		expect(screen.getByRole('textbox').className).toContain('rounded-none');
	});

	it('inherits global ThemeProvider shape across every inner element inside the ColorInput popout', () => {
		render(
			<ThemeProvider defaultShape="square">
				<Input variant="color" swatchOnly multi={2} aria-label="Theme gradient" defaultValues={['#ec4899', '#14b8a6']} swatches={['#8b7cf6']} persistRecent={false} />
			</ThemeProvider>
		);

		fireEvent.click(screen.getByRole('button', { name: 'Theme gradient' }));
		const dialog = screen.getByRole('dialog', { name: 'Color picker' });
		expect(dialog).toHaveAttribute('data-shape', 'square');
		expect(dialog.className).toContain('rounded-none');
		expect(dialog.querySelector('[data-color-section="gradient-preview"]')?.className).toContain('rounded-none');
		expect(dialog.querySelector('[data-color-slot-slider="0"]')?.className).toContain('rounded-none');
		expect(screen.getByRole('slider', { name: 'Color 1 hue' }).className).toContain('rounded-none');
		expect(screen.getByRole('button', { name: 'Select color #8b7cf6' }).className).toContain('rounded-none');
		expect(screen.getByRole('textbox', { name: 'Theme gradient' }).className).toContain('rounded-none');
	});

	it('supports gradient, animate, glow, and custom accent soft gradient vars on Input and Selector', () => {
		const { container } = render(
			<div>
				<Input placeholder="Styled input" gradient animate glow accent="#8b7cf6 #ec4899 #f59e0b" />
				<Input variant="search" placeholder="Find..." gradient animate glow />
				<Selector
					variant="multi"
					gradient
					animate
					glow
					accent="#10b981 #3b82f6"
					value={['a']}
					onChange={() => {}}
					options={[
						{ value: 'a', label: 'Alpha' },
						{ value: 'b', label: 'Beta' },
					]}
				/>
			</div>
		);

		const textInput = screen.getByPlaceholderText('Styled input');
		expect(textInput).toHaveAttribute('data-animate', 'linear');
		expect(textInput).toHaveAttribute('data-glow', 'pulse');
		expect(textInput.className).toContain('xrx-animate-linear');
		expect(textInput.className).toContain('xrx-glow-surface-pulse');
		expect(textInput.style.backgroundImage).toContain('var(--accent-gradient-loop-soft');
		const accentWrapper = textInput.parentElement;
		expect(accentWrapper?.style.getPropertyValue('--accent-gradient-soft')).toContain('#8b7cf6');
		expect(accentWrapper?.style.getPropertyValue('--accent-gradient-loop-soft')).toContain('#ec4899');

		const searchWrap = screen.getByPlaceholderText('Find...').parentElement;
		expect(searchWrap).toHaveAttribute('data-animate', 'linear');
		expect(searchWrap).toHaveAttribute('data-glow', 'pulse');
		const searchBtn = container.querySelector('button[aria-label="Find..."]') as HTMLButtonElement | null;
		expect(searchBtn?.style.backgroundImage).toContain('var(--accent-gradient-loop');

		const selectorBtn = screen.getByRole('button', { name: 'Alpha' });
		expect(selectorBtn).toHaveAttribute('data-animate', 'linear');
		expect(selectorBtn).toHaveAttribute('data-glow', 'pulse');
		expect(selectorBtn.className).toContain('xrx-glow-surface-pulse');
		expect(selectorBtn.style.backgroundImage).toContain('var(--accent-gradient-loop-soft');

		fireEvent.click(selectorBtn);
		const listbox = screen.getByRole('listbox');
		expect(listbox).toHaveAttribute('data-glow', 'pulse');
		expect(listbox.className).toContain('xrx-glow-surface-pulse');
		const selectedOpt = screen.getByRole('option', { name: 'Alpha' });
		expect(selectedOpt.style.backgroundImage).toContain('var(--accent-gradient-loop');
	});

	it('hides native number spinbuttons and supports vertical and horizontal themed stepper buttons', () => {
		function NumberHarness() {
			const [vert, setVert] = useState('10');
			const [horiz, setHoriz] = useState('5');
			return (
				<div>
					<Input variant="number" aria-label="Plain number" defaultValue="4060" />
					<Input variant="number" aria-label="Vertical number" stepper min={8} max={12} step={2} value={vert} onChange={(e) => setVert(e.target.value)} />
					<Input variant="number" aria-label="Horizontal number" stepper="horizontal" min={4} max={6} value={horiz} onChange={(e) => setHoriz(e.target.value)} />
				</div>
			);
		}

		render(<NumberHarness />);

		const plain = screen.getByLabelText('Plain number');
		expect(plain.className).toContain('[appearance:textfield]');
		expect(plain.className).toContain('tabular-nums');
		expect(plain).toHaveAttribute('inputmode', 'numeric');

		const vertInput = screen.getByLabelText('Vertical number') as HTMLInputElement;
		const vertBtns = vertInput.parentElement?.querySelectorAll('button[type="button"]') ?? [];
		expect(vertBtns).toHaveLength(2);
		fireEvent.click(vertBtns[0]!);
		expect(vertInput.value).toBe('12');
		expect(vertBtns[0]).toBeDisabled();
		fireEvent.click(vertBtns[1]!);
		expect(vertInput.value).toBe('10');

		const horizInput = screen.getByLabelText('Horizontal number') as HTMLInputElement;
		const decBtn = horizInput.parentElement?.querySelector('[data-xrx-input-stepper="horizontal-dec"]') as HTMLButtonElement;
		const incBtn = horizInput.parentElement?.querySelector('[data-xrx-input-stepper="horizontal-inc"]') as HTMLButtonElement;
		expect(horizInput.className).toContain('text-center');
		fireEvent.click(decBtn);
		expect(horizInput.value).toBe('4');
		expect(decBtn).toBeDisabled();
		fireEvent.click(incBtn);
		expect(horizInput.value).toBe('5');
	});

	it('applies custom accent CSS variable overrides on Divider', () => {
		render(<Divider gradient animate glow accent="#8b7cf6 #ec4899 #f59e0b" />);
		const sep = screen.getByRole('separator');
		expect(sep).toHaveAttribute('data-animate', 'linear');
		expect(sep).toHaveAttribute('data-glow', 'pulse');
		expect(sep.style.getPropertyValue('--accent-1')).toBe('#8b7cf6');
		expect(sep.style.getPropertyValue('--accent-2')).toBe('#ec4899');
		expect(sep.style.getPropertyValue('--accent-3')).toBe('#f59e0b');
		expect(sep.style.backgroundImage).toContain('var(--accent-gradient-loop');
	});

	it('applies custom accent CSS variable overrides on Card', () => {
		const { container } = render(<Card gradient animate glow accent="#10b981 #3b82f6" title="Custom Card" />);
		const card = container.firstElementChild as HTMLElement;
		expect(card).toHaveAttribute('data-animate', 'linear');
		expect(card).toHaveAttribute('data-glow', 'pulse');
		expect(card.style.getPropertyValue('--accent-1')).toBe('#10b981');
		expect(card.style.getPropertyValue('--accent-2')).toBe('#3b82f6');
		expect(card.style.backgroundImage).toContain('var(--accent-gradient-loop-soft');
	});

	it('includes themed hover border classes across non-ghost Card variants', () => {
		const { container } = render(
			<div>
				<Card title="Default" />
				<Card variant="danger" title="Danger" />
				<Card ghost title="Ghost" />
			</div>
		);
		const cards = container.firstElementChild?.children ?? [];
		expect((cards[0] as HTMLElement).className).toContain('hover:border-(--accent)/45');
		expect((cards[1] as HTMLElement).className).toContain('hover:border-(--accent-red)/55');
		expect((cards[2] as HTMLElement).className).not.toContain('hover:border-(--accent)/45');
	});

	it('supports composable border and borderVariant across box and control primitives', () => {
		const { container } = render(
			<div>
				<Card title="Spin Card" border="hover" borderVariant="spin" />
				<Card title="Dashed Card" border="always" borderVariant="dashed" />
				<Card title="Auto Spin" borderVariant="spin" />
				<Card title="No Border" border={false} />
				<Button border="hover" borderVariant="gradient">
					Hover Gradient
				</Button>
				<Input placeholder="Spin input" border="focus" borderVariant="spin" />
				<Input variant="textarea" placeholder="Grad area" border="always" borderVariant="gradient" />
				<Badge border="always" borderVariant="dotted">
					Dotted
				</Badge>
				<Selector
					border="hover"
					borderVariant="spin"
					value="a"
					onChange={() => {}}
					options={[{ value: 'a', label: 'Alpha' }]}
				/>
				<Toggle checked={false} onCheckedChange={() => {}} label="Card toggle" border="hover" borderVariant="gradient" />
				<ScrollArea border="hover" borderVariant="spin" maxHeight="8rem">
					<div>Item</div>
				</ScrollArea>
				<Table border="always" borderVariant="gradient">
					<TableBody>
						<TableRow>
							<TableCell>Row</TableCell>
						</TableRow>
					</TableBody>
				</Table>
				<Kbd border="always" borderVariant="dashed">
					K
				</Kbd>
			</div>
		);

		const spinCard = screen.getByText('Spin Card').closest('[data-xrx-surface]') as HTMLElement;
		expect(spinCard).toHaveAttribute('data-border', 'hover');
		expect(spinCard).toHaveAttribute('data-border-variant', 'spin');
		expect(spinCard.className).toContain('xrx-border-effect');
		expect(spinCard.className).toContain('xrx-border-spin');
		expect(spinCard.className).toContain('xrx-border-hover');

		const dashedCard = screen.getByText('Dashed Card').closest('[data-xrx-surface]') as HTMLElement;
		expect(dashedCard.className).toContain('xrx-border-dashed');
		expect(dashedCard.className).toContain('xrx-border-always');

		const autoSpinCard = screen.getByText('Auto Spin').closest('[data-xrx-surface]') as HTMLElement;
		expect(autoSpinCard).toHaveAttribute('data-border', 'always');
		expect(autoSpinCard).toHaveAttribute('data-border-variant', 'spin');

		const noBorderCard = screen.getByText('No Border').closest('[data-xrx-surface]') as HTMLElement;
		expect(noBorderCard).toHaveAttribute('data-border', 'none');
		expect(noBorderCard.className).toContain('xrx-border-none');

		const btn = screen.getByRole('button', { name: 'Hover Gradient' });
		expect(btn.className).toContain('xrx-border-effect');
		expect(btn.className).toContain('xrx-border-gradient');
		expect(btn.className).toContain('xrx-border-hover');

		const spinInput = screen.getByPlaceholderText('Spin input');
		expect(spinInput.className).toContain('border-transparent!');
		const spinInputWrap = spinInput.parentElement as HTMLElement;
		expect(spinInputWrap).toHaveAttribute('data-border', 'focus');
		expect(spinInputWrap).toHaveAttribute('data-border-variant', 'spin');
		expect(spinInputWrap.className).toContain('xrx-border-spin');

		const areaWrap = screen.getByPlaceholderText('Grad area').parentElement as HTMLElement;
		expect(areaWrap).toHaveAttribute('data-border', 'always');
		expect(areaWrap).toHaveAttribute('data-border-variant', 'gradient');

		const badge = screen.getByText('Dotted').closest('[data-xrx-badge]') as HTMLElement;
		expect(badge.className).toContain('xrx-border-dotted');

		const selectorBtn = screen.getByRole('button', { name: 'Alpha' });
		expect(selectorBtn.className).toContain('xrx-border-inset-inside');
		expect(selectorBtn.className).toContain('xrx-border-spin');

		const toggleCard = screen.getByText('Card toggle').closest('label') as HTMLElement;
		expect(toggleCard.className).toContain('xrx-border-gradient');
		expect(toggleCard.className).toContain('xrx-border-hover');

		const scrollArea = container.querySelector('[data-xrx-scroll-area]') as HTMLElement;
		expect(scrollArea.className).toContain('xrx-border-inset-inside');
		expect(scrollArea.className).toContain('border');
		expect(scrollArea.className).toContain('xrx-border-spin');

		const tableWrap = container.querySelector('[data-border-variant="gradient"] > div[role="region"]')?.parentElement as HTMLElement;
		expect(tableWrap?.className).toContain('xrx-border-inset-inside');
		expect(tableWrap?.className).toContain('xrx-border-gradient');

		const kbd = screen.getByText('K') as HTMLElement;
		expect(kbd.className).toContain('xrx-border-dashed');
	});

	it('remaps vertical wheel events to horizontal scrollLeft when wheelToHorizontal is enabled', () => {
		const { container } = render(
			<ScrollArea orientation="horizontal" wheelToHorizontal>
				<div>Wide content</div>
			</ScrollArea>
		);
		const root = container.querySelector('[data-xrx-scroll-area]') as HTMLElement;
		const vp = container.querySelector('[data-xrx-scroll-viewport]') as HTMLDivElement;
		expect(root).toHaveAttribute('data-wheel-horizontal', 'true');

		Object.defineProperty(vp, 'scrollWidth', { value: 600, configurable: true });
		Object.defineProperty(vp, 'clientWidth', { value: 200, configurable: true });
		vp.scrollLeft = 0;

		// At start scrolling up (deltaY < 0): hands off cleanly without preventDefault
		const upAtStart = new WheelEvent('wheel', { deltaY: -80, cancelable: true });
		vp.dispatchEvent(upAtStart);
		expect(upAtStart.defaultPrevented).toBe(false);

		// Scrolling down moves horizontally and prevents default vertical scroll
		const down = new WheelEvent('wheel', { deltaY: 120, cancelable: true });
		vp.dispatchEvent(down);
		expect(down.defaultPrevented).toBe(true);
		expect(vp.scrollLeft).toBe(120);

		// Shift+wheel is preserved untouched
		const shifted = new WheelEvent('wheel', { deltaY: 60, shiftKey: true, cancelable: true });
		vp.dispatchEvent(shifted);
		expect(shifted.defaultPrevented).toBe(false);
		expect(vp.scrollLeft).toBe(120);

		// Trackpad horizontal swipe (|deltaX| >= |deltaY|) is preserved untouched
		const swipe = new WheelEvent('wheel', { deltaX: 90, deltaY: 20, cancelable: true });
		vp.dispatchEvent(swipe);
		expect(swipe.defaultPrevented).toBe(false);

		// Reaches right edge and hands off cleanly back to page scroll
		const toEnd = new WheelEvent('wheel', { deltaY: 500, cancelable: true });
		vp.dispatchEvent(toEnd);
		expect(toEnd.defaultPrevented).toBe(true);
		expect(vp.scrollLeft).toBe(400);

		const pastEnd = new WheelEvent('wheel', { deltaY: 80, cancelable: true });
		vp.dispatchEvent(pastEnd);
		expect(pastEnd.defaultPrevented).toBe(false);
	});

	it('renders all 9 Spinner variants cleanly with role="status" and data-variant', () => {
		const variants = ['ring', 'dual-ring', 'orbit', 'pulse', 'dots', 'bars', 'grid', 'blocks', 'sweep'] as const;
		render(
			<div>
				{variants.map((v) => (
					<Spinner key={v} variant={v} label={v} />
				))}
			</div>
		);

		const statuses = screen.getAllByRole('status');
		expect(statuses).toHaveLength(9);
		variants.forEach((v, i) => {
			expect(statuses[i]).toHaveAttribute('data-variant', v);
		});
	});

	it('supports gradient, animate, glow, and custom accent on Kbd', () => {
		render(<Kbd keys={['Ctrl', 'K']} gradient animate glow accent="#8b7cf6 #ec4899" />);
		const ctrlKey = screen.getByText('Ctrl');
		expect(ctrlKey).toHaveAttribute('data-animate', 'linear');
		expect(ctrlKey).toHaveAttribute('data-glow', 'pulse');
		expect(ctrlKey.style.getPropertyValue('--accent-1')).toBe('#8b7cf6');
		expect(ctrlKey.style.getPropertyValue('--accent-2')).toBe('#ec4899');
		expect(ctrlKey.style.backgroundImage).toContain('var(--accent-gradient-loop');
	});

	it('pushes non-sortable TableHeader filterControl to the trailing edge with justify-between and consistent right padding', () => {
		const { rerender } = render(
			<Table size="md">
				<TableHead>
					<TableRow>
						<TableHeader filterControl={<button type="button">Filter</button>}>Status</TableHeader>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow>
						<TableCell>OK</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		);

		const labelSpan = screen.getByText('Status');
		const wrapper = labelSpan.parentElement as HTMLElement;
		expect(wrapper.className).toContain('justify-between');
		expect(labelSpan.className).toContain('flex-1');
		expect(labelSpan.className).toContain('text-left');

		rerender(
			<Table size="md">
				<TableHead>
					<TableRow>
						<TableHeader sortable align="center" filterControl={<button type="button">Filter</button>}>
							Status
						</TableHeader>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow>
						<TableCell>OK</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		);

		const sortWrapper = screen.getByRole('button', { name: 'Status' }).parentElement as HTMLElement;
		expect(sortWrapper.className).toContain('pr-4');
		expect(screen.getByRole('button', { name: 'Status' }).className).toContain('pl-4 pr-2');
		expect(screen.getByRole('button', { name: 'Status' }).className).not.toContain('px-4');
	});

	it('supports Button xs/icon-xs/icon-sm sizes, unstyled variant, inset focusRing, and Input bare mode with ref', () => {
		const inputRef = React.createRef<HTMLInputElement>();
		const areaRef = React.createRef<HTMLTextAreaElement>();
		render(
			<div>
				<Button size="xs">XS</Button>
				<Button size="icon-xs" aria-label="Tiny">
					×
				</Button>
				<Button size="icon-sm" aria-label="Compact">
					+
				</Button>
				<Button variant="unstyled" focusRing="inset" className="custom-row">
					Row Action
				</Button>
				<Input ref={inputRef} bare variant="search" placeholder="Embedded search" />
				<Input ref={areaRef} bare variant="textarea" placeholder="Embedded code" />
			</div>
		);

		expect(screen.getByRole('button', { name: 'XS' }).className).toContain('h-6');
		expect(screen.getByRole('button', { name: 'Tiny' }).className).toContain('h-5 w-5');
		expect(screen.getByRole('button', { name: 'Compact' }).className).toContain('h-7 w-7');

		const rowBtn = screen.getByRole('button', { name: 'Row Action' });
		expect(rowBtn.className).toContain('custom-row');
		expect(rowBtn.className).toContain('focus-visible:ring-inset');
		expect(rowBtn.className).not.toContain('h-10');

		expect(inputRef.current?.tagName).toBe('INPUT');
		expect(inputRef.current?.type).toBe('search');
		expect(areaRef.current?.tagName).toBe('TEXTAREA');
	});

	it('prevents stray scrollbars on compact segmented RadioGroup tracks and uses no-scrollbar when fullWidth', () => {
		const { container, rerender } = render(
			<RadioGroup
				variant="segmented"
				size="sm"
				iconOnly
				ariaLabel="Theme"
				value="dark"
				options={[
					{ value: 'light', label: 'Light', icon: <span>L</span> },
					{ value: 'dark', label: 'Dark', icon: <span>D</span> },
					{ value: 'system', label: 'System', icon: <span>S</span> },
				]}
			/>
		);

		const compactTrack = container.querySelector('[role="radiogroup"] > div');
		expect(compactTrack?.className).toContain('overflow-hidden');
		expect(compactTrack?.className).toContain('shrink-0');
		expect(compactTrack?.className).not.toContain('overflow-x-auto');

		rerender(
			<RadioGroup
				variant="segmented"
				size="sm"
				fullWidth
				ariaLabel="Mode"
				value="a"
				options={[
					{ value: 'a', label: 'Alpha' },
					{ value: 'b', label: 'Beta' },
				]}
			/>
		);
		const fullTrack = container.querySelector('[role="radiogroup"] > div');
		expect(fullTrack?.className).toContain('overflow-hidden');
		expect(fullTrack?.className).toContain('max-w-full');
		expect(fullTrack?.className).not.toContain('overflow-x-auto');

		rerender(
			<RadioGroup
				variant="segmented"
				size="sm"
				fullWidth
				collapseToSelector={false}
				ariaLabel="Mode"
				value="a"
				options={[
					{ value: 'a', label: 'Alpha' },
					{ value: 'b', label: 'Beta' },
				]}
			/>
		);
		const scrollTrack = container.querySelector('[role="radiogroup"] > div');
		expect(scrollTrack?.className).toContain('overflow-x-auto');
		expect(scrollTrack?.className).toContain('no-scrollbar');
		expect(scrollTrack?.className).not.toContain('[scrollbar-width:none]');
	});

	it('collapses horizontal segmented RadioGroup into a Selector when narrower than its options', () => {
		const onChange = vi.fn();
		const origClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
		const origScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
		let mockClientWidth = 180;

		Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
			configurable: true,
			get() {
				return mockClientWidth;
			},
		});
		Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
			configurable: true,
			get() {
				return this.tagName === 'DIV' && this.closest('fieldset') ? 260 : mockClientWidth;
			},
		});

		try {
			const { container, rerender } = render(
				<RadioGroup
					variant="segmented"
					size="sm"
					ariaLabel="Preview mode"
					value="both"
					onChange={onChange}
					options={[
						{ value: 'light', label: 'Light' },
						{ value: 'dark', label: 'Dark' },
						{ value: 'both', label: 'Both' },
					]}
				/>
			);

			expect(container.querySelector('[data-xrx-radio-collapsed="true"]')).toBeInTheDocument();
			expect(screen.queryByRole('radio')).not.toBeInTheDocument();
			fireEvent.click(screen.getByRole('button', { name: 'Both' }));
			fireEvent.click(screen.getByText('Dark'));
			expect(onChange).toHaveBeenCalledWith('dark');

			rerender(
				<RadioGroup
					variant="segmented"
					size="sm"
					collapseToSelector={false}
					ariaLabel="Preview mode"
					value="both"
					onChange={onChange}
					options={[
						{ value: 'light', label: 'Light' },
						{ value: 'dark', label: 'Dark' },
						{ value: 'both', label: 'Both' },
					]}
				/>
			);
			expect(screen.getAllByRole('radio')).toHaveLength(3);
			expect(container.querySelector('[data-xrx-radio-collapsed="true"]')).not.toBeInTheDocument();
		} finally {
			if (origClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', origClientWidth);
			if (origScrollWidth) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', origScrollWidth);
		}
	});
});
