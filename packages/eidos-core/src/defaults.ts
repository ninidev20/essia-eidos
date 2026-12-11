/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { NodeProps, NodeType, StyleMap } from './model.ts';

/** Contenido inicial de cada bloque nuevo, para que se vea algo al añadirlo. */
export function defaultProps(type: NodeType): NodeProps {
	switch (type) {
		case 'heading':
			return { text: 'Un título nuevo', level: 1 };
		case 'text':
			return { text: 'Escribe aquí tu texto.' };
		case 'button':
			return { text: 'Botón', href: '#' };
		case 'image':
			return { src: '', alt: '' };
		default:
			return {};
	}
}

export function defaultStyle(type: NodeType): StyleMap {
	switch (type) {
		case 'section':
			return { padding: '48px 24px' };
		case 'stack':
			return { display: 'flex', 'flex-direction': 'column', gap: '16px' };
		case 'button':
			return {
				display: 'inline-block',
				padding: '12px 20px',
				'border-radius': '8px',
				'background-color': '#1d162b',
				color: '#faf5ec'
			};
		case 'image':
			return { 'max-width': '100%' };
		default:
			return {};
	}
}
