<script lang="ts">
	import { canHaveChildren } from 'essia-eidos-core';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { dropPosition, dropTarget, type DropPosition } from '#lib/editor/drop.ts';
	import { flattenTree, nodeLabel } from '#lib/editor/labels.ts';

	let { editor }: { editor: Editor } = $props();
	const rows = $derived(flattenTree(editor.doc));

	let dragged = $state<string | null>(null);
	let over = $state<{ id: string; position: DropPosition } | null>(null);

	function onDragStart(event: DragEvent, id: string) {
		if (id === editor.doc.root) return;
		dragged = id;
		editor.selected = id;
		event.dataTransfer?.setData('text/plain', id);
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
	}

	function onDragOver(event: DragEvent, id: string) {
		if (!dragged) return;
		const row = event.currentTarget as HTMLElement;
		const box = row.getBoundingClientRect();
		const node = editor.doc.nodes[id];
		const position = dropPosition(
			event.clientY - box.top,
			box.height,
			canHaveChildren(node.type),
			id === editor.doc.root
		);
		if (!dropTarget(editor.doc, dragged, id, position)) {
			over = null;
			return;
		}
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		over = { id, position };
	}

	function onDrop(event: DragEvent) {
		event.preventDefault();
		if (dragged && over) {
			editor.move(dragged, dropTarget(editor.doc, dragged, over.id, over.position));
		}
		onDragEnd();
	}

	function onDragEnd() {
		dragged = null;
		over = null;
	}

	/** Alternativa con teclado: Alt + flechas sobre la capa elegida. */
	function onKeydown(event: KeyboardEvent, id: string) {
		if (!event.altKey || id === editor.doc.root) return;
		const actions: Record<string, () => void> = {
			ArrowUp: () => editor.shift(-1),
			ArrowDown: () => editor.shift(1),
			ArrowRight: () => editor.indent(),
			ArrowLeft: () => editor.outdent()
		};
		const action = actions[event.key];
		if (!action) return;
		event.preventDefault();
		editor.selected = id;
		action();
		// La fila se vuelve a dibujar en otro lugar: devolverle el foco.
		requestAnimationFrame(() => {
			document.querySelector<HTMLButtonElement>(`[data-layer="${CSS.escape(id)}"]`)?.focus();
		});
	}
</script>

<section aria-labelledby="capas-titulo">
	<h2 id="capas-titulo" class="panel-title">Capas</h2>
	<p class="hint" id="capas-ayuda">
		Arrastra una capa para moverla. Con teclado: Alt + flechas arriba y abajo para reordenar, Alt +
		flecha derecha para meterla en el bloque de arriba y Alt + flecha izquierda para sacarla.
	</p>
	<ul class="layers" aria-describedby="capas-ayuda">
		{#each rows as row (row.id)}
			<li
				style:--depth={row.depth}
				class:dragging={dragged === row.id}
				class:drop-before={over?.id === row.id && over.position === 'before'}
				class:drop-after={over?.id === row.id && over.position === 'after'}
				class:drop-inside={over?.id === row.id && over.position === 'inside'}
				ondragover={(e) => onDragOver(e, row.id)}
				ondragleave={() => {
					if (over?.id === row.id) over = null;
				}}
				ondrop={onDrop}
			>
				<button
					type="button"
					data-layer={row.id}
					draggable={row.id !== editor.doc.root}
					aria-current={editor.selected === row.id ? 'true' : undefined}
					onclick={() => (editor.selected = row.id)}
					onkeydown={(e) => onKeydown(e, row.id)}
					ondragstart={(e) => onDragStart(e, row.id)}
					ondragend={onDragEnd}
				>
					{nodeLabel(row.node)}
				</button>
			</li>
		{/each}
	</ul>
</section>

<style>
	.hint {
		margin: 0 0 0.5rem;
		font-size: 0.75rem;
		color: var(--texto-suave);
	}

	.layers {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
	}

	.layers li {
		position: relative;
		padding-left: calc(var(--depth) * 0.85rem);
	}

	.layers li.dragging {
		opacity: 0.5;
	}

	.layers li.drop-before::before,
	.layers li.drop-after::after {
		content: '';
		position: absolute;
		left: calc(var(--depth) * 0.85rem);
		right: 0;
		height: 2px;
		border-radius: 2px;
		background: var(--oro);
		box-shadow: 0 0 8px var(--oro);
		pointer-events: none;
	}

	.layers li.drop-before::before {
		top: -0.15rem;
	}

	.layers li.drop-after::after {
		bottom: -0.15rem;
	}

	.layers li.drop-inside button {
		outline: 2px dashed var(--oro);
		outline-offset: -2px;
	}

	.layers button {
		width: 100%;
		text-align: left;
		background: transparent;
		border-color: transparent;
		border-radius: var(--radio-sm);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.layers button[draggable='true'] {
		cursor: grab;
	}

	.layers button[aria-current='true'] {
		border-color: var(--borde-oro);
		background: rgba(243, 196, 118, 0.1);
		color: var(--oro-brillo);
	}
</style>
