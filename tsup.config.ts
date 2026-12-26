/** @format */

import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

export default defineConfig({
	entry: ['src/index.ts'],
	splitting: false,
	sourcemap: true,
	dts: true,
	clean: true,
	format: ['esm'],
	tsconfig: 'tsconfig.json',
	treeshake: true,
	target: 'es2022',
	external: ['react', 'react-dom', 'framer-motion', 'lucide-react', '@xernerx/react-providers'],
	async onSuccess() {
		const file = 'dist/index.js';
		const content = readFileSync(file, 'utf8');
		if (!content.startsWith("'use client';")) {
			writeFileSync(file, `'use client';\n${content}`, 'utf8');
		}
		writeFileSync('dist/styles.css', "/** @format */\n\n@source './';\n", 'utf8');
	},
});
