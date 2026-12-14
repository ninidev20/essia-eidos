import type { NodeType } from 'essia-eidos-core';
import type { TemplateKind } from './compositions.ts';

/** Lo que se arrastra: un bloque que ya existe o uno nuevo de la barra de abajo. */
export interface DragItem {
	/** Id del bloque si ya existe; null si es nuevo. */
	id: string | null;
	type: Exclude<NodeType, 'page'>;
	/** Para secciones nuevas: qué composición o plantilla crear. */
	template?: TemplateKind;
	label: string;
}

export interface DropZone {
	over(clientX: number, clientY: number): void;
	drop(item: DragItem): void;
	cancel(): void;
}

/**
 * Arrastrar dentro del editor. Las fuentes (la barra de abajo, el asa de la
 * barra contextual) llaman a `begin`; el lienzo calcula el destino. Escape
 * cancela, igual que soltar fuera del lienzo.
 */
export class DragController {
	item = $state<DragItem | null>(null);
	x = $state(0);
	y = $state(0);
	zone: DropZone | null = null;
	/** El clic que llega justo después de soltar no debe contar como toque. */
	#suppressClick = false;

	begin(item: DragItem, clientX: number, clientY: number) {
		this.item = item;
		this.move(clientX, clientY);
		const move = (event: PointerEvent) => {
			event.preventDefault();
			this.move(event.clientX, event.clientY);
		};
		const end = (event: PointerEvent) => {
			this.move(event.clientX, event.clientY);
			finish(true);
		};
		const cancel = () => finish(false);
		const key = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				finish(false);
			}
		};
		const finish = (commit: boolean) => {
			removeEventListener('pointermove', move);
			removeEventListener('pointerup', end);
			removeEventListener('pointercancel', cancel);
			removeEventListener('keydown', key, true);
			const current = this.item;
			this.item = null;
			this.#suppressClick = true;
			setTimeout(() => (this.#suppressClick = false), 0);
			if (!current) return;
			if (commit) this.zone?.drop(current);
			else this.zone?.cancel();
		};
		addEventListener('pointermove', move, { passive: false });
		addEventListener('pointerup', end);
		addEventListener('pointercancel', cancel);
		addEventListener('keydown', key, true);
	}

	move(clientX: number, clientY: number) {
		this.x = clientX;
		this.y = clientY;
		this.zone?.over(clientX, clientY);
	}

	/** Devuelve true si el clic viene de soltar un arrastre y hay que ignorarlo. */
	swallowClick(): boolean {
		return this.#suppressClick;
	}

	/**
	 * Para un botón que sirve para tocar y para arrastrar: arrastra solo si el
	 * dedo o el ratón se mueve unos píxeles con el botón apretado. En pantallas
	 * táctiles, solo si el gesto es hacia arriba (lo de lado desplaza la barra).
	 */
	press(event: PointerEvent, item: DragItem, touchUpOnly = true) {
		if (event.button !== 0) return;
		const startX = event.clientX;
		const startY = event.clientY;
		const touch = event.pointerType === 'touch';
		const target = event.currentTarget as HTMLElement;
		const move = (e: PointerEvent) => {
			const dx = e.clientX - startX;
			const dy = e.clientY - startY;
			if (Math.hypot(dx, dy) < 8) return;
			stop();
			if (touch && touchUpOnly && !(dy < 0 && Math.abs(dy) > Math.abs(dx))) return;
			try {
				target.releasePointerCapture(e.pointerId);
			} catch {
				// Ya estaba suelto.
			}
			this.begin(item, e.clientX, e.clientY);
		};
		const stop = () => {
			removeEventListener('pointermove', move);
			removeEventListener('pointerup', stop);
			removeEventListener('pointercancel', stop);
		};
		addEventListener('pointermove', move);
		addEventListener('pointerup', stop);
		addEventListener('pointercancel', stop);
	}
}
