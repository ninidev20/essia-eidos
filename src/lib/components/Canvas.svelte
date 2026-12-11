<script lang="ts">
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { VIEWPORTS } from '#lib/editor/labels.ts';
	import { PREVIEW_SHELL, previewUpdate } from '#lib/editor/preview.ts';

	let { editor }: { editor: Editor } = $props();
	let frame: HTMLIFrameElement | undefined = $state();

	const width = $derived(VIEWPORTS.find((v) => v.breakpoint === editor.breakpoint)?.width ?? 360);
	// El lienzo se carga una vez; cada cambio viaja por postMessage, así no
	// parpadea ni pierde el scroll.
	let ready = $state(false);
	const update = $derived(previewUpdate(editor.doc, editor.selected));

	$effect(() => {
		if (ready) frame?.contentWindow?.postMessage(update, '*');
	});

	// La página llega renderizada desde el servidor: el lienzo puede cargar y
	// avisar «listo» antes de que la app escuche. Por eso, al montar, la app le
	// pregunta y el lienzo vuelve a avisar.
	$effect(() => {
		frame?.contentWindow?.postMessage({ type: 'eidos-ping' }, '*');
	});

	function onMessage(event: MessageEvent) {
		if (!frame || event.source !== frame.contentWindow) return;
		const data = event.data as { type?: string; id?: unknown } | null;
		if (data?.type === 'eidos-ready') {
			ready = true;
			frame.contentWindow?.postMessage($state.snapshot(update), '*');
			return;
		}
		if (data?.type !== 'eidos-select') return;
		editor.selected = typeof data.id === 'string' && editor.doc.nodes[data.id] ? data.id : null;
	}
</script>

<svelte:window onmessage={onMessage} />

<div class="stage">
	<p class="size">{width} px</p>
	<iframe
		bind:this={frame}
		title="Vista de tu página"
		sandbox="allow-scripts"
		srcdoc={PREVIEW_SHELL}
		onload={() => frame?.contentWindow?.postMessage({ type: 'eidos-ping' }, '*')}
		style:width="{width}px"
	></iframe>
</div>

<style>
	.stage {
		height: 100%;
		overflow: auto;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
	}

	.size {
		margin: 0;
		font-family: var(--mono);
		font-size: 0.75rem;
		letter-spacing: 0.06em;
		color: var(--texto-tenue);
	}

	iframe {
		flex: 1;
		min-height: 32rem;
		max-width: none;
		border: 1px solid var(--borde-oro);
		border-radius: var(--radio);
		background: #fff;
		box-shadow:
			0 30px 80px -40px rgba(4, 2, 10, 0.95),
			0 0 0 6px rgba(250, 245, 236, 0.025);
	}
</style>
