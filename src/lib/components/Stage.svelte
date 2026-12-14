<script lang="ts">
	import { canvasDrop, type Box, type CanvasDrop, type Layout } from '#lib/editor/canvas-drop.ts';
	import type { TemplateKind } from '#lib/editor/compositions.ts';
	import { loadBruma } from '#lib/editor/demo.ts';
	import type { DragController, DragItem } from '#lib/editor/drag.svelte.ts';
	import type { Editor } from '#lib/editor/editor.svelte.ts';
	import { addImage, placeImage, replaceImage } from '#lib/editor/images.ts';
	import type { Spot } from '#lib/editor/placement.ts';
	import { spotAfter } from '#lib/editor/presets.ts';
	import { PREVIEW_SHELL, previewUpdate } from '#lib/editor/preview.ts';
	import ContextBar from './ContextBar.svelte';
	import Icon from './Icon.svelte';
	import Pop from './Pop.svelte';

	let {
		editor,
		drag,
		preview = false,
		onKey,
		onMore
	}: {
		editor: Editor;
		drag: DragController;
		preview?: boolean;
		onKey: (key: { key: string; ctrl: boolean; shift: boolean }) => void;
		onMore: () => void;
	} = $props();

	const PAD_TOP = 78;

	let stage: HTMLDivElement | undefined = $state();
	let frame: HTMLIFrameElement | undefined = $state();
	let stageW = $state(1024);
	let stageH = $state(768);
	let scrollTop = $state(0);
	let ready = $state(false);
	let boxes = $state.raw<Layout>({});
	let contentH = $state(0);
	let hover = $state<string | null>(null);
	let editing = $state<string | null>(null);
	let drop = $state.raw<CanvasDrop | null>(null);
	let resize = $state<{ pct: number; w: number } | null>(null);
	let barW = $state(0);
	let barH = $state(0);

	/** En pantallas angostas la barra contextual va abajo, al alcance del pulgar. */
	const docked = $derived(stageW < 640);
	const padBottom = $derived(preview ? 24 : docked ? 200 : 120);
	const margin = $derived(stageW < 600 ? 0 : 40);
	const logicalW = $derived(
		editor.breakpoint === 'desktop'
			? 1280
			: editor.breakpoint === 'tablet'
				? 768
				: stageW < 600
					? Math.max(320, stageW)
					: 390
	);
	const scale = $derived(Math.min(1, (stageW - margin * 2) / logicalW));
	const frameH = $derived(
		Math.max(contentH, Math.ceil((stageH - PAD_TOP - padBottom) / scale), 200)
	);
	const sheetW = $derived(logicalW * scale);
	const sheetLeft = $derived(Math.max(0, (stageW - sheetW) / 2));
	const empty = $derived(editor.doc.nodes[editor.doc.root].children.length === 0);
	const dragging = $derived(drag.item !== null);

	const update = $derived(previewUpdate(editor.doc, preview ? null : editor.selected, preview));

	$effect(() => {
		if (ready) frame?.contentWindow?.postMessage(update, '*');
	});

	$effect(() => {
		frame?.contentWindow?.postMessage({ type: 'eidos-ping' }, '*');
	});

	const scaled = (b: Box | undefined) =>
		b && { x: b.x * scale, y: b.y * scale, w: b.w * scale, h: b.h * scale };
	const rect = (b: Box) =>
		`left:${b.x}px;top:${b.y}px;width:${Math.max(b.w, 0)}px;height:${Math.max(b.h, 0)}px`;

	const selected = $derived(editor.selected && !preview ? editor.selected : null);
	const selBox = $derived(selected ? scaled(boxes[selected]) : undefined);
	const hoverBox = $derived(
		hover && hover !== selected && !dragging ? scaled(boxes[hover]) : undefined
	);
	const isImage = $derived(selected ? editor.doc.nodes[selected]?.type === 'image' : false);
	const isRoot = $derived(selected === editor.doc.root);

	/** Barra contextual encima del bloque, siempre dentro de lo visible. */
	const barPos = $derived.by(() => {
		if (!selBox) return null;
		const visTop = scrollTop - PAD_TOP + 70;
		const visBottom = scrollTop - PAD_TOP + stageH - 110;
		let top = selBox.y - barH - 12;
		if (top < visTop) top = Math.min(Math.max(visTop, selBox.y + 8), selBox.y + selBox.h + 12);
		top = Math.min(top, visBottom - barH);
		const minLeft = -sheetLeft + 8;
		const maxLeft = stageW - sheetLeft - barW - 8;
		const left = Math.min(Math.max(selBox.x, minLeft), Math.max(minLeft, maxLeft));
		return { left, top };
	});

	// Si lo elegido queda fuera de la vista (por ejemplo, un bloque recién
	// añadido), el lienzo se mueve hasta él.
	let revealed: string | null = null;
	$effect(() => {
		const id = selected;
		const box = id ? boxes[id] : undefined;
		if (!id || !box || !stage || revealed === id) {
			if (!id) revealed = null;
			return;
		}
		revealed = id;
		const top = box.y * scale + PAD_TOP;
		const bottom = top + Math.min(box.h * scale, stageH / 2);
		if (top < stage.scrollTop + PAD_TOP || bottom > stage.scrollTop + stageH - padBottom) {
			stage.scrollTo({ top: Math.max(0, top - PAD_TOP - 60), behavior: 'smooth' });
		}
	});

	function post(message: unknown) {
		frame?.contentWindow?.postMessage(message, '*');
	}

	function startEdit() {
		if (selected) post({ type: 'eidos-edit', id: selected });
	}

	function onMessage(event: MessageEvent) {
		if (!frame || event.source !== frame.contentWindow) return;
		const data = event.data as Record<string, unknown> | null;
		if (!data || typeof data.type !== 'string') return;
		const id = typeof data.id === 'string' && editor.doc.nodes[data.id] ? data.id : null;
		switch (data.type) {
			case 'eidos-ready':
				ready = true;
				post($state.snapshot(update));
				break;
			case 'eidos-layout':
				if (data.boxes && typeof data.boxes === 'object') boxes = data.boxes as Layout;
				if (typeof data.height === 'number') contentH = Math.ceil(data.height);
				break;
			case 'eidos-select':
				// Tocar el fondo de la página es «tocar afuera»: suelta lo elegido.
				editor.selected = id === editor.doc.root ? null : id;
				break;
			case 'eidos-hover':
				hover = id;
				break;
			case 'eidos-edit-start':
				editing = id;
				if (id) editor.selected = id;
				break;
			case 'eidos-edit-end':
				editing = null;
				break;
			case 'eidos-text':
				if (id && typeof data.text === 'string') editor.setText(id, data.text);
				break;
			case 'eidos-key':
				onKey({
					key: typeof data.key === 'string' ? data.key : '',
					ctrl: data.ctrl === true,
					shift: data.shift === true
				});
				break;
			case 'eidos-file-over':
				drop =
					typeof data.x === 'number' && typeof data.y === 'number'
						? canvasDrop(editor.doc, boxes, data.x, data.y, { id: null, type: 'image' })
						: null;
				break;
			case 'eidos-file':
				if (data.file instanceof File && typeof data.x === 'number' && typeof data.y === 'number') {
					const spot = canvasDrop(editor.doc, boxes, data.x, data.y, { id: null, type: 'image' });
					drop = null;
					void placeImage(editor, data.file, spot ?? undefined);
				}
				break;
		}
	}

	/** De coordenadas de la pantalla a las de la página. */
	function toPage(clientX: number, clientY: number) {
		if (!frame) return null;
		const r = frame.getBoundingClientRect();
		return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
	}

	function dropFor(item: DragItem, clientX: number, clientY: number) {
		const s = stage?.getBoundingClientRect();
		if (!s || clientX < s.left || clientX > s.right || clientY < s.top || clientY > s.bottom) {
			return null;
		}
		const p = toPage(clientX, clientY);
		return p ? canvasDrop(editor.doc, boxes, p.x, p.y, { id: item.id, type: item.type }) : null;
	}

	// Arrastrar: el lienzo calcula el destino y lo muestra mientras se mueve.
	let autoScroll = 0;
	$effect(() => {
		drag.zone = {
			over: (x, y) => {
				const item = drag.item;
				drop = item ? dropFor(item, x, y) : null;
			},
			drop: (item) => {
				const target = drop ?? dropFor(item, drag.x, drag.y);
				drop = null;
				if (!target) return;
				const spot: Spot = { parent: target.parent, index: target.index };
				if (item.id) editor.moveTo(item.id, spot);
				else if (item.template) editor.insert(item.template, spot);
				else if (item.type === 'image') void addImage(editor, spot);
				else editor.place(item.type, spot);
			},
			cancel: () => {
				drop = null;
			}
		};
		return () => {
			drag.zone = null;
		};
	});

	$effect(() => {
		if (!dragging || !stage) return;
		const tick = () => {
			const r = stage?.getBoundingClientRect();
			if (r && stage) {
				const edge = drag.y < r.top + 96 ? -14 : drag.y > r.bottom - 150 ? 14 : 0;
				if (edge) {
					stage.scrollBy(0, edge);
					drag.move(drag.x, drag.y);
				}
			}
			autoScroll = requestAnimationFrame(tick);
		};
		autoScroll = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(autoScroll);
	});

	// Archivos soltados en el borde del lienzo (fuera de la página).
	function hasFiles(event: DragEvent) {
		return Array.from(event.dataTransfer?.types ?? []).includes('Files');
	}

	function onFileOver(event: DragEvent) {
		if (!hasFiles(event) || preview) return;
		event.preventDefault();
		drop = dropFor({ id: null, type: 'image', label: '' }, event.clientX, event.clientY);
	}

	function onFileDrop(event: DragEvent) {
		if (!hasFiles(event) || preview) return;
		event.preventDefault();
		const file = event.dataTransfer?.files[0];
		const target = dropFor({ id: null, type: 'image', label: '' }, event.clientX, event.clientY);
		drop = null;
		if (file) void placeImage(editor, file, target ?? undefined);
	}

	// Cambiar el ancho de una foto desde sus esquinas de abajo.
	function startResize(event: PointerEvent, direction: 1 | -1) {
		if (!selected || !selBox) return;
		event.preventDefault();
		event.stopPropagation();
		const handle = event.currentTarget as HTMLElement;
		handle.setPointerCapture(event.pointerId);
		const id = selected;
		const parentId = Object.keys(editor.doc.nodes).find((k) =>
			editor.doc.nodes[k].children.includes(id)
		);
		const parentBox = parentId ? boxes[parentId] : undefined;
		const startX = event.clientX;
		const startW = boxes[id]?.w ?? 0;
		const maxW = parentBox?.w ?? startW;
		const move = (e: PointerEvent) => {
			const w = Math.min(maxW, Math.max(40, startW + ((e.clientX - startX) / scale) * direction));
			resize = { pct: Math.max(10, Math.min(100, Math.round((w / maxW) * 100))), w: w * scale };
		};
		const up = () => {
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', up);
			handle.removeEventListener('pointercancel', up);
			const pct = resize?.pct;
			resize = null;
			if (pct) {
				editor.setLooks(
					[
						['width', `${pct}%`],
						['max-width', '100%']
					],
					false,
					id
				);
			}
		};
		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', up);
		handle.addEventListener('pointercancel', up);
	}

	function insertAfter(close: () => void, type: 'text' | 'heading' | 'button' | 'image') {
		close();
		const spot = spotAfter(editor.doc, selected, type);
		if (type === 'image') void addImage(editor, spot);
		else editor.place(type, spot);
	}

	function insertSection(close: () => void, kind: TemplateKind) {
		close();
		editor.insert(kind, spotAfter(editor.doc, selected, 'section'));
	}

	function onStageClick(event: MouseEvent) {
		if (event.target === stage || (event.target as HTMLElement).classList?.contains('sheet')) {
			editor.selected = null;
		}
	}
