<script lang="ts" module>
	/** Lleva el menú al final del body para que nada lo recorte. */
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { menus } from './menus.svelte.ts';

	let {
		label,
		trigger,
		children,
		up = false,
		pressed = false,
		accent = false,
		title = label,
		triggerClass = ''
	}: {
		label: string;
		trigger: Snippet;
		children: Snippet<[() => void]>;
		/** Abre hacia arriba (barras de abajo). */
		up?: boolean;
		pressed?: boolean;
		accent?: boolean;
		title?: string;
		triggerClass?: string;
	} = $props();

	const me = Symbol('menu');
	const open = $derived(menus.current === me);
	let button: HTMLButtonElement | undefined = $state();
	let panel: HTMLDivElement | undefined = $state();
	let pos = $state({ left: 0, top: 0 });

	const close = () => {
		if (menus.current === me) menus.current = null;
	};

	function toggle() {
		menus.current = open ? null : me;
	}

	function place() {
		if (!button || !panel) return;
		const r = button.getBoundingClientRect();
		const w = panel.offsetWidth;
		const h = panel.offsetHeight;
		const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
		let top = up ? r.top - h - 10 : r.bottom + 10;
		if (top + h > innerHeight - 8) top = r.top - h - 10;
		if (top < 8) top = Math.min(r.bottom + 10, innerHeight - h - 8);
		pos = { left, top: Math.max(8, top) };
	}

	$effect(() => {
		if (!open || !panel) return;
		place();
		const observer = new ResizeObserver(place);
		observer.observe(panel);
		const outside = (event: PointerEvent) => {
			const target = event.target as Node;
			if (panel?.contains(target) || button?.contains(target)) return;
			close();
		};
		const key = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				close();
				button?.focus();
			}
		};
		addEventListener('pointerdown', outside, true);
		addEventListener('keydown', key);
		addEventListener('resize', place);
		addEventListener('scroll', place, true);
		return () => {
			observer.disconnect();
			removeEventListener('pointerdown', outside, true);
			removeEventListener('keydown', key);
			removeEventListener('resize', place);
			removeEventListener('scroll', place, true);
		};
	});
</script>

<button
	bind:this={button}
	type="button"
	class="trigger {triggerClass}"
	class:accent
	aria-haspopup="true"
	aria-expanded={open}
	aria-pressed={pressed || undefined}
	aria-label={label}
	{title}
	onclick={toggle}
>
	{@render trigger()}
</button>

{#if open}
	<div
		bind:this={panel}
		use:portal
		class="pop-panel"
		role="dialog"
		aria-label={label}
		style:left="{pos.left}px"
		style:top="{pos.top}px"
	>
		{@render children(close)}
	</div>
{/if}

<style>
	.pop-panel {
		position: fixed;
		z-index: 80;
		min-width: 11rem;
		max-width: min(22rem, calc(100vw - 16px));
		max-height: min(70vh, 30rem);
		overflow: auto;
		padding: 0.45rem;
		border: 1px solid var(--borde);
		border-radius: 14px;
		background: rgba(23, 17, 43, 0.96);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
		box-shadow: 0 24px 60px -20px rgba(4, 2, 10, 0.9);
		color: var(--texto);
		animation: aparece 160ms var(--curva);
	}

	@media (max-width: 640px) {
		/* En el celular, los menús son hojas que suben desde abajo. */
		.pop-panel {
			left: 8px !important;
			right: 8px;
			top: auto !important;
			bottom: calc(8px + env(safe-area-inset-bottom));
			max-width: none;
			max-height: 62vh;
			padding: 0.6rem;
			border-radius: 20px;
			animation-name: sube;
		}
	}

	@keyframes aparece {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}

	@keyframes sube {
		from {
			transform: translateY(24px);
			opacity: 0;
		}
	}
</style>
