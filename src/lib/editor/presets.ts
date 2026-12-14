import { findParent, type EidosDocument, type NodeType } from 'essia-eidos-core';
import { isColumnsContainer } from './compositions.ts';
import { spotFor, topSection, type Spot } from './placement.ts';

/**
 * Opciones cortas para la barra contextual. Son valores CSS normales: lo que
 * se elige aquí se puede afinar después en «Más propiedades».
 */
/**
 * Tipos de letra sin descargar nada: cada lista prueba primero letras buenas
 * que ya traen Mac, Windows, Linux y Android (pilas de modernfontstacks.com).
 * Van sin comillas porque los valores guardados no las aceptan.
 */
export const FONTS: { label: string; value: string }[] = [
	{ label: 'Moderna', value: 'system-ui, sans-serif' },
	{
		label: 'Clásica',
		value: 'Iowan Old Style, Palatino Linotype, URW Palladio L, P052, serif'
	},
	{
		label: 'Redonda',
		value:
			'ui-rounded, Hiragino Maru Gothic ProN, Quicksand, Comfortaa, Manjari, Arial Rounded MT Bold, Calibri, sans-serif'
	},
	{
		label: 'Máquina',
		value:
			'ui-monospace, Cascadia Code, Source Code Pro, Menlo, Consolas, DejaVu Sans Mono, monospace'
	}
];

export const TEXT_STYLES: { label: string; type: 'heading' | 'text'; level?: 1 | 2 | 3 }[] = [
	{ label: 'Título grande', type: 'heading', level: 1 },
	{ label: 'Título', type: 'heading', level: 2 },
	{ label: 'Subtítulo', type: 'heading', level: 3 },
	{ label: 'Párrafo', type: 'text' }
];

/** Colores de partida. Siempre se puede escribir otro. */
export const SWATCHES = [
	'#1f3a2a',
	'#1d162b',
	'#8a3a1e',
	'#9d6bff',
	'#f3c476',
	'#ece4d4',
	'#faf6ee',
	'#ffffff',
	'#000000'
];

export const RADII: { label: string; value: string }[] = [
	{ label: 'Recto', value: '0' },
	{ label: 'Suave', value: '8px' },
	{ label: 'Redondo', value: '24px' },
	{ label: 'Píldora', value: '999px' }
];

export const ASPECTS: { label: string; value: string }[] = [
	{ label: 'Original', value: '' },
	{ label: 'Cuadrada', value: '1 / 1' },
	{ label: 'Horizontal', value: '4 / 3' },
	{ label: 'Panorámica', value: '16 / 9' },
	{ label: 'Vertical', value: '3 / 4' }
];

export const BORDERS: { label: string; value: string }[] = [
	{ label: 'Sin borde', value: '' },
	{ label: 'Fino', value: '1px solid #1d162b' },
	{ label: 'Grueso', value: '4px solid #1d162b' },
	{ label: 'Dorado', value: '2px solid #f3c476' }
];

export const BUTTON_SIZES: { label: string; padding: string; size: string }[] = [
	{ label: 'Pequeño', padding: '8px 14px', size: '14px' },
	{ label: 'Mediano', padding: '12px 20px', size: '16px' },
	{ label: 'Grande', padding: '16px 30px', size: '19px' }
];

export const PADDINGS: { label: string; value: string }[] = [
	{ label: 'Compacto', value: '24px 16px' },
	{ label: 'Normal', value: '48px 24px' },
	{ label: 'Amplio', value: '96px 32px' }
];

export const GAPS: { label: string; value: string }[] = [
	{ label: 'Juntos', value: '8px' },
	{ label: 'Normal', value: '24px' },
	{ label: 'Separados', value: '48px' }
];

export const ALIGNS: { label: string; value: 'left' | 'center' | 'right' }[] = [
	{ label: 'Izquierda', value: 'left' },
	{ label: 'Centro', value: 'center' },
	{ label: 'Derecha', value: 'right' }
];

/** Sube o baja un tamaño en px, sin bajar de 8. */
export function stepSize(value: string | undefined, fallback: number, delta: number): string {
	const n = Number.parseFloat(value ?? '');
	const base = Number.isFinite(n) && /px$/.test(value ?? '') ? n : fallback;
	return `${Math.max(8, Math.round(base + delta))}px`;
}

/** Tamaño de letra que muestra un navegador si el bloque no dice otro. */
export function defaultFontSize(type: NodeType, level?: number): number {
	if (type === 'heading') return level === 3 ? 19 : level === 2 ? 24 : 32;
	return 16;
}

/**
 * El lugar «justo debajo» de un bloque, para el + que aparece bajo lo elegido.
 * Una sección nueva va después de la sección; cualquier otro bloque, después
 * del elegido en su mismo nivel. Una columna no se parte: lo nuevo entra al
 * final de esa columna.
 */
export function spotAfter(
	doc: EidosDocument,
	selected: string | null,
	type: Exclude<NodeType, 'page'>
): Spot {
	if (!selected || selected === doc.root || !doc.nodes[selected]) {
		return spotFor(doc, selected, type);
	}
	const top = topSection(doc, selected);
	if (type === 'section' || selected === top) {
		const root = doc.nodes[doc.root];
		return { parent: doc.root, index: top ? root.children.indexOf(top) + 1 : undefined };
	}
	const parent = findParent(doc, selected) ?? doc.root;
	if (isColumnsContainer(doc, parent)) return { parent: selected };
	return { parent, index: doc.nodes[parent].children.indexOf(selected) + 1 };
}
