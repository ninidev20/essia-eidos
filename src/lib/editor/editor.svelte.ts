import {
	convertNode,
	createDocument,
	duplicateNode,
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
} from 'essia-eidos-core';
import { indentTarget, outdentTarget, type DropTarget } from './drop.ts';
import { applyLayout, insertTemplate, type LayoutKind, type TemplateKind } from './compositions.ts';
import { LOOK_PROPERTIES, placeExisting, placeNew, spotFor, type Spot } from './placement.ts';

const HISTORY_LIMIT = 100;

/**
 * Mientras se colabora, los cambios van a un documento compartido y el
 * deshacer lo lleva ese documento (para no deshacer lo que hizo otra persona).
 */
export interface CollabSink {
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	/** Mientras no llega el documento compartido no se puede editar. */
	readonly waiting: boolean;
	/** Prefijo para que los ids de bloque no choquen con los de otras personas. */
	readonly idPrefix: string;
	push(before: EidosDocument, after: EidosDocument): void;
	undo(): void;
	redo(): void;
}

/** Estado del editor. Todo vive en el navegador; no hay servidor ni cuenta. */
export class Editor {
	doc = $state.raw<EidosDocument>(createDocument('Mi página'));
	selected = $state<string | null>(null);
	breakpoint = $state<Breakpoint>('base');
	message = $state<{ kind: 'error' | 'info'; text: string } | null>(null);

	/** Conexión con la sala de colaboración, si hay una. */
	sink = $state.raw<CollabSink | null>(null);

	#past = $state.raw<EidosDocument[]>([]);
	#future = $state.raw<EidosDocument[]>([]);

