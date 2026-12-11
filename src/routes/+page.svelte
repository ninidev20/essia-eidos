<script lang="ts">
	import { onMount } from 'svelte';
	import BlockPalette from '#lib/components/BlockPalette.svelte';
	import Canvas from '#lib/components/Canvas.svelte';
	import Inspector from '#lib/components/Inspector.svelte';
	import LayerTree from '#lib/components/LayerTree.svelte';
	import ShareDialog from '#lib/components/ShareDialog.svelte';
	import Toolbar from '#lib/components/Toolbar.svelte';
	import { CollabSession } from '#lib/collab/session.svelte.ts';
	import { Editor } from '#lib/editor/editor.svelte.ts';
	import { loadAutosave, writeAutosave } from '#lib/editor/files.ts';

	const editor = new Editor();
	const collab = new CollabSession(editor);
	let share = $state<{ open(): void }>();
	let ready = $state(false);

	function joinFromHash() {
		collab.joinFromHash(location.hash).catch((error: unknown) => {
			editor.message = {
				kind: 'error',
				text: error instanceof Error ? error.message : String(error)
			};
		});
	}

	onMount(() => {
		const saved = loadAutosave();
		if (saved) editor.load(saved);
		ready = true;
		joinFromHash();
		window.addEventListener('hashchange', joinFromHash);
		return () => {
			window.removeEventListener('hashchange', joinFromHash);
			collab.leave();
		};
	});

	// La página compartida de otra persona no reemplaza la tuya guardada aquí.
	$effect(() => {
		if (ready && collab.role !== 'guest') writeAutosave(editor.doc);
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
		<Toolbar {editor} {collab} onShare={() => share?.open()} />
		<ShareDialog bind:this={share} {collab} />
	</header>

	<aside id="tools" aria-label="Bloques y capas">
		<BlockPalette {editor} />
		<LayerTree {editor} />
	</aside>

	<main>
		{#if collab.waiting}
			<div class="waiting" role="status">
				<p>Esperando el proyecto compartido…</p>
				<p class="small">
					Llega cuando alguien que ya está en la sala esté conectado. Si nadie responde, pide que te
					compartan el link otra vez.
				</p>
				<button type="button" onclick={() => collab.leave()}>Volver a mi página</button>
			</div>
		{:else}
			<Canvas {editor} />
		{/if}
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
		background: rgba(14, 9, 29, 0.78);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		box-shadow: inset 0 -1px 0 rgba(243, 196, 118, 0.08);
	}

	#tools {
		grid-area: tools;
		display: grid;
		align-content: start;
		gap: 1.4rem;
		padding: 1rem;
		background: var(--panel);
		border-right: 1px solid var(--borde);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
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
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}

	.waiting {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.5rem;
		height: 100%;
		padding: 2rem;
		text-align: center;
	}

	.waiting p {
		margin: 0;
		max-width: 28rem;
	}

	.waiting .small {
		color: var(--texto-suave);
		font-size: 0.9rem;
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
		color: var(--texto-tenue);
		background: rgba(11, 7, 24, 0.72);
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
