<script lang="ts">
	import { onMount } from 'svelte';
	import BlockPalette from '#lib/components/BlockPalette.svelte';
	import Canvas from '#lib/components/Canvas.svelte';
	import Inspector from '#lib/components/Inspector.svelte';
	import LayerTree from '#lib/components/LayerTree.svelte';
	import Toolbar from '#lib/components/Toolbar.svelte';
	import { Editor } from '#lib/editor/editor.svelte.ts';
	import { loadAutosave, writeAutosave } from '#lib/editor/files.ts';

	const editor = new Editor();
	let ready = $state(false);

	onMount(() => {
		const saved = loadAutosave();
		if (saved) editor.load(saved);
		ready = true;
	});

	$effect(() => {
		if (ready) writeAutosave(editor.doc);
	});

	function isTyping(target: EventTarget | null) {
		return (
			target instanceof HTMLElement &&
			(target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
		);
	}

	function onKeydown(event: KeyboardEvent) {
		if (isTyping(event.target)) return;
		const mod = event.ctrlKey || event.metaKey;
		if (mod && event.key.toLowerCase() === 'z') {
			event.preventDefault();
			if (event.shiftKey) editor.redo();
			else editor.undo();
		} else if (mod && event.key.toLowerCase() === 'y') {
			event.preventDefault();
			editor.redo();
		} else if (event.key === 'Delete' || event.key === 'Backspace') {
			if (editor.selected && editor.selected !== editor.doc.root) {
				event.preventDefault();
				editor.remove();
			}
		} else if (event.key === 'Escape') {
			editor.selected = null;
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

<svelte:head>
	<title>ESSIA Eidos · Diseña tu página en el navegador</title>
	<meta
		name="description"
		content="Editor visual de páginas web, open source. Todo pasa en tu navegador: sin cuenta, sin subir tus archivos."
	/>
</svelte:head>

<div class="layout">
	<header>
		<Toolbar {editor} />
	</header>

	<aside id="tools" aria-label="Bloques y capas">
		<BlockPalette {editor} />
		<LayerTree {editor} />
	</aside>

	<main>
		<Canvas {editor} />
	</main>

	<aside id="properties" aria-label="Propiedades del bloque">
		<Inspector {editor} />
	</aside>

	<footer>
		<p role="status" aria-live="polite" class:error={editor.message?.kind === 'error'}>
			{editor.message?.text ??
				'Todo se guarda en este navegador. Usa Guardar para llevarte el archivo .eidos.'}
		</p>
		<p class="credits">
			Hecho por NiniDev20 ·
			<a href="https://github.com/ninidev20/essia-eidos" target="_blank" rel="noopener noreferrer">
				Código fuente (AGPL-3.0)
			</a>
		</p>
	</footer>
</div>

<style>
	.layout {
		display: grid;
		grid-template-areas:
			'header'
			'content'
			'tools'
			'properties'
			'footer';
		grid-template-rows: auto minmax(70vh, 1fr) auto auto auto;
		min-height: 100vh;
	}

	@media (min-width: 64rem) {
		.layout {
			grid-template-areas:
				'header header header'
				'tools content properties'
				'footer footer footer';
			grid-template-columns: 15rem 1fr 18rem;
			grid-template-rows: auto 1fr auto;
			height: 100vh;
			min-height: 0;
		}

		#tools,
		#properties {
			overflow: auto;
		}

		main {
			min-height: 0;
		}
	}

	header {
		grid-area: header;
		border-bottom: 1px solid var(--borde);
		background: var(--panel);
	}

	#tools {
		grid-area: tools;
		display: grid;
		align-content: start;
		gap: 1.4rem;
		padding: 1rem;
		background: var(--panel);
		border-right: 1px solid var(--borde);
	}

	main {
		grid-area: content;
		min-width: 0;
	}

	#properties {
		grid-area: properties;
		padding: 1rem;
		background: var(--panel);
		border-left: 1px solid var(--borde);
	}

	footer {
		grid-area: footer;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		padding: 0.5rem 0.9rem;
		border-top: 1px solid var(--borde);
		font-size: 0.8rem;
		color: var(--texto-suave);
	}

	footer p {
		margin: 0;
	}

	footer .error {
		color: var(--error);
	}

	footer a {
		color: var(--oro);
	}
</style>