	canUndo = $derived(this.sink ? this.sink.canUndo : this.#past.length > 0);
	canRedo = $derived(this.sink ? this.sink.canRedo : this.#future.length > 0);
	selectedNode = $derived(this.selected ? this.doc.nodes[this.selected] : undefined);

	/** Aplica un cambio puro al documento y lo guarda en el historial. */
	apply(change: (doc: EidosDocument) => EidosDocument): boolean {
		if (this.sink?.waiting) {
			this.message = { kind: 'info', text: 'Espera a que llegue la página compartida.' };
			return false;
		}
		try {
			const before = this.doc;
			const next = change(before);
			if (this.sink) {
				this.sink.push(before, next);
			} else {
				this.#past = [...this.#past.slice(-HISTORY_LIMIT + 1), before];
				this.#future = [];
			}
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
		if (this.sink) return this.sink.undo();
		const previous = this.#past.at(-1);
		if (!previous) return;
		this.#past = this.#past.slice(0, -1);
		this.#future = [this.doc, ...this.#future];
		this.doc = previous;
		this.#keepSelection();
	}

	redo() {
		if (this.sink) return this.sink.redo();
		const next = this.#future[0];
		if (!next) return;
		this.#future = this.#future.slice(1);
		this.#past = [...this.#past, this.doc];
		this.doc = next;
		this.#keepSelection();
	}

	/** Reemplaza el documento entero (abrir archivo, nuevo). Limpia el historial. */
	load(doc: EidosDocument) {
		// En una sala, abrir un archivo es un cambio más que ven todos.
		if (this.sink) {
			if (this.apply(() => doc)) this.selected = null;
			return;
		}
		this.doc = doc;
		this.#past = [];
		this.#future = [];
		this.selected = null;
	}

	/** Muestra lo que llegó de otra persona (o de deshacer en una sala). */
	receive(doc: EidosDocument) {
		this.doc = doc;
		this.#keepSelection();
	}

	/** Vuelve a editar solo, con el documento que se indique. */
	detach(doc: EidosDocument = this.doc) {
		this.sink = null;
		this.doc = doc;
		this.#past = [];
		this.#future = [];
		this.#keepSelection();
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

	/**
	 * Cambia un estilo como lo espera alguien que no diseña: el aspecto (color,
	 * letra, bordes) vale para todas las pantallas; el tamaño y el espacio,
	 * solo para la vista que se está mirando.
	 */
	setLook(property: StyleProperty, value: string, id = this.selected) {
		this.setLooks([[property, value]], LOOK_PROPERTIES.has(property), id);
	}

	/**
	 * Varios estilos en un solo paso del historial. Con `everywhere`, el valor
	 * se pone para todas las pantallas (y se quitan los cambios por pantalla);
	 * si no, solo para la vista actual.
	 */
	setLooks(entries: [StyleProperty, string][], everywhere = true, id = this.selected) {
		if (!id) return;
		const bp = everywhere ? 'base' : this.breakpoint;
		this.apply((doc) => {
			let next = doc;
			for (const [property, value] of entries) {
				next = setStyle(next, id, bp, property, value);
				if (!everywhere || bp !== 'base') continue;
				for (const other of ['tablet', 'desktop'] as const) {
					if (next.nodes[id].style[other]?.[property] !== undefined) {
						next = setStyle(next, id, other, property, '');
					}
				}
			}
			return next;
		});
	}

	/** Cambia el texto de un bloque (al escribir directo en el lienzo). */
	setText(id: string, text: string) {
		if (!this.doc.nodes[id]) return;
		this.apply((doc) => updateProps(doc, id, { text }));
	}

	/** Crea un bloque donde tiene sentido según lo elegido, o en el lugar indicado. */
	place(type: Exclude<NodeType, 'page'>, spot?: Spot, props?: Partial<NodeProps>) {
		const where = spot ?? spotFor(this.doc, this.selected, type);
		let created = '';
		const idPrefix = this.sink?.idPrefix;
		const ok = this.apply((doc) => {
			const result = placeNew(doc, where, type, { idPrefix });
			created = result.id;
			return props ? updateProps(result.doc, result.id, props) : result.doc;
		});
		if (ok) this.selected = created;
		return ok ? created : null;
	}

	/** Mueve un bloque que ya existe a un lugar del lienzo. */
	moveTo(id: string, spot: Spot) {
		const idPrefix = this.sink?.idPrefix;
		const ok = this.apply((doc) => placeExisting(doc, id, spot, { idPrefix }));
		if (ok) this.selected = id;
		return ok;
	}

	/** Inserta una sección ya armada (composición o plantilla). */
	insert(kind: TemplateKind, spot?: Spot) {
		const where = spot ?? spotFor(this.doc, this.selected, 'section');
		let created = '';
		const idPrefix = this.sink?.idPrefix;
		const ok = this.apply((doc) => {
			const result = insertTemplate(doc, where.parent, where.index, kind, { idPrefix });
			created = result.id;
			return result.doc;
		});
		if (ok) this.selected = created;
		return ok;
	}

	/** Cambia la composición de una sección o columna sin perder bloques. */
	layout(kind: LayoutKind, id = this.selected) {
		if (!id) return;
		const idPrefix = this.sink?.idPrefix;
		this.apply((doc) => applyLayout(doc, id, kind, { idPrefix }));
	}

	duplicate() {
		const id = this.selected;
		if (!id || id === this.doc.root) return;
		let created = '';
		const idPrefix = this.sink?.idPrefix;
		const ok = this.apply((doc) => {
			const result = duplicateNode(doc, id, { idPrefix });
			created = result.id;
			return result.doc;
		});
		if (ok) this.selected = created;
	}

	/** Pasa un título a texto o un texto a título. */
	convert(type: 'heading' | 'text', level: 1 | 2 | 3 = 1) {
		const id = this.selected;
		if (id) this.apply((doc) => convertNode(doc, id, type, level));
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

	/** Mueve un bloque a otro padre e índice (arrastrar y soltar en capas). */
	move(id: string, target: DropTarget | null) {
		if (!target) return false;
		const ok = this.apply((doc) => moveNode(doc, id, target.parent, target.index));
		if (ok) this.selected = id;
		return ok;
	}

	/** Mete el bloque elegido en el contenedor de arriba. */
	indent() {
		const id = this.selected;
		if (id) this.move(id, indentTarget(this.doc, id));
	}

	/** Saca el bloque elegido de su contenedor. */
	outdent() {
		const id = this.selected;
		if (id) this.move(id, outdentTarget(this.doc, id));
	}

	#keepSelection() {
		if (this.selected && !this.doc.nodes[this.selected]) this.selected = null;
	}
}
