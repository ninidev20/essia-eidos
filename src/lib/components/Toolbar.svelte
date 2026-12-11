<script lang="ts">
	import { createDocument } from 'essia-eidos-core';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import {
		exportReactToDisk,
		exportSvelteToDisk,
		exportToDisk,
		openFromDisk,
		saveToDisk
	} from '#lib/editor/files.ts';
	import { VIEWPORTS } from '#lib/editor/labels.ts';
	import type { CollabSession } from '#lib/collab/session.svelte.ts';
	import EidosMark from './EidosMark.svelte';

	let { editor, collab, onShare }: { editor: Editor; collab: CollabSession; onShare: () => void } =
		$props();

	async function open() {
		try {
			const doc = await openFromDisk();
			if (doc) editor.load(doc);
		} catch (error) {
			editor.message = {
				kind: 'error',
				text: error instanceof Error ? error.message : String(error)
			};
		}
	}

	function startNew() {
		const warning = collab.active
			? '¿Empezar un proyecto nuevo? También se borra para todas las personas de la sala.'
			: '¿Empezar un proyecto nuevo? Lo que no hayas guardado en un archivo se pierde.';
		if (confirm(warning)) {
			editor.load(createDocument('Mi página'));
		}
	}
</script>

<div class="toolbar">
	<div class="brand">
		<EidosMark />
		<label class="title">
			<span class="visually-hidden">Título de la página</span>
			<input
				value={editor.doc.title}
				onchange={(e) => editor.setTitle(e.currentTarget.value)}
				aria-label="Título de la página"
			/>
		</label>
	</div>

	<div class="group" role="group" aria-label="Archivo">
		<button type="button" onclick={startNew}>Nuevo</button>
		<button type="button" onclick={open}>Abrir</button>
		<button type="button" onclick={() => saveToDisk(editor.doc)}>Guardar</button>
		<button type="button" class="primary" onclick={() => exportToDisk(editor.doc)}>
			Exportar HTML
		</button>
		<button
			type="button"
			title="Proyecto de Svelte 5 con Vite, en un ZIP"
			onclick={() => exportSvelteToDisk(editor.doc)}
		>
			Exportar Svelte
		</button>
		<button
			type="button"
			title="Proyecto de React con Vite, en un ZIP"
			onclick={() => exportReactToDisk(editor.doc)}
		>
			Exportar React
		</button>
	</div>

	<div class="group" role="group" aria-label="Colaborar">
		<button type="button" class:live={collab.active} onclick={onShare}>
			{#if collab.active}
				<span class="dot" aria-hidden="true"></span>
				En sala · {collab.peers + 1}
			{:else}
				Compartir
			{/if}
		</button>
	</div>

	<div class="group" role="group" aria-label="Historial">
		<button type="button" disabled={!editor.canUndo} onclick={() => editor.undo()}>Deshacer</button>
		<button type="button" disabled={!editor.canRedo} onclick={() => editor.redo()}>Rehacer</button>
	</div>

	<div class="group" role="group" aria-label="Tamaño de pantalla">
		{#each VIEWPORTS as viewport (viewport.breakpoint)}
			<button
				type="button"
				aria-pressed={editor.breakpoint === viewport.breakpoint}
				title={viewport.help}
				onclick={() => (editor.breakpoint = viewport.breakpoint)}
			>
				{viewport.label}
			</button>
		{/each}
	</div>
</div>

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.6rem 0.9rem;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex: 1 1 16rem;
		min-width: 0;
	}

	.title {
		flex: 1;
		min-width: 0;
	}

	.group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.live {
		border-color: var(--borde-oro);
		background: rgba(243, 196, 118, 0.11);
		color: var(--oro-brillo);
		font-family: var(--mono);
		font-size: 0.85rem;
	}

	.dot {
		display: inline-block;
		width: 0.5rem;
		height: 0.5rem;
		margin-right: 0.35rem;
		border-radius: 50%;
		background: var(--oro);
		box-shadow: 0 0 10px var(--oro);
	}

	.primary {
		background: linear-gradient(135deg, #fff4da, var(--oro) 55%, #e5a94c);
		color: var(--fondo-hondo);
		border-color: transparent;
		font-weight: 650;
		box-shadow: 0 10px 28px -14px rgba(243, 196, 118, 0.8);
	}

	.primary:hover:not(:disabled) {
		background: linear-gradient(135deg, #fff4da, #f8d288 55%, var(--oro));
		border-color: transparent;
	}
</style>
