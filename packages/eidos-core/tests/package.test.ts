import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
	scripts: Record<string, string>;
};

void describe('publicar en npm', () => {
	// npm corre prepublishOnly antes que prepack, así que dist/ tiene que
	// compilarse ahí mismo o la prueba del paquete compilado no lo encuentra.
	void it('compila antes de probar el paquete compilado', () => {
		const steps = pkg.scripts.prepublishOnly.split('&&').map((step) => step.trim());
		const build = steps.indexOf('bun run build');
		assert.ok(build >= 0, 'prepublishOnly debe compilar');
		assert.ok(build < steps.indexOf('bun run test:dist'));
	});
});
