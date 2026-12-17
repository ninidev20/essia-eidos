import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	MAX_MENSAJE,
	MAX_RAFAGA,
	VENTANA_MS,
	contar,
	cuentaNueva,
	mensajeValido,
	origenPermitido,
	salaDeRuta
} from '../src/reglas.ts';

const SALA = 'a'.repeat(40) + '_-9';

void test('acepta la ruta de una sala válida', () => {
	assert.equal(salaDeRuta(`/salas/${SALA}`), SALA);
	assert.equal(salaDeRuta(`/salas/${SALA}/`), SALA);
});

void test('rechaza rutas y nombres de sala raros', () => {
	assert.equal(salaDeRuta('/salas/'), null);
	assert.equal(salaDeRuta('/salas/corta'), null);
	assert.equal(salaDeRuta(`/salas/${SALA}x`), null);
	assert.equal(salaDeRuta(`/salas/${'a'.repeat(42)}=`), null);
	assert.equal(salaDeRuta(`/otra/${SALA}`), null);
	assert.equal(salaDeRuta(`/salas/${SALA}/mas`), null);
});

void test('solo deja conectar desde Eidos o desde la computadora propia', () => {
	assert.equal(origenPermitido('https://eidos.essia.ninidev20.dev'), true);
	assert.equal(origenPermitido('https://ninidev20.dev'), true);
	assert.equal(origenPermitido('http://localhost:5173'), true);
	assert.equal(origenPermitido('http://127.0.0.1'), true);
	assert.equal(origenPermitido(null), false);
	assert.equal(origenPermitido('https://otro.ejemplo'), false);
	assert.equal(origenPermitido('http://eidos.essia.ninidev20.dev'), false);
	assert.equal(origenPermitido('https://eidos.essia.ninidev20.dev.otro.ejemplo'), false);
	assert.equal(origenPermitido('http://localhost.otro.ejemplo'), false);
	assert.equal(origenPermitido('https://ninidev20.dev.otro.ejemplo'), false);
	assert.equal(origenPermitido('https://otro.ninidev20.dev'), false);
});

void test('cuenta los mensajes dentro de la ventana y corta al pasarse', () => {
	let cuenta = cuentaNueva(0);
	for (let i = 0; i < MAX_RAFAGA; i++) {
		const paso = contar(cuenta, 100);
		assert.equal(paso.excedido, false);
		cuenta = paso.cuenta;
	}
	assert.equal(contar(cuenta, 200).excedido, true);
});

void test('empieza de cero cuando pasa la ventana', () => {
	let cuenta = cuentaNueva(0);
	for (let i = 0; i < MAX_RAFAGA; i++) cuenta = contar(cuenta, 1).cuenta;
	const paso = contar(cuenta, VENTANA_MS + 1);
	assert.equal(paso.excedido, false);
	assert.deepEqual(paso.cuenta, { desde: VENTANA_MS + 1, mensajes: 1 });
});

void test('solo reenvía texto de tamaño razonable', () => {
	assert.equal(mensajeValido('{"d":"abc"}'), true);
	assert.equal(mensajeValido('x'.repeat(MAX_MENSAJE)), true);
	assert.equal(mensajeValido('x'.repeat(MAX_MENSAJE + 1)), false);
	assert.equal(mensajeValido(''), false);
	assert.equal(mensajeValido(new ArrayBuffer(4)), false);
});
