<script lang="ts">
	import type { CollabSession } from '#lib/collab/session.svelte.ts';

	let { collab }: { collab: CollabSession } = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let busy = $state(false);
	let copied = $state(false);
	let problem = $state<string | null>(null);

	export function open() {
		problem = null;
		copied = false;
		dialog?.showModal();
	}

	async function start() {
		busy = true;
		problem = null;
		try {
			await collab.share();
		} catch (error) {
			problem = error instanceof Error ? error.message : String(error);
		} finally {
			busy = false;
		}
	}

	async function copy() {
		if (!collab.link) return;
		try {
			await navigator.clipboard.writeText(collab.link);
			copied = true;
		} catch {
			problem = 'No pude copiar. Selecciona el link y cópialo a mano.';
		}
	}

	function stop() {
		collab.leave();
		dialog?.close();
	}

	const peopleText = $derived(
		collab.peers === 0
			? 'Nadie más conectado todavía.'
			: collab.peers === 1
				? '1 persona más conectada.'
				: `${collab.peers} personas más conectadas.`
	);

	const networkText = $derived(
		{
			off: 'Por ahora solo se conectan pestañas de este mismo navegador: falta el servidor que presenta a computadoras distintas.',
			connecting: 'Buscando a las demás personas…',
			on: 'Listo para conectar con otras computadoras.',
			error: 'No pude llegar al servidor que presenta a las computadoras. Sigo intentando.'
		}[collab.signaling]
	);
</script>

<dialog bind:this={dialog} aria-labelledby="share-title">
	<form method="dialog" class="close">
		<button aria-label="Cerrar">✕</button>
	</form>
	<h2 id="share-title">Editar con otras personas</h2>

	{#if !collab.active}
		<p>
			Crea un link y compártelo. Quien lo abra edita esta misma página contigo, sin crear cuenta.
			Los cambios viajan directo entre navegadores y no se guardan en ningún servidor.
		</p>
		<button type="button" class="primary" disabled={busy} onclick={start}>
			{busy ? 'Creando…' : 'Crear link para compartir'}
		</button>
	{:else}
		<label class="link">
			<span>Link de la sala</span>
			<input readonly value={collab.link ?? ''} onfocus={(e) => e.currentTarget.select()} />
		</label>
		<div class="row">
			<button type="button" class="primary" onclick={copy}>
				{copied ? 'Copiado' : 'Copiar link'}
			</button>
			<button type="button" onclick={stop}>Dejar de compartir</button>
		</div>
		<p class="status" role="status" aria-live="polite">{peopleText} {networkText}</p>
		<p class="hint">
			Cualquiera con este link puede ver y cambiar el proyecto. Cada quien puede usar Guardar para
			llevarse su copia.
		</p>
	{/if}

	{#if problem}
		<p class="problem" role="alert">{problem}</p>
	{/if}
</dialog>

<style>
	dialog {
		width: min(32rem, calc(100vw - 2rem));
		padding: 1.25rem 1.4rem 1.4rem;
		border: 1px solid var(--borde);
		border-radius: 0.9rem;
		background: var(--panel);
		color: var(--texto);
	}

	dialog::backdrop {
		background: rgb(5 2 15 / 0.6);
	}

	h2 {
		margin: 0 2rem 0.75rem 0;
		font-size: 1.15rem;
	}

	p {
		line-height: 1.5;
	}

	.close {
		position: absolute;
		top: 0.6rem;
		right: 0.6rem;
	}

	.close button {
		min-width: 2.75rem;
		min-height: 2.75rem;
	}

	.link {
		display: grid;
		gap: 0.3rem;
		margin-bottom: 0.75rem;
	}

	.link span {
		font-size: 0.85rem;
		color: var(--texto-suave);
	}

	.link input {
		width: 100%;
		font-family: ui-monospace, monospace;
		font-size: 0.85rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.status {
		margin-top: 1rem;
	}

	.hint {
		font-size: 0.85rem;
		color: var(--texto-suave);
	}

	.problem {
		color: var(--error);
	}

	.primary {
		background: var(--oro);
		color: var(--fondo);
		border-color: var(--oro);
		font-weight: 600;
	}
</style>
