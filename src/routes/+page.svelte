<script lang="ts">
	import { onMount } from 'svelte';
	import CreationBar from '#lib/components/CreationBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Inspector from '#lib/components/Inspector.svelte';
	import LayerTree from '#lib/components/LayerTree.svelte';
	import { closeMenus } from '#lib/components/menus.svelte.ts';
	import ShareDialog from '#lib/components/ShareDialog.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { CollabSession } from '#lib/collab/session.svelte.ts';
	import { loadBruma } from '#lib/editor/demo.ts';
	import { DragController } from '#lib/editor/drag.svelte.ts';
	import { Editor } from '#lib/editor/editor.svelte.ts';
	import { loadAutosave, writeAutosave } from '#lib/editor/files.ts';
	import { addImage } from '#lib/editor/images.ts';

	const editor = new Editor();
	const collab = new CollabSession(editor);
	const drag = new DragController();
	let share = $state<{ open(): void }>();
	let ready = $state(false);
	let preview = $state(false);
	let panel = $state<'layers' | 'properties' | null>(null);

	function joinFromHash() {
		collab.joinFromHash(location.hash).catch((error: unknown) => {
			editor.message = {
				kind: 'error',
				text: error instanceof Error ? error.message : String(error)
			};
		});
	}

	onMount(() => {
		// La primera vez se abre el ejemplo Bruma para ver cómo se edita;
		// después, lo último que hiciste en este navegador.
		const saved = loadAutosave();
		editor.load(saved ?? loadBruma());
		// En una pantalla ancha se empieza viendo la computadora; en el celular, el celular.
		if (matchMedia('(min-width: 64rem)').matches) editor.breakpoint = 'desktop';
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

	// Los avisos se van solos; los errores esperan a que los cierres.
	$effect(() => {
		const message = editor.message;
		if (!message || message.kind === 'error') return;
		const timer = setTimeout(() => {
			if (editor.message === message) editor.message = null;
		}, 4500);
		return () => clearTimeout(timer);
	});

	function isTyping(target: EventTarget | null) {
		return (
			target instanceof HTMLElement &&
			(target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
		);
	}

	/** Atajos de teclado. Llegan de esta ventana y del lienzo. */
	function shortcut(key: string, ctrl: boolean, shift: boolean): boolean {
		const lower = key.toLowerCase();
		if (ctrl && lower === 'z') {
			if (shift) editor.redo();
			else editor.undo();
		} else if (ctrl && lower === 'y') {
			editor.redo();
		} else if (ctrl && lower === 'd') {
			editor.duplicate();
		} else if (key === 'Delete' || key === 'Backspace') {
			if (!editor.selected || editor.selected === editor.doc.root) return false;
			editor.remove();
		} else if (key === 'Escape') {
			if (preview) preview = false;
			else if (panel) panel = null;
			else editor.selected = null;
		} else {
			return false;
		}
		return true;
	}

	function onKeydown(event: KeyboardEvent) {
		if (isTyping(event.target) || drag.item) return;
		if (shortcut(event.key, event.ctrlKey || event.metaKey, event.shiftKey)) event.preventDefault();
	}

	function startPreview() {
		closeMenus();
		panel = null;
		preview = true;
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
	<Stage
		{editor}
		{drag}
		{preview}
		onKey={(k: { key: string; ctrl: boolean; shift: boolean }) => shortcut(k.key, k.ctrl, k.shift)}
		onMore={() => (panel = 'properties')}
	/>
{/if}

{#if preview}
	<div class="preview-bar" role="group" aria-label="Vista previa">
		<button type="button" class="back" onclick={() => (preview = false)}>
			<Icon name="back" /> Volver a editar
		</button>
		<span class="views">
			<button
				type="button"
				aria-label="Computadora"
				aria-pressed={editor.breakpoint === 'desktop'}
				onclick={() => (editor.breakpoint = 'desktop')}
			>
				<Icon name="desktop" />
			</button>
			<button
				type="button"
				aria-label="Celular"
				aria-pressed={editor.breakpoint === 'base'}
				onclick={() => (editor.breakpoint = 'base')}
			>
				<Icon name="phone" />
			</button>
		</span>
	</div>
{:else}
	<TopBar
		{editor}
		{collab}
		onShare={() => share?.open()}
		onLayers={() => (panel = 'layers')}
		onPreview={startPreview}
	/>
	{#if !collab.waiting}
		<CreationBar {editor} {drag} onImage={() => addImage(editor)} />
	{/if}

	{#if panel === 'layers'}
		<Sheet title="Capas" onClose={() => (panel = null)}>
			<LayerTree {editor} />
		</Sheet>
	{:else if panel === 'properties'}
		<Sheet title="Más propiedades" onClose={() => (panel = null)}>
			<Inspector {editor} />
		</Sheet>
	{/if}
{/if}

<ShareDialog bind:this={share} {collab} />

{#if editor.message}
	<div class="toast" class:error={editor.message.kind === 'error'} role="status" aria-live="polite">
		<span>{editor.message.text}</span>
		<button type="button" aria-label="Cerrar aviso" onclick={() => (editor.message = null)}>
			<Icon name="close" size={16} />
		</button>
	</div>
{/if}

<style>
	.waiting {
		position: fixed;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.5rem;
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

	.preview-bar {
		position: fixed;
		z-index: 40;
		top: calc(12px + env(safe-area-inset-top));
		left: 50%;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.3rem;
		border: 1px solid var(--borde);
		border-radius: 16px;
		background: rgba(23, 17, 43, 0.86);
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
	}

	.preview-bar button {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 2.5rem;
		border-color: transparent;
		background: transparent;
	}

	.preview-bar .back {
		padding: 0.3rem 0.9rem;
		background: var(--oro);
		color: #1d162b;
		font-weight: 650;
		border-radius: 12px;
	}

	.preview-bar .back:hover {
		background: var(--oro-brillo);
	}

	.views {
		display: flex;
		gap: 0.1rem;
	}

	.views button {
		width: 2.5rem;
		padding: 0;
		justify-content: center;
		border-radius: 10px;
	}

	.views button[aria-pressed='true'] {
		background: var(--violeta);
		color: #fff;
	}

	.toast {
		position: fixed;
		z-index: 70;
		left: 50%;
		bottom: calc(96px + env(safe-area-inset-bottom));
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		max-width: calc(100% - 24px);
		padding: 0.45rem 0.45rem 0.45rem 1rem;
		border: 1px solid var(--borde-oro);
		border-radius: 14px;
		background: rgba(23, 17, 43, 0.96);
		box-shadow: 0 18px 40px -18px rgba(4, 2, 10, 0.95);
		font-size: 0.88rem;
		animation: entra 200ms var(--curva);
	}

	.toast.error {
		border-color: rgba(255, 180, 168, 0.5);
		color: var(--error);
	}

	.toast button {
		display: grid;
		place-items: center;
		width: 2rem;
		min-height: 2rem;
		padding: 0;
		border-color: transparent;
		background: transparent;
	}

	@keyframes entra {
		from {
			opacity: 0;
			translate: -50% 8px;
		}
	}
</style>
