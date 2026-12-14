<script lang="ts">
	import { createDocument } from 'essia-eidos-core';
	import type { CollabSession } from '#lib/collab/session.svelte.ts';
	import { loadBruma } from '#lib/editor/demo.ts';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import {
		exportReactToDisk,
		exportSvelteToDisk,
		exportToDisk,
		openFromDisk,
		saveToDisk
	} from '#lib/editor/files.ts';
	import EidosMark from './EidosMark.svelte';
	import Icon from './Icon.svelte';
	import Pop from './Pop.svelte';

	let {
		editor,
		collab,
		onShare,
		onLayers,
		onPreview
	}: {
		editor: Editor;
		collab: CollabSession;
		onShare: () => void;
		onLayers: () => void;
		onPreview: () => void;
	} = $props();

	function fail(error: unknown) {
		editor.message = {
			kind: 'error',
			text: error instanceof Error ? error.message : String(error)
		};
	}

	async function open() {
		try {
			const doc = await openFromDisk();
			if (doc) editor.load(doc);
		} catch (error) {
			fail(error);
		}
	}

	function confirmReplace(what: string) {
		const warning = collab.active
			? `¿${what}? También cambia para todas las personas de la sala.`
			: `¿${what}? Lo que no hayas guardado en un archivo se pierde.`;
		return editor.doc.nodes[editor.doc.root].children.length === 0 || confirm(warning);
	}

	function startNew() {
		if (confirmReplace('Empezar un proyecto nuevo')) editor.load(createDocument('Mi página'));
	}

	function showDemo() {
		if (confirmReplace('Abrir el ejemplo Bruma en lugar de tu proyecto')) editor.load(loadBruma());
	}

	function run(close: () => void, action: () => unknown) {
		close();
		try {
			const result = action();
			if (result instanceof Promise) result.catch(fail);
		} catch (error) {
			fail(error);
		}
	}
</script>

