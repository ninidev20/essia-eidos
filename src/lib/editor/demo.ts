import {
	addNode,
	createDocument,
	setStyle,
	updateProps,
	type Breakpoint,
	type EidosDocument,
	type NodeProps,
	type NodeType,
	type StyleMap,
	type StyleProperty
} from 'essia-eidos-core';
import { FONTS } from './presets.ts';
import { applyLayout, type LayoutKind } from './compositions.ts';
import { BRUMA_IMAGE } from './demo-image.ts';

/**
 * «Bruma», café de Boquete: el proyecto de ejemplo. Es un proyecto normal,
 * hecho con los mismos bloques que cualquiera puede añadir; se edita, se
 * mueve y se exporta igual. La marca y los textos son ficticios.
 */

type Styles = Partial<Record<Breakpoint, StyleMap>>;

interface Spec {
	type: Exclude<NodeType, 'page'>;
	props?: NodeProps;
	style?: Styles;
	layout?: LayoutKind;
	children?: Spec[];
}

const SERIF = FONTS.find((f) => f.label === 'Clásica')!.value;
const VERDE = '#1f3a2a';
const MARFIL = '#f7f1e6';

const nav = (text: string): Spec => ({
	type: 'button',
	props: { text, href: '#' },
	style: {
		base: {
			color: VERDE,
			'background-color': 'transparent',
			'font-size': '18px',
			'font-family': SERIF,
			padding: '4px 0'
		}
	}
});

function bruma(imageSrc: string): Spec[] {
	return [
		{
			type: 'section',
			layout: 'horizontal',
			style: {
				base: { padding: '20px 24px', 'justify-content': 'space-between' },
				tablet: { padding: '28px 56px' }
			},
			children: [
				{
					type: 'heading',
					props: { text: 'Bruma', level: 3 },
					style: {
						base: { 'font-family': SERIF, 'font-size': '30px', color: VERDE, margin: '0' },
						tablet: { 'font-size': '40px' }
					}
				},
				{
					type: 'stack',
					style: {
						base: { display: 'none' },
						tablet: { display: 'flex', 'flex-direction': 'row', gap: '48px' }
					},
					children: [nav('Origen'), nav('Cafés'), nav('Visítanos')]
				}
			]
		},
		{
			type: 'section',
			layout: 'columns2',
			style: {
				base: { padding: '16px 24px 56px' },
				tablet: { padding: '24px 56px 72px', gap: '48px' }
			},
			children: [
				{
					type: 'stack',
					style: { base: { gap: '20px' } },
					children: [
						{
							type: 'text',
							props: { text: 'BOQUETE, PANAMÁ' },
							style: {
								base: {
									color: '#8a3a1e',
									'font-family': SERIF,
									'font-weight': '600',
									'letter-spacing': '0.22em',
									'font-size': '14px',
									margin: '0'
								},
								tablet: { 'font-size': '18px' }
							}
						},
						{
							type: 'heading',
							props: { text: 'Café entre nubes.', level: 1 },
							style: {
								base: {
									'font-family': SERIF,
									'font-size': '52px',
									'line-height': '0.95',
									'letter-spacing': '-0.02em',
									color: VERDE,
									margin: '0'
								},
								desktop: { 'font-size': '96px' }
							}
						},
						{
							type: 'text',
							props: { text: 'Del corazón de Chiriquí a tu taza.' },
							style: {
								base: {
									'font-family': SERIF,
									'font-style': 'italic',
									'font-size': '20px',
									color: '#3c3a33',
									margin: '0'
								},
								desktop: { 'font-size': '26px' }
							}
						},
						{
							type: 'button',
							props: { text: 'Explorar cafés ↗', href: '#cafes' },
							style: {
								base: {
									display: 'inline-block',
									'background-color': VERDE,
									color: MARFIL,
									'font-family': SERIF,
									'font-size': '20px',
									padding: '14px 32px',
									'border-radius': '999px'
								}
							}
						}
					]
				},
				{
					type: 'stack',
					children: [
						{
							type: 'image',
							props: {
								src: imageSrc,
								alt: 'Taza de café sobre una mesa de madera, con montañas y neblina al amanecer'
							},
							style: {
								base: {
									width: '100%',
									'aspect-ratio': '16/11',
									'object-fit': 'cover',
									'border-radius': '6px'
								}
							}
						}
					]
				}
			]
		},
		{
			type: 'section',
			layout: 'columns3',
			style: {
				base: { padding: '48px 24px', 'background-color': '#ece4d4' },
				tablet: { padding: '64px 56px' }
			},
			children: [
				['1.600 m', 'Cultivado en las laderas del volcán Barú, entre neblina y sol suave.'],
				['A mano', 'Cada cereza se recoge madura, una por una, en temporada.'],
				['Tostado aquí', 'Tostamos en Boquete cada semana para que llegue fresco.']
			].map(([title, text]) => ({
				type: 'stack' as const,
				style: { base: { gap: '8px' } },
				children: [
					{
						type: 'heading' as const,
						props: { text: title, level: 3 as const },
						style: {
							base: { 'font-family': SERIF, 'font-size': '30px', color: VERDE, margin: '0' }
						}
					},
					{
						type: 'text' as const,
						props: { text },
						style: { base: { color: '#3c3a33', margin: '0', 'line-height': '1.5' } }
					}
				]
			}))
		}
	];
}

function build(doc: EidosDocument, parent: string, specs: Spec[]): EidosDocument {
	let next = doc;
	for (const spec of specs) {
		const created = addNode(next, parent, spec.type);
		next = created.doc;
		if (spec.props) next = updateProps(next, created.id, spec.props);
		if (spec.layout) next = applyLayout(next, created.id, spec.layout);
		// Las columnas que crea la composición se llenan con los hijos del ejemplo.
		const made = next.nodes[created.id].children;
		const children = spec.children ?? [];
		if (made.length && made.length === children.length) {
			made.forEach((column, i) => {
				const child = children[i];
				next = applyStyles(next, column, child.style);
				next = build(next, column, child.children ?? []);
			});
		} else {
			next = build(next, created.id, children);
		}
		next = applyStyles(next, created.id, spec.style);
	}
	return next;
}

function applyStyles(doc: EidosDocument, id: string, styles: Styles | undefined): EidosDocument {
	let next = doc;
	for (const [bp, map] of Object.entries(styles ?? {}) as [Breakpoint, StyleMap][]) {
		for (const [prop, value] of Object.entries(map) as [StyleProperty, string][]) {
			next = setStyle(next, id, bp, prop, value);
		}
	}
	return next;
}

/** El proyecto de ejemplo con la imagen que se le pase (data URL o https). */
export function brumaDocument(imageSrc = ''): EidosDocument {
	let doc = createDocument('Bruma · Café de Boquete');
	doc = setStyle(doc, doc.root, 'base', 'background-color', MARFIL);
	doc = setStyle(doc, doc.root, 'base', 'color', VERDE);
	return build(doc, doc.root, bruma(imageSrc));
}

/** El ejemplo con su ilustración incluida. */
export function loadBruma(): EidosDocument {
	return brumaDocument(BRUMA_IMAGE);
}
