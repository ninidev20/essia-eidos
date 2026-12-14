import {
	createZip,
	exportStandaloneHtml,
	exportReactProject,
	exportSvelteProject,
	type ExportedFile,
	packageName,
	FILE_EXTENSION,
	MIME_TYPE,
	parseDocument,
	serializeDocument,
	type EidosDocument
} from 'essia-eidos-core';

/** Nombre de archivo seguro a partir del título. */
export function fileSlug(title: string): string {
	const slug = title
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'pagina';
}

function download(name: string, content: Blob) {
	const url = URL.createObjectURL(content);
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface SavePickerWindow {
	showSaveFilePicker?: (options: {
		suggestedName: string;
		types: { description: string; accept: Record<string, string[]> }[];
	}) => Promise<{
		createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
	}>;
}

/** Guarda el proyecto en tu equipo como archivo .eidos. */
export async function saveToDisk(doc: EidosDocument): Promise<void> {
	const blob = new Blob([serializeDocument(doc)], { type: MIME_TYPE });
	const name = fileSlug(doc.title) + FILE_EXTENSION;
	const picker = (window as SavePickerWindow).showSaveFilePicker;
	if (picker) {
		try {
			const handle = await picker({
				suggestedName: name,
				types: [{ description: 'Proyecto de Eidos', accept: { [MIME_TYPE]: [FILE_EXTENSION] } }]
			});
			const writable = await handle.createWritable();
			await writable.write(blob);
			await writable.close();
			return;
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
		}
	}
	download(name, blob);
}

/** Abre un archivo .eidos elegido por la persona. */
export function openFromDisk(): Promise<EidosDocument | null> {
	return new Promise((resolve, reject) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = `${FILE_EXTENSION},application/json,${MIME_TYPE}`;
		input.addEventListener('change', () => {
			const file = input.files?.[0];
			if (!file) return resolve(null);
			file
				.text()
				.then((text) => resolve(parseDocument(text)))
				.catch((error: unknown) =>
					reject(error instanceof Error ? error : new Error(String(error)))
				);
		});
		input.addEventListener('cancel', () => resolve(null));
		input.click();
	});
}

/** Descarga la página como un solo index.html listo para publicar. */
export function exportToDisk(doc: EidosDocument) {
	const blob = new Blob([exportStandaloneHtml(doc)], { type: 'text/html' });
	download(`${fileSlug(doc.title)}.html`, blob);
}

function downloadProject(doc: EidosDocument, kind: string, files: ExportedFile[]) {
	const folder = packageName(doc.title);
	const zip = createZip(
		files.map((file) => ({ path: `${folder}/${file.path}`, content: file.content }))
	);
	download(`${folder}-${kind}.zip`, new Blob([zip], { type: 'application/zip' }));
}

/** Descarga la página como proyecto de Svelte 5 con Vite, en un ZIP. */
export function exportSvelteToDisk(doc: EidosDocument) {
	downloadProject(doc, 'svelte', exportSvelteProject(doc));
}

/** Descarga la página como proyecto de React con Vite, en un ZIP. */
export function exportReactToDisk(doc: EidosDocument) {
	downloadProject(doc, 'react', exportReactProject(doc));
}

/**
 * Convierte una imagen de tu equipo en WebP más liviana, sin subirla a ningún
 * servidor. Lado mayor de 1600 px como máximo.
 */
export async function imageToDataUrl(file: File, maxSide = 1600): Promise<string> {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Tu navegador no deja procesar imágenes.');
	context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	return canvas.toDataURL('image/webp', 0.85);
}

/** Pide una imagen del equipo (o de la cámara en el celular). */
export function chooseImage(): Promise<File | null> {
	return new Promise((resolve) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/*';
		input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
		input.addEventListener('cancel', () => resolve(null));
		input.click();
	});
}

/** Una imagen lista para el documento: WebP liviana y un texto alternativo inicial. */
export async function readImage(file: File): Promise<{ src: string; alt: string }> {
	if (!file.type.startsWith('image/')) throw new Error('Ese archivo no es una imagen.');
	const alt = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
	return { src: await imageToDataUrl(file), alt };
}

const AUTOSAVE_KEY = 'essia-eidos:autosave';

export function loadAutosave(): EidosDocument | null {
	try {
		const text = localStorage.getItem(AUTOSAVE_KEY);
		return text ? parseDocument(text) : null;
	} catch {
		return null;
	}
}

export function writeAutosave(doc: EidosDocument) {
	try {
		localStorage.setItem(AUTOSAVE_KEY, serializeDocument(doc));
	} catch {
		// Sin espacio o en modo privado: el archivo .eidos sigue siendo la copia buena.
	}
}
