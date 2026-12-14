<script lang="ts">
	import type { StyleProperty } from 'essia-eidos-core';
	import { currentLayout, isColumnsContainer, LAYOUTS } from '#lib/editor/compositions.ts';
	import type { DragController } from '#lib/editor/drag.svelte.ts';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { TYPE_LABELS } from '#lib/editor/labels.ts';
	import { resolvedStyle } from '#lib/editor/placement.ts';
	import {
		ALIGNS,
		ASPECTS,
		BORDERS,
		BUTTON_SIZES,
		defaultFontSize,
		FONTS,
		GAPS,
		PADDINGS,
		RADII,
		stepSize,
		SWATCHES,
		TEXT_STYLES
	} from '#lib/editor/presets.ts';
	import { findParent } from 'essia-eidos-core';
	import Icon from './Icon.svelte';
	import Pop from './Pop.svelte';

	let {
		editor,
		drag,
		docked = false,
		onEdit,
		onReplaceImage,
		onMore
	}: {
		editor: Editor;
		drag: DragController;
		/** En el celular la barra va abajo, en una fila que se desliza. */
		docked?: boolean;
		onEdit: () => void;
		onReplaceImage: () => void;
		onMore: () => void;
	} = $props();

	const node = $derived(editor.selectedNode);
	const isRoot = $derived(node?.id === editor.doc.root);
	const parent = $derived(node ? findParent(editor.doc, node.id) : undefined);
	const isColumn = $derived(!!parent && isColumnsContainer(editor.doc, parent));
	const kindLabel = $derived(
		!node ? '' : isRoot ? 'Página' : isColumn ? 'Columna' : TYPE_LABELS[node.type]
	);
	const layout = $derived(node ? currentLayout(editor.doc, node.id) : null);
	const up = $derived(docked);

	const style = (property: StyleProperty) =>
		node ? resolvedStyle(node, editor.breakpoint, property) : undefined;

	const isText = $derived(node?.type === 'heading' || node?.type === 'text');
	const isContainer = $derived(node?.type === 'section' || node?.type === 'stack' || isRoot);
	const bold = $derived(Number.parseInt(style('font-weight') ?? '', 10) >= 600);
	const italic = $derived(style('font-style') === 'italic');
	const fontSize = $derived(
		style('font-size') ?? `${defaultFontSize(node?.type ?? 'text', node?.props.level)}px`
	);
	const align = $derived(style('text-align') ?? 'left');
	const alignIcon = $derived(align === 'center' ? 'center' : align === 'right' ? 'right' : 'left');
	const textStyle = $derived(
		TEXT_STYLES.find(
			(s) => s.type === node?.type && (s.type === 'text' || s.level === (node?.props.level ?? 1))
		)
	);

	function grow(delta: number) {
		const base = defaultFontSize(node?.type ?? 'text', node?.props.level);
		editor.setLooks([['font-size', stepSize(style('font-size'), base, delta)]], false);
	}

	function setAlign(value: 'left' | 'center' | 'right') {
		const entries: [StyleProperty, string][] = [['text-align', value]];
		const flex = style('display') === 'flex' && style('flex-direction') !== 'row';
		if (isContainer && flex) {
			const items = value === 'left' ? 'flex-start' : value === 'right' ? 'flex-end' : 'center';
			entries.push(['align-items', items]);
		}
		editor.setLooks(entries);
	}

	function pick(close: () => void, action: () => unknown) {
		action();
		close();
	}

	function grip(event: PointerEvent) {
		if (!node || isRoot) return;
		const type = node.type === 'page' ? 'section' : node.type;
		drag.press(event, { id: node.id, type, label: kindLabel }, false);
	}
</script>

