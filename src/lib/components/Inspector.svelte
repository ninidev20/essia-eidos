<script lang="ts">
	import { STYLE_PROPERTIES, type StyleProperty } from '@essia/eidos-core';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { imageToDataUrl } from '#lib/editor/files.ts';
	import {
		COLOR_PROPERTIES,
		STYLE_LABELS,
		STYLE_OPTIONS,
		TYPE_LABELS,
		VIEWPORTS
	} from '#lib/editor/labels.ts';

	let { editor }: { editor: Editor } = $props();

	const node = $derived(editor.selectedNode);
	const viewport = $derived(VIEWPORTS.find((v) => v.breakpoint === editor.breakpoint));
	const styles = $derived(node?.style[editor.breakpoint] ?? {});
	const isRoot = $derived(node?.id === editor.doc.root);

	function hexOrDefault(value: string | undefined): string {
		return value && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
	}

	async function pickImage(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		if (!file) return;
		try {
			editor.setProps({ src: await imageToDataUrl(file), alt: node?.props.alt || file.name });
		} catch (error) {
			editor.message = {
				kind: 'error',
				text: error instanceof Error ? error.message : String(error)
			};
		}
	}

	function setStyle(property: StyleProperty, value: string) {
		editor.setStyle(property, value);
	}
</script>

<section aria-labelledby="inspector-titulo" class="inspector">
	<h2 id="inspector-titulo" class="panel-title">Propiedades</h2>

	{#if !node}
		<p class="hint">Elige un bloque en la página o en Capas para editarlo.</p>
	{:else}
		<p class="kind">{TYPE_LABELS[node.type]}</p>

		{#if node.type === 'heading' || node.type === 'text' || node.type === 'button'}
			<label>
				Texto
				<textarea
					rows="3"
					value={node.props.text ?? ''}
					onchange={(e) => editor.setProps({ text: e.currentTarget.value })}></textarea>
			</label>
		{/if}

		{#if node.type === 'heading'}
			<label>
				Nivel
				<select
					value={String(node.props.level ?? 1)}
					onchange={(e) => editor.setProps({ level: Number(e.currentTarget.value) as 1 | 2 | 3 })}
				>
					<option value="1">Título principal (h1)</option>
					<option value="2">Subtítulo (h2)</option>
					<option value="3">Título menor (h3)</option>
				</select>
			</label>
		{/if}

		{#if node.type === 'button'}
			<label>
				Enlace
				<input
					type="url"
					placeholder="https://… o #seccion"
					value={node.props.href ?? ''}
					onchange={(e) => editor.setProps({ href: e.currentTarget.value })}
				/>
			</label>
		{/if}

		{#if node.type === 'image'}
			<label>
				Imagen de tu equipo
				<input type="file" accept="image/*" onchange={pickImage} />
			</label>
			<p class="hint">Se convierte a WebP en tu navegador. No se sube a ningún servidor.</p>
			<label>
				Texto alternativo
				<input
					value={node.props.alt ?? ''}
					placeholder="Describe la imagen"
					onchange={(e) => editor.setProps({ alt: e.currentTarget.value })}
				/>
			</label>
		{/if}

		{#if !isRoot}
			<div class="actions" role="group" aria-label="Mover o borrar">
				<button type="button" onclick={() => editor.shift(-1)}>Subir</button>
				<button type="button" onclick={() => editor.shift(1)}>Bajar</button>
				<button type="button" class="danger" onclick={() => editor.remove()}>Borrar</button>
			</div>
		{/if}

		<h3 class="panel-title styles-title">Estilo · {viewport?.label}</h3>
		<p class="hint">{viewport?.help}</p>
		<div class="styles">
			{#each STYLE_PROPERTIES as property (property)}
				<label>
					{STYLE_LABELS[property]}
					{#if STYLE_OPTIONS[property]}
						<select
							value={styles[property] ?? ''}
							onchange={(e) => setStyle(property, e.currentTarget.value)}
						>
							<option value="">—</option>
							{#each STYLE_OPTIONS[property] ?? [] as option (option)}
								<option value={option}>{option}</option>
							{/each}
						</select>
					{:else if COLOR_PROPERTIES.has(property)}
						<span class="color-row">
							<input
								type="color"
								aria-label="{STYLE_LABELS[property]} (selector)"
								value={hexOrDefault(styles[property])}
								onchange={(e) => setStyle(property, e.currentTarget.value)}
							/>
							<input
								value={styles[property] ?? ''}
								placeholder="#faf5ec"
								onchange={(e) => setStyle(property, e.currentTarget.value)}
							/>
						</span>
					{:else}
						<input
							value={styles[property] ?? ''}
							placeholder="p. ej. 16px"
							onchange={(e) => setStyle(property, e.currentTarget.value)}
						/>
					{/if}
				</label>
			{/each}
		</div>
	{/if}
</section>

<style>
	.inspector {
		display: grid;
		gap: 0.7rem;
	}

	label {
		display: grid;
		gap: 0.25rem;
		font-size: 0.85rem;
		color: var(--texto-suave);
	}

	.kind {
		margin: 0;
		font-weight: 600;
		color: var(--oro);
	}

	.hint {
		margin: 0;
		font-size: 0.8rem;
		color: var(--texto-suave);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.danger:hover {
		border-color: var(--error);
		color: var(--error);
	}

	.styles-title {
		margin-top: 0.6rem;
	}

	.styles {
		display: grid;
		gap: 0.55rem;
	}

	.color-row {
		display: grid;
		grid-template-columns: 2.6rem 1fr;
		gap: 0.35rem;
	}

	.color-row input[type='color'] {
		padding: 0.15rem;
	}
</style>
