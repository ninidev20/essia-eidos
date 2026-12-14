<script lang="ts">
	import type { TemplateKind } from '#lib/editor/compositions.ts';
	import type { DragController, DragItem } from '#lib/editor/drag.svelte.ts';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import Icon, { type IconName } from './Icon.svelte';
	import Pop from './Pop.svelte';

	let {
		editor,
		drag,
		onImage
	}: {
		editor: Editor;
		drag: DragController;
		/** Pide una imagen y la pone donde corresponde. */
		onImage: () => void;
	} = $props();

	const COLUMNS: { kind: TemplateKind; label: string; hint: string }[] = [
		{ kind: 'columns2', label: 'Dos columnas', hint: 'Dos zonas para llenar' },
		{ kind: 'columns3', label: 'Tres columnas', hint: 'Tres zonas para llenar' },
		{ kind: 'text-image', label: 'Texto con imagen', hint: 'Foto a la derecha' },
		{ kind: 'image-text', label: 'Imagen con texto', hint: 'Foto a la izquierda' },
		{ kind: 'grid', label: 'Cuadrícula', hint: 'Tres tarjetas' }
	];

	const MORE: { kind: TemplateKind; label: string; hint: string }[] = [
		{ kind: 'cover', label: 'Portada', hint: 'Una bienvenida grande' },
		{ kind: 'centered', label: 'Contenido centrado', hint: 'Título, texto y botón' },
		{ kind: 'call-to-action', label: 'Llamada a la acción', hint: 'Invita a dar un paso' },
		{ kind: 'horizontal', label: 'En horizontal', hint: 'Bloques uno al lado del otro' }
	];

	interface Tool {
		item: DragItem;
		icon: IconName;
		tap: () => void;
	}

	const tools: Tool[] = [
		{
			item: { id: null, type: 'section', template: 'vertical', label: 'Sección' },
			icon: 'section',
			tap: () => editor.insert('vertical')
		},
		{
			item: { id: null, type: 'text', label: 'Texto' },
			icon: 'text',
			tap: () => editor.place('text')
		},
		{ item: { id: null, type: 'image', label: 'Imagen' }, icon: 'image', tap: () => onImage() },
		{
			item: { id: null, type: 'button', label: 'Botón' },
			icon: 'button',
			tap: () => editor.place('button')
		}
	];

	function tap(tool: Tool) {
		if (drag.swallowClick()) return;
		tool.tap();
	}

	function pick(close: () => void, action: () => unknown) {
		close();
		action();
	}
</script>

<nav class="creation" aria-label="Añadir a la página">
	{#each tools as tool (tool.item.label)}
		<button
			type="button"
			class="tool"
			title="Toca para añadir o arrastra hasta el lugar"
			onpointerdown={(e) => drag.press(e, tool.item)}
			onclick={() => tap(tool)}
		>
			<Icon name={tool.icon} size={22} />
			<span>{tool.item.label}</span>
		</button>
	{/each}

	<span
		class="tool-wrap"
		role="presentation"
		onpointerdown={(e) =>
			drag.press(e, { id: null, type: 'section', template: 'columns2', label: 'Columnas' })}
	>
		<Pop label="Columnas" up triggerClass="tool" title="Secciones con varias columnas">
			{#snippet trigger()}
				<Icon name="columns" size={22} />
				<span>Columnas</span>
			{/snippet}
			{#snippet children(close: () => void)}
				<p class="menu-title">Añadir una sección con</p>
				<div class="menu-list">
					{#each COLUMNS as option (option.kind)}
						<button
							type="button"
							class="menu-item"
							onclick={() => pick(close, () => editor.insert(option.kind))}
						>
							<Icon name="columns" />
							<span><strong>{option.label}</strong><small>{option.hint}</small></span>
						</button>
					{/each}
				</div>
				<p class="menu-note">En el celular, las columnas se ponen una debajo de la otra.</p>
			{/snippet}
		</Pop>
	</span>

	<span class="divider" aria-hidden="true"></span>

	<Pop label="Más bloques" up triggerClass="tool more" title="Más bloques y secciones listas">
		{#snippet trigger()}
			<Icon name="plus" size={22} />
			<span>Más</span>
		{/snippet}
		{#snippet children(close: () => void)}
			<p class="menu-title">Bloques</p>
			<div class="menu-list">
				<button
					type="button"
					class="menu-item"
					onclick={() => pick(close, () => editor.place('heading'))}
				>
					<Icon name="heading" /><span><strong>Título</strong><small>Un texto grande</small></span>
				</button>
				<button
					type="button"
					class="menu-item"
					onclick={() => pick(close, () => editor.place('stack'))}
				>
					<Icon name="section" />
					<span><strong>Grupo</strong><small>Junta bloques para moverlos juntos</small></span>
				</button>
			</div>
			<p class="menu-title">Secciones listas</p>
			<div class="menu-list">
				{#each MORE as option (option.kind)}
					<button
						type="button"
						class="menu-item"
						onclick={() => pick(close, () => editor.insert(option.kind))}
					>
						<Icon name="sparkle" />
						<span><strong>{option.label}</strong><small>{option.hint}</small></span>
					</button>
				{/each}
			</div>
		{/snippet}
	</Pop>
</nav>

<style>
	.creation {
		position: fixed;
		z-index: 40;
		left: 50%;
		bottom: calc(14px + env(safe-area-inset-bottom));
		translate: -50% 0;
		max-width: calc(100% - 20px);
		display: flex;
		align-items: center;
		gap: 0.15rem;
		padding: 0.35rem;
		overflow-x: auto;
		scrollbar-width: none;
		border: 1px solid var(--borde);
		border-radius: 20px;
		background: rgba(23, 17, 43, 0.8);
		backdrop-filter: blur(18px) saturate(1.2);
		-webkit-backdrop-filter: blur(18px) saturate(1.2);
		box-shadow: 0 18px 50px -20px rgba(4, 2, 10, 0.95);
	}

	.creation :global(.tool) {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.2rem;
		min-width: 4.4rem;
		min-height: 3.6rem;
		padding: 0.35rem 0.6rem;
		border: 1px solid transparent;
		border-radius: 14px;
		background: transparent;
		color: var(--texto-suave);
		font-size: 0.78rem;
		touch-action: pan-x;
		user-select: none;
		-webkit-user-select: none;
	}

	.creation :global(.tool:hover:not(:disabled)),
	.creation :global(.tool[aria-expanded='true']) {
		background: rgba(157, 107, 255, 0.14);
		border-color: transparent;
		color: var(--texto);
	}

	.creation :global(.tool svg) {
		color: var(--lavanda);
	}

	.tool-wrap {
		display: contents;
	}

	.divider {
		width: 1px;
		align-self: stretch;
		margin: 0.4rem 0.2rem;
		background: var(--borde);
	}

	@media (max-width: 26rem) {
		.creation {
			left: 8px;
			right: 8px;
			translate: none;
			max-width: none;
			justify-content: space-between;
			gap: 0;
			padding: 0.25rem;
		}

		.creation :global(.tool) {
			min-width: 3.2rem;
			padding: 0.3rem 0.15rem;
			font-size: 0.7rem;
			flex: 1;
		}

		.divider {
			display: none;
		}
	}
</style>
