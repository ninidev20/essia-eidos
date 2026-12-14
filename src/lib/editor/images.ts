import { updateProps } from 'essia-eidos-core';
import type { Editor } from './editor.svelte.ts';
import { chooseImage, readImage } from './files.ts';
import type { Spot } from './placement.ts';

function fail(editor: Editor, error: unknown) {
	editor.message = { kind: 'error', text: error instanceof Error ? error.message : String(error) };
}

/**
 * Pide una foto y la pone en la página. Hay que llamarla directo desde un
 * toque o clic: el navegador solo abre el selector de archivos así.
 */
export async function addImage(editor: Editor, spot?: Spot) {
	const file = await chooseImage();
	if (file) await placeImage(editor, file, spot);
}

/** Pone una foto que ya se tiene (por ejemplo, soltada desde el escritorio). */
export async function placeImage(editor: Editor, file: File, spot?: Spot) {
	try {
		const image = await readImage(file);
		editor.place('image', spot, image);
	} catch (error) {
		fail(editor, error);
	}
}

/** Cambia la foto del bloque elegido; conserva su texto alternativo si ya tenía. */
export async function replaceImage(editor: Editor) {
	const id = editor.selected;
	const node = id ? editor.doc.nodes[id] : undefined;
	if (!id || node?.type !== 'image') return;
	const file = await chooseImage();
	if (!file) return;
	try {
		const image = await readImage(file);
		editor.apply((doc) =>
			updateProps(doc, id, { src: image.src, alt: node.props.alt || image.alt })
		);
	} catch (error) {
		fail(editor, error);
	}
}
