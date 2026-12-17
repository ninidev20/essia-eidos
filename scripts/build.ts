// Arma las dos copias de Eidos en un solo Worker, sin moverlo de repo ni de Worker:
// 1. la de ninidev20.dev/eidos (base '/eidos'), que se guarda aparte;
// 2. la de la raíz del subdominio eidos.essia.ninidev20.dev (base ''), que queda como está;
// 3. junta los archivos: la copia de /eidos va en assets/eidos y sus cabeceras se suman.
// Las dos páginas son archivos prerenderizados, así que el Worker de la raíz sirve ambas.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = '.cloudflare/output/v1/workers/default';
const ASSETS = join(OUT, 'assets');
const BASE = '/eidos';

function vite(base: string) {
	const run = spawnSync('bun', ['x', 'vite', 'build'], {
		env: { ...process.env, EIDOS_BASE: base },
		stdio: 'inherit'
	});
	if (run.status !== 0) process.exit(run.status ?? 1);
}

console.log(`\n→ Eidos en ${BASE}`);
vite(BASE);
const saved = mkdtempSync(join(tmpdir(), 'eidos-ruta-'));
cpSync(join(ASSETS, BASE), join(saved, 'assets'), { recursive: true });
const headers = readFileSync(join(ASSETS, '_headers'), 'utf8');

console.log('\n→ Eidos en la raíz del subdominio');
vite('');
if (existsSync(join(ASSETS, BASE)))
	throw new Error(`La raíz ya trae ${BASE}: se pisarían archivos`);
cpSync(join(saved, 'assets'), join(ASSETS, BASE), { recursive: true });
writeFileSync(
	join(ASSETS, '_headers'),
	`${readFileSync(join(ASSETS, '_headers'), 'utf8')}\n${headers}`
);
rmSync(saved, { recursive: true, force: true });
console.log(`\n✓ Las dos copias de Eidos están en ${OUT}`);
