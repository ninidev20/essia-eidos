<script lang="ts">
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { flattenTree, nodeLabel } from '#lib/editor/labels.ts';

	let { editor }: { editor: Editor } = $props();
	const rows = $derived(flattenTree(editor.doc));
</script>

<section aria-labelledby="capas-titulo">
	<h2 id="capas-titulo" class="panel-title">Capas</h2>
	<ul class="layers">
		{#each rows as row (row.id)}
			<li style:--depth={row.depth}>
				<button
					type="button"
					aria-current={editor.selected === row.id ? 'true' : undefined}
					onclick={() => (editor.selected = row.id)}
				>
					{nodeLabel(row.node)}
				</button>
			</li>
		{/each}
	</ul>
</section>

<style>
	.layers {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
	}

	.layers li {
		padding-left: calc(var(--depth) * 0.85rem);
	}

	.layers button {
		width: 100%;
		text-align: left;
		background: transparent;
		border-color: transparent;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.layers button[aria-current='true'] {
		border-color: var(--seda);
		background: var(--panel-2);
	}
</style>
