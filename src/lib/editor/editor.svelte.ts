import {
	addNode,
	createDocument,
	findParent,
	moveNode,
	removeNode,
	setStyle,
	updateProps,
	type Breakpoint,
	type EidosDocument,
	type NodeProps,
	type NodeType,
	type StyleProperty
} from '@essia/eidos-core';
import { insertionPoint } from './insertion.ts';

const HISTORY_LIMIT = 100;

/** Estado del editor. Todo vive en el navegador; no hay servidor ni cuenta. */
export class Editor {
	doc = $state.raw<EidosDocument>(createDocument('Mi página'));
	selected = $state<string | null>(null);
	breakpoint = $state<Breakpoint>('base');
	message = $state<{ kind: 'error' | 'info'; text: string } | null>(null);

	#past = $state.raw<EidosDocument[]>([]);
	#future = $state.raw<EidosDocument[]>([]);

	canUndo = $derived(this.#past.length > 0);
	canRedo = $derived(this.#future.length > 0);
	selectedNode = $derived(this.selected ? this.doc.nodes[this.selected] : undefined);

	/** Aplica un cambio puro al documento y lo guarda en el historial. */
	apply(change: (doc: EidosDocument) => EidosDocument): boolean {
		try {
			const next = change(this.doc);
			this.#past = [...this.#past.slice(-HISTORY_LIMIT + 1), this.doc];
			this.#future = [];
			this.doc = next;
			this.message = null;
			return true;
		} catch (error) {
			this.message = {
				kind: 'error',
				text: error instanceof Error ? error.message : String(error)
			};
			return false;
		}
	}

	undo() {
		const previous = this.#past.at(-1);
		if (!previous) return;
		this.#past = this.#past.slice(0, -1);
		this.#future = [this.doc, ...this.#future];
		this.doc = previous;
		this.#keepSelection();
	}

	redo() {
		const next = this.#future[0];
		if (!next) return;
		this.#future = this.#future.slice(1);
		this.#past = [...this.#past, this.doc];
		this.doc = next;
		this.#keepSelection();
	}

	/** Reemplaza el documento entero (abrir archivo, nuevo). Limpia el historial. */
	load(doc: EidosDocument) {
		this.doc = doc;
		this.#past = [];
		this.#future = [];
		this.selected = null;
	}

	add(type: Exclude<NodeType, 'page'>) {
		const { parent, index } = insertionPoint(this.doc, this.selected);
		let created = '';
		const ok = this.apply((doc) => {
			const result = addNode(doc, parent, type, index);
			created = result.id;
			return result.doc;
		});
		if (ok) this.selected = created;
	}

	setProps(props: Partial<NodeProps>) {
		const id = this.selected;
		if (id) this.apply((doc) => updateProps(doc, id, props));
	}

	setStyle(property: StyleProperty, value: string) {
		const id = this.selected;
		const bp = this.breakpoint;
		if (id) this.apply((doc) => setStyle(doc, id, bp, property, value));
	}

	setTitle(title: string) {
		this.apply((doc) => ({ ...doc, title }));
	}

	remove() {
		const id = this.selected;
		if (!id || id === this.doc.root) return;
		const parent = findParent(this.doc, id) ?? null;
		if (this.apply((doc) => removeNode(doc, id))) this.selected = parent;
	}

	/** Mueve el bloque elegido una posición arriba (-1) o abajo (+1) dentro de su padre. */
	shift(direction: -1 | 1) {
		const id = this.selected;
		if (!id) return;
		const parent = findParent(this.doc, id);
		if (!parent) return;
		const siblings = this.doc.nodes[parent].children;
		const index = siblings.indexOf(id) + direction;
		if (index < 0 || index >= siblings.length) return;
		this.apply((doc) => moveNode(doc, id, parent, index));
	}

	#keepSelection() {
		if (this.selected && !this.doc.nodes[this.selected]) this.selected = null;
	}
}
