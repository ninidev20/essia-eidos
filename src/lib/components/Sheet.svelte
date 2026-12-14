<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { title, onClose, children }: { title: string; onClose: () => void; children: Snippet } =
		$props();
</script>

<aside class="sheet-panel" aria-label={title}>
	<header>
		<h2>{title}</h2>
		<button type="button" class="close" aria-label="Cerrar" onclick={onClose}>
			<Icon name="close" />
		</button>
	</header>
	<div class="body">
		{@render children()}
	</div>
</aside>

<style>
	.sheet-panel {
		position: fixed;
		z-index: 45;
		top: calc(78px + env(safe-area-inset-top));
		right: 12px;
		bottom: 104px;
		width: min(21rem, calc(100% - 24px));
		display: flex;
		flex-direction: column;
		border: 1px solid var(--borde);
		border-radius: 18px;
		background: rgba(23, 17, 43, 0.94);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
		box-shadow: 0 24px 60px -24px rgba(4, 2, 10, 0.95);
		animation: entra 180ms var(--curva);
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.5rem 0.5rem 0.3rem 1rem;
	}

	h2 {
		margin: 0;
		font-size: 0.78rem;
		font-family: var(--mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--lavanda);
	}

	.close {
		width: 2.5rem;
		padding: 0;
		display: grid;
		place-items: center;
		border-color: transparent;
		background: transparent;
	}

	.body {
		flex: 1;
		overflow: auto;
		padding: 0.2rem 1rem 1rem;
	}

	/* Ocultan su propio título: la hoja ya lo muestra. */
	.body :global(.panel-title:first-child) {
		display: none;
	}

	@media (max-width: 640px) {
		.sheet-panel {
			top: auto;
			left: 0;
			right: 0;
			bottom: 0;
			width: auto;
			max-height: 72vh;
			border-radius: 20px 20px 0 0;
			padding-bottom: env(safe-area-inset-bottom);
			animation-name: sube;
		}
	}

	@keyframes entra {
		from {
			opacity: 0;
			transform: translateX(12px);
		}
	}

	@keyframes sube {
		from {
			transform: translateY(30px);
			opacity: 0;
		}
	}
</style>
