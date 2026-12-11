<script lang="ts">
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { PALETTE, TYPE_LABELS } from '#lib/editor/labels.ts';

	let { editor }: { editor: Editor } = $props();
</script>

<section aria-labelledby="paleta-titulo">
	<h2 id="paleta-titulo" class="panel-title">Añadir</h2>
	<ul class="palette">
		{#each PALETTE as item (item.type)}
			<li>
				<button type="button" title={item.hint} onclick={() => editor.add(item.type)}>
					+ {TYPE_LABELS[item.type]}
				</button>
			</li>
		{/each}
	</ul>
</section>

<style>
	.palette {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		gap: 0.4rem;
	}

	.palette button {
		width: 100%;
		text-align: left;
	}
</style>
