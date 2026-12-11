<script lang="ts">
	// Emblema compacto de ESSIA (el mismo trazo del sitio) con el nombre de la herramienta.
	const uid = $props.id();
</script>

<span class="mark">
	<svg viewBox="0 0 172 44" role="img" aria-label="ESSIA" xmlns="http://www.w3.org/2000/svg">
		<defs>
			<linearGradient id={`eidos-ribbon-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stop-color="#f9d58b" />
				<stop offset="52%" stop-color="#c39eff" />
				<stop offset="100%" stop-color="#8758f5" />
			</linearGradient>
		</defs>
		<g transform="translate(2, 3)">
			<path
				d="M22 6 C17 13, 14 18, 22 25 C30 18, 27 13, 22 6 Z"
				fill="none"
				stroke={`url(#eidos-ribbon-${uid})`}
				stroke-width="2"
			/>
			<path
				d="M22 23 C14 15, 4 15, 4 23 C4 31, 14 31, 22 23 C30 15, 40 15, 40 23 C40 31, 30 31, 22 23 Z"
				fill="none"
				stroke={`url(#eidos-ribbon-${uid})`}
				stroke-width="2.3"
				stroke-linecap="round"
			/>
			<circle cx="22" cy="23" r="2.6" fill="#fff4da" />
		</g>
		<g
			fill="none"
			stroke="#faf5ec"
			stroke-width="2.7"
			stroke-linecap="round"
			stroke-linejoin="round"
			transform="translate(54, 10)"
		>
			<path d="M18 3 H9 C4 3, 2 7, 2 12 C2 17, 4 21, 9 21 H18 M3 12 H15" />
			<path
				d="M44 5 H33 C29 5, 27 7, 27 9.5 C27 12, 29 12.5, 36 12.5 C43 12.5, 45 14, 45 17 C45 20, 42 21, 37 21 H27"
			/>
			<path
				d="M71 5 H60 C56 5, 54 7, 54 9.5 C54 12, 56 12.5, 63 12.5 C70 12.5, 72 14, 72 17 C72 20, 69 21, 64 21 H54"
			/>
			<path d="M84 3 V21" />
			<path d="M95 21 L106 3 L117 21" />
		</g>
	</svg>
	<span class="tool">Eidos</span>
</span>

<style>
	.mark {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		white-space: nowrap;
	}

	svg {
		display: block;
		height: 1.75rem;
		width: auto;
	}

	.tool {
		font-family: var(--serif);
		font-size: 1.45rem;
		font-style: italic;
		font-weight: 600;
		line-height: 1;
		color: var(--oro);
	}
</style>