<header class="topbar" aria-label="Barra del editor">
	<div class="brand" title="ESSIA Eidos">
		<EidosMark />
	</div>

	<div class="group" role="group" aria-label="Historial">
		<button
			type="button"
			class="icon"
			aria-label="Deshacer"
			title="Deshacer (Ctrl+Z)"
			disabled={!editor.canUndo}
			onclick={() => editor.undo()}
		>
			<Icon name="undo" />
		</button>
		<button
			type="button"
			class="icon"
			aria-label="Rehacer"
			title="Rehacer (Ctrl+Shift+Z)"
			disabled={!editor.canRedo}
			onclick={() => editor.redo()}
		>
			<Icon name="redo" />
		</button>
	</div>

	<div class="views" role="group" aria-label="Tamaño de pantalla">
		<button
			type="button"
			aria-pressed={editor.breakpoint === 'desktop'}
			title="Ver como en una computadora"
			onclick={() => (editor.breakpoint = 'desktop')}
		>
			<Icon name="desktop" /><span class="label">Computadora</span>
		</button>
		<button
			type="button"
			aria-pressed={editor.breakpoint === 'base'}
			title="Ver como en un celular"
			onclick={() => (editor.breakpoint = 'base')}
		>
			<Icon name="phone" /><span class="label">Celular</span>
		</button>
	</div>

	<div class="end">
		{#if collab.active}
			<button type="button" class="live" onclick={onShare} title="Sala de colaboración">
				<span class="dot" aria-hidden="true"></span>
				<span>{collab.peers + 1}</span>
				<span class="visually-hidden">personas en la sala</span>
			</button>
		{/if}

		<button type="button" class="preview" onclick={onPreview} title="Ver la página sin el editor">
			<Icon name="eye" /><span class="label">Vista previa</span>
		</button>

		<Pop label="Exportar" accent triggerClass="export">
			{#snippet trigger()}
				<Icon name="download" /><span class="label">Exportar</span>
			{/snippet}
			{#snippet children(close: () => void)}
				<div class="menu-list">
					<button
						type="button"
						class="menu-item"
						onclick={() => run(close, () => exportToDisk(editor.doc))}
					>
						<Icon name="file" />
						<span>
							<strong>Página web</strong><small>Un archivo HTML listo para publicar</small>
						</span>
					</button>
					<button
						type="button"
						class="menu-item"
						onclick={() => run(close, () => exportSvelteToDisk(editor.doc))}
					>
						<Icon name="code" />
						<span><strong>Proyecto Svelte</strong><small>Svelte 5 con Vite, en un ZIP</small></span>
					</button>
					<button
						type="button"
						class="menu-item"
						onclick={() => run(close, () => exportReactToDisk(editor.doc))}
					>
						<Icon name="code" />
						<span><strong>Proyecto React</strong><small>React con Vite, en un ZIP</small></span>
					</button>
					<button
						type="button"
						class="menu-item"
						onclick={() => run(close, () => saveToDisk(editor.doc))}
					>
						<Icon name="save" />
						<span><strong>Archivo .eidos</strong><small>Para seguir editando después</small></span>
					</button>
				</div>
			{/snippet}
		</Pop>

		<Pop label="Opciones del proyecto" triggerClass="icon">
			{#snippet trigger()}
				<Icon name="more" />
			{/snippet}
			{#snippet children(close: () => void)}
				<div class="menu-list">
					<label class="menu-field">
						<span>Nombre del proyecto</span>
						<input
							value={editor.doc.title}
							onchange={(e) => editor.setTitle(e.currentTarget.value)}
						/>
					</label>
					<button type="button" class="menu-item" onclick={() => run(close, startNew)}>
						<Icon name="plus" /><span><strong>Nuevo proyecto</strong></span>
					</button>
					<button type="button" class="menu-item" onclick={() => run(close, open)}>
						<Icon name="folder" /><span><strong>Abrir archivo .eidos</strong></span>
					</button>
					<button
						type="button"
						class="menu-item"
						onclick={() => run(close, () => saveToDisk(editor.doc))}
					>
						<Icon name="save" /><span><strong>Guardar archivo .eidos</strong></span>
					</button>
					<button type="button" class="menu-item" onclick={() => run(close, showDemo)}>
						<Icon name="sparkle" /><span><strong>Ver ejemplo Bruma</strong></span>
					</button>
					<hr />
					<button type="button" class="menu-item" onclick={() => run(close, onShare)}>
						<Icon name="share" />
						<span>
							<strong>{collab.active ? 'Sala de colaboración' : 'Editar con alguien más'}</strong>
							<small>Directo entre navegadores, sin cuenta</small>
						</span>
					</button>
					<button type="button" class="menu-item" onclick={() => run(close, onLayers)}>
						<Icon name="layers" /><span><strong>Capas</strong></span>
					</button>
					<button
						type="button"
						class="menu-item"
						aria-pressed={editor.breakpoint === 'tablet'}
						onclick={() => run(close, () => (editor.breakpoint = 'tablet'))}
					>
						<Icon name="tablet" /><span><strong>Ver como en una tableta</strong></span>
					</button>
					<hr />
					<p class="menu-note">
						Todo se guarda en este navegador. Nada se sube a un servidor.
						<a
							href="https://github.com/ninidev20/essia-eidos"
							target="_blank"
							rel="noopener noreferrer"
						>
							Código fuente (AGPL-3.0)
						</a>
					</p>
				</div>
			{/snippet}
		</Pop>
	</div>
</header>

<style>
	.topbar {
		position: fixed;
		z-index: 40;
		top: calc(10px + env(safe-area-inset-top));
		left: 50%;
		translate: -50% 0;
		width: min(100% - 20px, 72rem);
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.35rem 0.4rem 0.35rem 0.8rem;
		border: 1px solid var(--borde);
		border-radius: 18px;
		background: rgba(23, 17, 43, 0.78);
		backdrop-filter: blur(18px) saturate(1.2);
		-webkit-backdrop-filter: blur(18px) saturate(1.2);
		box-shadow: 0 18px 50px -24px rgba(4, 2, 10, 0.9);
	}

	.brand {
		display: flex;
		align-items: center;
		margin-right: 0.3rem;
	}

	.brand :global(svg) {
		height: 1.35rem;
	}

	.brand :global(.tool) {
		font-size: 1.2rem;
	}

	.group,
	.end {
		display: flex;
		align-items: center;
		gap: 0.15rem;
	}

	.end {
		margin-left: auto;
		gap: 0.35rem;
	}

	.topbar :global(button) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-height: 2.5rem;
		border-color: transparent;
		background: transparent;
		white-space: nowrap;
	}

	.topbar :global(button.icon) {
		width: 2.5rem;
		padding: 0;
	}

	.topbar :global(button:hover:not(:disabled)) {
		background: rgba(250, 245, 236, 0.07);
		border-color: transparent;
	}

	.views {
		display: flex;
		margin: 0 auto;
		padding: 0.2rem;
		border-radius: 14px;
		background: rgba(11, 7, 24, 0.6);
		border: 1px solid var(--borde);
	}

	.views button {
		border-radius: 10px;
		padding: 0.3rem 0.8rem;
		min-height: 2.2rem;
		color: var(--texto-suave);
	}

	.views button[aria-pressed='true'] {
		background: var(--violeta);
		border-color: transparent;
		color: #fff;
		box-shadow: 0 6px 18px -8px rgba(157, 107, 255, 0.9);
	}

	.views button[aria-pressed='true']:hover {
		background: var(--violeta);
	}

	.topbar :global(button.export) {
		padding: 0.3rem 1rem;
		background: var(--oro);
		color: #1d162b;
		font-weight: 650;
		border-radius: 12px;
	}

	.topbar :global(button.export:hover:not(:disabled)) {
		background: var(--oro-brillo);
	}

	.live {
		color: var(--oro-brillo);
	}

	.dot {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: #7ee2a8;
		box-shadow: 0 0 0 3px rgba(126, 226, 168, 0.2);
	}

	@media (max-width: 64rem) {
		.preview .label {
			display: none;
		}
	}

	@media (max-width: 44rem) {
		.topbar {
			gap: 0.1rem;
			padding: 0.25rem 0.3rem 0.25rem 0.5rem;
			border-radius: 16px;
		}

		.brand :global(.tool) {
			display: none;
		}

		.brand :global(svg) {
			height: 1.05rem;
		}

		.views .label,
		.topbar :global(button.export .label) {
			display: none;
		}

		.views {
			margin: 0 0.1rem;
		}

		.views button {
			padding: 0.3rem 0.55rem;
		}

		.topbar :global(button.export) {
			width: 2.5rem;
			padding: 0;
		}

		.topbar :global(button.icon),
		.preview {
			width: 2.3rem;
			padding: 0;
		}

		.end {
			gap: 0.1rem;
		}
	}

	@media (max-width: 23rem) {
		.brand {
			display: none;
		}
	}
</style>
