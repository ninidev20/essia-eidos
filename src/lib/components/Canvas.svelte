<script lang="ts">
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { VIEWPORTS } from '#lib/editor/labels.ts';
	import { buildPreview } from '#lib/editor/preview.ts';

	let { editor }: { editor: Editor } = $props();
	let frame: HTMLIFrameElement | undefined = $state();

	const width = $derived(VIEWPORTS.find((v) => v.breakpoint === editor.breakpoint)?.width ?? 360);
	const srcdoc = $derived(buildPreview(editor.doc, editor.selected));

	function onMessage(event: MessageEvent) {
		if (!frame || event.source !== frame.contentWindow) return;
		const data = event.data as { type?: string; id?: unknown } | null;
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
		{srcdoc}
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
		color: var(--texto-suave);
	}

	iframe {
		flex: 1;
		min-height: 32rem;
		max-width: none;
		border: 1px solid var(--borde);
		border-radius: var(--radio);
		background: #fff;
	}
</style>