</script>

<svelte:window onmessage={onMessage} />

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="stage"
	class:dragging
	class:preview
	bind:this={stage}
	bind:clientWidth={stageW}
	bind:clientHeight={stageH}
	onscroll={() => (scrollTop = stage?.scrollTop ?? 0)}
	onclick={onStageClick}
	ondragover={onFileOver}
	ondrop={onFileDrop}
	ondragleave={(e) => {
		if (e.relatedTarget === null) drop = null;
	}}
	style:--pad-top="{PAD_TOP}px"
	style:--pad-bottom="{padBottom}px"
>
	<div class="sheet" style:width="{sheetW}px" style:height="{frameH * scale}px">
		<div
			class="scaler"
			style:width="{logicalW}px"
			style:height="{frameH}px"
			style:transform="scale({scale})"
		>
			<iframe
				bind:this={frame}
				title="Tu página"
				sandbox="allow-scripts"
				srcdoc={PREVIEW_SHELL}
				onload={() => post({ type: 'eidos-ping' })}
			></iframe>
		</div>

		{#if !preview}
			<div class="overlay" aria-hidden="true">
				{#if hoverBox}
					<div class="hover" style={rect(hoverBox)}></div>
				{/if}
				{#if selBox && !dragging && !isRoot}
					<div
						class="selection"
						class:editing={editing === selected}
						style={rect(resize ? { ...selBox, w: resize.w } : selBox)}
					>
						<span class="corner tl"></span>
						<span class="corner tr"></span>
						{#if !isImage}
							<span class="corner bl"></span>
							<span class="corner br"></span>
						{/if}
						{#if resize}
							<span class="size-pill">{resize.pct} %</span>
						{/if}
					</div>
				{/if}
				{#if drop}
					{@const target = scaled(boxes[drop.target])}
					{#if target && drop.target !== editor.doc.root}
						<div class="target" style={rect(target)}></div>
					{/if}
					{@const line = scaled(drop.line)}
					{#if line}
						<div class="line" class:vertical={line.h > line.w} style={rect(line)}></div>
					{/if}
				{/if}
			</div>

			{#if selBox && isImage && !dragging}
				{@const box = resize ? { ...selBox, w: resize.w } : selBox}
				<button
					type="button"
					class="resize bl"
					aria-label="Cambiar el ancho de la imagen"
					style:left="{box.x}px"
					style:top="{box.y + box.h}px"
					onpointerdown={(e) => startResize(e, -1)}
				></button>
				<button
					type="button"
					class="resize br"
					aria-label="Cambiar el ancho de la imagen"
					style:left="{box.x + box.w}px"
					style:top="{box.y + box.h}px"
					onpointerdown={(e) => startResize(e, 1)}
				></button>
			{/if}

			{#if selBox && !dragging && !editing && !isRoot}
				<div
					class="insert"
					style:left="{selBox.x + selBox.w / 2}px"
					style:top="{selBox.y + selBox.h}px"
				>
					<Pop label="Añadir debajo" triggerClass="plus" title="Añadir debajo de este bloque">
						{#snippet trigger()}
							<Icon name="plus" size={16} />
						{/snippet}
						{#snippet children(close: () => void)}
							<p class="menu-title">Añadir debajo</p>
							<div class="chips">
								<button type="button" onclick={() => insertAfter(close, 'text')}>
									<Icon name="text" /> Texto
								</button>
								<button type="button" onclick={() => insertAfter(close, 'heading')}>
									<Icon name="heading" /> Título
								</button>
								<button type="button" onclick={() => insertAfter(close, 'image')}>
									<Icon name="image" /> Imagen
								</button>
								<button type="button" onclick={() => insertAfter(close, 'button')}>
									<Icon name="button" /> Botón
								</button>
							</div>
							<p class="menu-title">Una sección nueva</p>
							<div class="chips">
								<button type="button" onclick={() => insertSection(close, 'vertical')}>
									En vertical
								</button>
								<button type="button" onclick={() => insertSection(close, 'columns2')}>
									Dos columnas
								</button>
								<button type="button" onclick={() => insertSection(close, 'text-image')}>
									Texto con imagen
								</button>
							</div>
						{/snippet}
					</Pop>
				</div>
			{/if}

			{#if !docked && selBox && barPos && !dragging && !editing && !resize}
				<div
					class="ctx"
					style:left="{barPos.left}px"
					style:top="{barPos.top}px"
					bind:offsetWidth={barW}
					bind:offsetHeight={barH}
				>
					<ContextBar
						{editor}
						{drag}
						onEdit={startEdit}
						onReplaceImage={() => replaceImage(editor)}
						{onMore}
					/>
				</div>
			{/if}

			{#if empty && ready}
				<div class="empty">
					<h1>Empieza tu página</h1>
					<p>Elige cómo quieres la primera sección. Todo se puede cambiar después.</p>
					<div class="starts">
						<button type="button" onclick={() => editor.insert('vertical')}>
							<span class="art vertical" aria-hidden="true"><i></i><i></i><i></i></span>
							En vertical
						</button>
						<button type="button" onclick={() => editor.insert('columns2')}>
							<span class="art two" aria-hidden="true"><i></i><i></i></span>
							Dos columnas
						</button>
						<button type="button" onclick={() => editor.insert('text-image')}>
							<span class="art text-image" aria-hidden="true"><i></i><i></i></span>
							Texto con imagen
						</button>
						<button type="button" onclick={() => editor.insert('cover')}>
							<span class="art cover" aria-hidden="true"><i></i></span>
							Portada
						</button>
					</div>
					<p class="small">
						También puedes soltar una foto aquí, o
						<button type="button" class="link" onclick={() => editor.load(loadBruma())}>
							ver el ejemplo Bruma
						</button>.
					</p>
				</div>
			{/if}
		{/if}
	</div>
</div>

{#if docked && selected && !preview && !dragging && !editing}
	<div class="ctx-docked">
		<ContextBar
			{editor}
			{drag}
			docked
			onEdit={startEdit}
			onReplaceImage={() => replaceImage(editor)}
			{onMore}
		/>
	</div>
{/if}

{#if drag.item}
	<div class="ghost" style:left="{drag.x}px" style:top="{drag.y}px" aria-hidden="true">
		{drag.item.label}
	</div>
{/if}

<style>
	.stage {
		position: fixed;
		inset: 0;
		overflow: auto;
		overscroll-behavior: contain;
		padding: var(--pad-top) 0 var(--pad-bottom);
		background-color: var(--noche);
		background-image: radial-gradient(rgba(196, 185, 220, 0.13) 1px, transparent 1.2px);
		background-size: 22px 22px;
		background-attachment: local;
	}

	.stage.preview {
		padding-top: 72px;
	}

	.sheet {
		position: relative;
		margin: 0 auto;
	}

	.scaler {
		transform-origin: 0 0;
		border-radius: 14px;
		overflow: hidden;
		background: #fff;
		box-shadow:
			0 40px 90px -40px rgba(0, 0, 0, 0.9),
			0 0 0 1px rgba(196, 185, 220, 0.12);
	}

	@media (max-width: 600px) {
		.scaler {
			border-radius: 0;
		}
	}

	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #fff;
	}

	.dragging iframe {
		pointer-events: none;
	}

	.overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.hover,
	.selection,
	.target,
	.line {
		position: absolute;
	}

	.hover {
		outline: 1px dashed rgba(157, 107, 255, 0.7);
		outline-offset: 1px;
		border-radius: 3px;
	}

	.selection {
		outline: 1.5px solid var(--violeta);
		outline-offset: 1px;
		border-radius: 2px;
		transition:
			left 120ms var(--curva),
			top 120ms var(--curva),
			width 120ms var(--curva),
			height 120ms var(--curva);
	}

	.selection.editing {
		outline-width: 2px;
		box-shadow: 0 0 0 4px rgba(157, 107, 255, 0.18);
	}

	.corner {
		position: absolute;
		width: 9px;
		height: 9px;
		border: 1.5px solid var(--violeta);
		border-radius: 2px;
		background: #fff;
	}

	.tl {
		left: -6px;
		top: -6px;
	}

	.tr {
		right: -6px;
		top: -6px;
	}

	.bl {
		left: -6px;
		bottom: -6px;
	}

	.br {
		right: -6px;
		bottom: -6px;
	}

	.size-pill {
		position: absolute;
		right: 8px;
		bottom: 8px;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		background: var(--violeta);
		color: #fff;
		font: 600 0.75rem var(--mono);
	}

	.target {
		outline: 2px dashed var(--violeta);
		outline-offset: -2px;
		background: rgba(157, 107, 255, 0.08);
		border-radius: 6px;
	}

	.line {
		min-height: 3px;
		background: var(--violeta);
		border-radius: 3px;
		box-shadow: 0 0 0 3px rgba(157, 107, 255, 0.25);
	}

	.line.vertical {
		min-width: 3px;
		min-height: 0;
	}

	.resize {
		position: absolute;
		z-index: 2;
		width: 30px;
		height: 30px;
		min-height: 0;
		padding: 0;
		margin: -15px 0 0 -15px;
		border: 0;
		background: transparent;
		touch-action: none;
	}

	.resize::after {
		content: '';
		position: absolute;
		inset: 9px;
		border: 1.5px solid var(--violeta);
		border-radius: 2px;
		background: #fff;
	}

	.resize.bl {
		cursor: nesw-resize;
	}

	.resize.br {
		cursor: nwse-resize;
	}

	.resize:hover {
		background: transparent !important;
	}

	.insert {
		position: absolute;
		z-index: 3;
		translate: -50% -50%;
	}

	.insert::before {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 5.5rem;
		height: 1.5px;
		translate: -50% -50%;
		background: linear-gradient(
			90deg,
			transparent,
			var(--violeta) 30%,
			var(--violeta) 70%,
			transparent
		);
		pointer-events: none;
	}

	.insert :global(.plus) {
		position: relative;
		width: 1.9rem;
		height: 1.9rem;
		min-height: 0;
		padding: 0;
		display: grid;
		place-items: center;
		border: 2px solid #fff;
		border-radius: 50%;
		background: var(--violeta);
		color: #fff;
		box-shadow: 0 6px 16px -6px rgba(64, 28, 150, 0.9);
	}

	.insert :global(.plus:hover:not(:disabled)) {
		background: #8a55ff;
		border-color: #fff;
	}

	.ctx {
		position: absolute;
		z-index: 4;
	}

	.ctx-docked {
		position: fixed;
		z-index: 41;
		left: 8px;
		right: 8px;
		bottom: calc(92px + env(safe-area-inset-bottom));
		display: flex;
		justify-content: center;
	}

	.ghost {
		position: fixed;
		z-index: 90;
		translate: 12px 12px;
		padding: 0.35rem 0.75rem;
		border-radius: 999px;
		background: var(--violeta);
		color: #fff;
		font-size: 0.82rem;
		font-weight: 600;
		pointer-events: none;
		box-shadow: 0 10px 24px -8px rgba(64, 28, 150, 0.9);
	}

	.empty {
		position: absolute;
		left: 50%;
		top: min(14vh, 120px);
		translate: -50% 0;
		width: min(36rem, calc(100% - 32px));
		padding: 1.6rem;
		text-align: center;
		color: #1d162b;
	}

	.empty h1 {
		margin: 0 0 0.3rem;
		font-family: var(--serif);
		font-size: 2.2rem;
		font-style: italic;
		font-weight: 600;
	}

	.empty p {
		margin: 0 auto 1.2rem;
		max-width: 26rem;
		color: #5b5270;
	}

	.starts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
		gap: 0.7rem;
	}

	.starts button {
		display: grid;
		justify-items: center;
		gap: 0.5rem;
		padding: 0.9rem 0.5rem;
		border: 1.5px solid #e4dcf3;
		border-radius: 14px;
		background: #faf7ff;
		color: #1d162b;
		font-weight: 560;
	}

	.starts button:hover:not(:disabled) {
		border-color: var(--violeta);
		background: #f2ebff;
	}

	.art {
		display: grid;
		gap: 4px;
		width: 4.5rem;
		height: 3rem;
	}

	.art i {
		border-radius: 3px;
		background: #d9ccf7;
	}

	.art.two,
	.art.text-image {
		grid-template-columns: 1fr 1fr;
	}

	.art.text-image i:last-child {
		background: #f3c476;
	}

	.art.cover i {
		background: linear-gradient(135deg, #1d162b, #9d6bff);
	}

	.empty .small {
		margin-top: 1.2rem;
		font-size: 0.88rem;
	}

	.link {
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		color: #6b3fe0;
		text-decoration: underline;
		font-weight: 600;
	}

	.link:hover:not(:disabled) {
		background: none;
	}
</style>