{#snippet colors(property: StyleProperty, title: string, allowNone = false)}
	<Pop label={title} {up} triggerClass="tb">
		{#snippet trigger()}
			<span class="dot" style:background={style(property) || 'transparent'}></span>
			<span class="label">{title}</span>
		{/snippet}
		{#snippet children(close: () => void)}
			<p class="menu-title">{title}</p>
			<div class="swatches">
				{#each SWATCHES as color (color)}
					<button
						type="button"
						class="swatch"
						style:background={color}
						aria-label={color}
						aria-pressed={style(property)?.toLowerCase() === color}
						onclick={() => pick(close, () => editor.setLook(property, color))}
					></button>
				{/each}
				<label class="swatch custom" title="Otro color">
					<span class="visually-hidden">Otro color</span>
					<input
						type="color"
						value={/^#[0-9a-f]{6}$/i.test(style(property) ?? '') ? style(property) : '#9d6bff'}
						onchange={(e) => editor.setLook(property, e.currentTarget.value)}
					/>
				</label>
			</div>
			{#if allowNone}
				<div class="chips">
					<button type="button" onclick={() => pick(close, () => editor.setLook(property, ''))}>
						Sin color
					</button>
				</div>
			{/if}
		{/snippet}
	</Pop>
{/snippet}

{#snippet shape()}
	<Pop label="Forma" {up} triggerClass="tb">
		{#snippet trigger()}
			<Icon name="corner" /><span class="label">Forma</span>
		{/snippet}
		{#snippet children(close: () => void)}
			<p class="menu-title">Esquinas</p>
			<div class="chips">
				{#each RADII as option (option.value)}
					<button
						type="button"
						aria-pressed={(style('border-radius') ?? '0') === option.value}
						onclick={() => pick(close, () => editor.setLook('border-radius', option.value))}
					>
						{option.label}
					</button>
				{/each}
			</div>
			<p class="menu-title">Borde</p>
			<div class="chips">
				{#each BORDERS as option (option.label)}
					<button
						type="button"
						aria-pressed={(style('border') ?? '') === option.value}
						onclick={() => pick(close, () => editor.setLook('border', option.value))}
					>
						{option.label}
					</button>
				{/each}
			</div>
		{/snippet}
	</Pop>
{/snippet}

{#if node}
	<div class="bar" class:docked role="toolbar" aria-label="Opciones de {kindLabel}">
		{#if !isRoot && !isColumn}
			<button
				type="button"
				class="tb grip"
				aria-label="Arrastrar para mover"
				title="Arrastra para mover"
				onpointerdown={grip}
			>
				<Icon name="grip" />
			</button>
		{/if}
		<span class="kind">{kindLabel}</span>

		{#if isText}
			<Pop label="Estilo del texto" {up} triggerClass="tb">
				{#snippet trigger()}
					<span class="label strong">{textStyle?.label ?? 'Texto'}</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<div class="menu-list">
						{#each TEXT_STYLES as option (option.label)}
							<button
								type="button"
								class="menu-item"
								aria-pressed={option === textStyle}
								onclick={() => pick(close, () => editor.convert(option.type, option.level))}
							>
								<span><strong>{option.label}</strong></span>
							</button>
						{/each}
					</div>
				{/snippet}
			</Pop>
		{/if}

		{#if isText || node.type === 'button'}
			<button type="button" class="tb" title="Escribir el texto" onclick={onEdit}>
				<Icon name="pencil" /><span class="label">Escribir</span>
			</button>
		{/if}

		{#if isText}
			<Pop label="Tipo de letra" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="type" /><span class="label">Letra</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<div class="menu-list">
						{#each FONTS as font (font.value)}
							<button
								type="button"
								class="menu-item"
								style:font-family={font.value}
								aria-pressed={style('font-family') === font.value}
								onclick={() => pick(close, () => editor.setLook('font-family', font.value))}
							>
								<span><strong>{font.label}</strong><small>Café entre nubes</small></span>
							</button>
						{/each}
					</div>
				{/snippet}
			</Pop>
			<span class="stepper" role="group" aria-label="Tamaño de letra">
				<button type="button" class="tb" aria-label="Letra más pequeña" onclick={() => grow(-2)}>
					−
				</button>
				<span class="value" title="Tamaño en esta vista">{fontSize}</span>
				<button type="button" class="tb" aria-label="Letra más grande" onclick={() => grow(2)}>
					+
				</button>
			</span>
			{@render colors('color', 'Color')}
			<button
				type="button"
				class="tb"
				aria-label="Negrita"
				aria-pressed={bold}
				onclick={() => editor.setLook('font-weight', bold ? '400' : '700')}
			>
				<Icon name="bold" />
			</button>
			<button
				type="button"
				class="tb"
				aria-label="Cursiva"
				aria-pressed={italic}
				onclick={() => editor.setLook('font-style', italic ? 'normal' : 'italic')}
			>
				<Icon name="italic" />
			</button>
		{/if}

		{#if isText || isContainer}
			<Pop label="Alineación" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name={alignIcon} />
				{/snippet}
				{#snippet children(close: () => void)}
					<div class="chips">
						{#each ALIGNS as option (option.value)}
							<button
								type="button"
								aria-pressed={align === option.value}
								onclick={() => pick(close, () => setAlign(option.value))}
							>
								<Icon name={option.value} />
								{option.label}
							</button>
						{/each}
					</div>
				{/snippet}
			</Pop>
		{/if}

		{#if node.type === 'image'}
			<button type="button" class="tb strong" onclick={onReplaceImage}>
				<Icon name="image" /><span class="label">Cambiar imagen</span>
			</button>
			<Pop label="Recorte" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="crop" /><span class="label">Recorte</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<p class="menu-title">Proporción</p>
					<div class="chips">
						{#each ASPECTS as option (option.label)}
							<button
								type="button"
								aria-pressed={(style('aspect-ratio') ?? '') === option.value}
								onclick={() =>
									pick(close, () =>
										editor.setLooks([
											['aspect-ratio', option.value],
											['object-fit', option.value ? 'cover' : '']
										])
									)}
							>
								{option.label}
							</button>
						{/each}
					</div>
				{/snippet}
			</Pop>
			{@render shape()}
			<Pop label="Opacidad" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="opacity" />
				{/snippet}
				{#snippet children(close: () => void)}
					<p class="menu-title">Opacidad</p>
					<label class="range-row">
						<span class="visually-hidden">Opacidad</span>
						<input
							type="range"
							min="10"
							max="100"
							step="5"
							value={Math.round(Number(style('opacity') ?? '1') * 100)}
							onchange={(e) => {
								const value = e.currentTarget.value;
								editor.setLook('opacity', value === '100' ? '' : String(Number(value) / 100));
								close();
							}}
						/>
					</label>
				{/snippet}
			</Pop>
			<Pop label="Texto alternativo" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="alt" /><span class="label">Alt</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<label class="menu-field">
						<span>Describe la imagen para quien no puede verla</span>
						<input
							value={node.props.alt ?? ''}
							placeholder="Una taza de café sobre la mesa"
							onchange={(e) => {
								editor.setProps({ alt: e.currentTarget.value });
								close();
							}}
						/>
					</label>
				{/snippet}
			</Pop>
		{/if}

		{#if node.type === 'button'}
			<Pop label="Enlace" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="link" /><span class="label">Enlace</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<label class="menu-field">
						<span>¿A dónde lleva el botón?</span>
						<input
							type="url"
							value={node.props.href ?? ''}
							placeholder="https://… o #seccion"
							onchange={(e) => {
								editor.setProps({ href: e.currentTarget.value });
								close();
							}}
						/>
					</label>
				{/snippet}
			</Pop>
			{@render colors('background-color', 'Fondo')}
			{@render colors('color', 'Texto')}
			{@render shape()}
			<Pop label="Tamaño del botón" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="size" /><span class="label">Tamaño</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<div class="chips">
						{#each BUTTON_SIZES as option (option.label)}
							<button
								type="button"
								aria-pressed={style('padding') === option.padding}
								onclick={() =>
									pick(close, () =>
										editor.setLooks(
											[
												['padding', option.padding],
												['font-size', option.size]
											],
											false
										)
									)}
							>
								{option.label}
							</button>
						{/each}
					</div>
					<p class="menu-title">Espacio alrededor</p>
					<div class="chips">
						{#each GAPS as option (option.label)}
							<button
								type="button"
								aria-pressed={style('margin') === `${option.value} 0`}
								onclick={() =>
									pick(close, () => editor.setLooks([['margin', `${option.value} 0`]], false))}
							>
								{option.label}
							</button>
						{/each}
					</div>
				{/snippet}
			</Pop>
		{/if}

		{#if isContainer}
			{#if !isRoot}
				<Pop label="Distribución" {up} triggerClass="tb">
					{#snippet trigger()}
						<Icon name="columns" /><span class="label">Distribución</span>
					{/snippet}
					{#snippet children(close: () => void)}
						<div class="menu-list">
							{#each LAYOUTS as option (option.kind)}
								<button
									type="button"
									class="menu-item"
									aria-pressed={layout === option.kind}
									onclick={() => pick(close, () => editor.layout(option.kind))}
								>
									<span><strong>{option.label}</strong><small>{option.hint}</small></span>
								</button>
							{/each}
						</div>
						<p class="menu-note">
							Nada se borra al cambiar: los bloques pasan a la primera columna.
						</p>
					{/snippet}
				</Pop>
			{/if}
			{@render colors('background-color', 'Fondo', true)}
			<Pop label="Espacios" {up} triggerClass="tb">
				{#snippet trigger()}
					<Icon name="spacing" /><span class="label">Espacios</span>
				{/snippet}
				{#snippet children(close: () => void)}
					<p class="menu-title">Entre bloques</p>
					<div class="chips">
						{#each GAPS as option (option.label)}
							<button
								type="button"
								aria-pressed={style('gap') === option.value}
								onclick={() => pick(close, () => editor.setLooks([['gap', option.value]], false))}
							>
								{option.label}
							</button>
						{/each}
					</div>
					<p class="menu-title">Relleno</p>
					<div class="chips">
						{#each PADDINGS as option (option.label)}
							<button
								type="button"
								aria-pressed={style('padding') === option.value}
								onclick={() =>
									pick(close, () => editor.setLooks([['padding', option.value]], false))}
							>
								{option.label}
							</button>
						{/each}
					</div>
					<p class="menu-note">El tamaño de los espacios vale para la vista que estás mirando.</p>
				{/snippet}
			</Pop>
		{/if}

		{#if !isRoot}
			<button
				type="button"
				class="tb"
				aria-label="Duplicar"
				title="Duplicar (Ctrl+D)"
				onclick={() => editor.duplicate()}
			>
				<Icon name="duplicate" />
			</button>
			<button
				type="button"
				class="tb danger"
				aria-label="Borrar"
				title="Borrar (Supr)"
				onclick={() => editor.remove()}
			>
				<Icon name="trash" />
			</button>
		{/if}

		<Pop label="Más opciones" {up} triggerClass="tb">
			{#snippet trigger()}
				<Icon name="more" />
			{/snippet}
			{#snippet children(close: () => void)}
				<div class="menu-list">
					{#if !isRoot}
						<button
							type="button"
							class="menu-item"
							onclick={() => pick(close, () => editor.shift(-1))}
						>
							<Icon name="up" /><span><strong>Subir</strong></span>
						</button>
						<button
							type="button"
							class="menu-item"
							onclick={() => pick(close, () => editor.shift(1))}
						>
							<Icon name="down" /><span><strong>Bajar</strong></span>
						</button>
					{/if}
					<button type="button" class="menu-item" onclick={() => pick(close, onMore)}>
						<Icon name="sliders" />
						<span>
							<strong>Más propiedades</strong><small>Todos los estilos, por pantalla</small>
						</span>
					</button>
					{#if !isRoot}
						<button
							type="button"
							class="menu-item"
							onclick={() => pick(close, () => (editor.selected = parent ?? null))}
						>
							<Icon name="back" /><span><strong>Elegir el contenedor</strong></span>
						</button>
					{/if}
				</div>
			{/snippet}
		</Pop>

		{#if docked}
			<button
				type="button"
				class="tb done"
				aria-label="Listo"
				title="Dejar de editar este bloque"
				onclick={() => (editor.selected = null)}
			>
				<Icon name="close" />
			</button>
		{/if}
	</div>
{/if}

<style>
	.bar {
		display: flex;
		align-items: center;
		gap: 0.1rem;
		padding: 0.25rem;
		border-radius: 14px;
		background: var(--violeta);
		color: #fff;
		box-shadow: 0 14px 34px -14px rgba(64, 28, 150, 0.85);
		white-space: nowrap;
		animation: aparece 140ms var(--curva);
	}

	/* Nada se encoge: si no cabe, la barra se desliza de lado. */
	.bar > :global(*) {
		flex-shrink: 0;
	}

	.bar.docked {
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
		background: rgba(23, 17, 43, 0.94);
		border: 1px solid rgba(157, 107, 255, 0.55);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
	}

	.kind {
		padding: 0 0.45rem 0 0.2rem;
		font-size: 0.72rem;
		font-family: var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.8;
	}

	.bar :global(.tb) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		min-width: 2.3rem;
		min-height: 2.3rem;
		padding: 0.2rem 0.5rem;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font-size: 0.86rem;
	}

	.bar :global(.tb:hover:not(:disabled)),
	.bar :global(.tb[aria-expanded='true']),
	.bar :global(.tb[aria-pressed='true']) {
		background: rgba(255, 255, 255, 0.18);
		color: #fff;
	}

	.docked :global(.tb) {
		min-width: 2.75rem;
		min-height: 2.75rem;
	}

	.bar :global(.strong) {
		font-weight: 600;
	}

	.grip {
		cursor: grab;
		touch-action: none;
	}

	.grip:active {
		cursor: grabbing;
	}

	.stepper {
		display: inline-flex;
		align-items: center;
	}

	.stepper .tb {
		min-width: 1.9rem;
		padding: 0;
		font-size: 1.1rem;
	}

	.value {
		min-width: 2.8rem;
		text-align: center;
		font-family: var(--mono);
		font-size: 0.78rem;
	}

	.dot {
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		border: 2px solid rgba(255, 255, 255, 0.85);
		background-image: linear-gradient(
			45deg,
			transparent 45%,
			rgba(255, 255, 255, 0.6) 46%,
			transparent 54%
		);
	}

	.danger:hover {
		background: rgba(255, 120, 110, 0.3) !important;
	}

	@keyframes aparece {
		from {
			opacity: 0;
			transform: translateY(4px) scale(0.98);
		}
	}

	@media (max-width: 48rem) {
		.bar:not(.docked) .label {
			display: none;
		}
	}
</style>
