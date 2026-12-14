<script lang="ts" module>
	/** Trazos propios, 24×24, línea de 1.7. Sin librerías de iconos. */
	const PATHS = {
		undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
		redo: 'm15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
		desktop: 'M3 5h18v11H3zM8 20h8M12 16v4',
		phone: 'M7 3h10v18H7zM11 18h2',
		tablet: 'M5 3h14v18H5zM11 18h2',
		eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
		download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
		more: 'M5 12h.01M12 12h.01M19 12h.01',
		section: 'M4 5h16v14H4zM4 10h16',
		text: 'M5 6h14M12 6v13M9 19h6',
		heading: 'M6 5v14M18 5v14M6 12h12',
		image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01',
		button: 'M3 8h18v8H3zM8 12h8',
		columns: 'M4 5h7v14H4zM13 5h7v14h-7z',
		plus: 'M12 5v14M5 12h14',
		grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
		duplicate: 'M8 8h11v11H8zM5 16V5h11',
		trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
		close: 'M6 6l12 12M18 6 6 18',
		layers: 'm12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5',
		sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
		bold: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z',
		italic: 'M10 5h8M6 19h8M14 5l-4 14',
		left: 'M4 6h16M4 10h10M4 14h16M4 18h10',
		center: 'M4 6h16M7 10h10M4 14h16M7 18h10',
		right: 'M4 6h16M10 10h10M4 14h16M10 18h10',
		link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
		crop: 'M6 2v14h14M2 6h14v14',
		palette:
			'M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5S13.5 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7h.01M15 7h.01',
		up: 'M12 19V5M6 11l6-6 6 6',
		down: 'M12 5v14M6 13l6 6 6-6',
		share: 'M8 12h.01M16 6h.01M16 18h.01M9 11l6-4M9 13l6 4',
		file: 'M6 3h8l4 4v14H6zM14 3v4h4',
		folder: 'M3 6h6l2 2h10v11H3z',
		save: 'M5 3h11l3 3v15H5zM8 3v6h8M8 21v-7h8v7',
		pencil: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
		type: 'M4 7V5h16v2M9 19h6M12 5v14',
		size: 'M4 18 9 6l5 12M5.5 14h7M16 18l2.5-6 2.5 6M16.7 16h3.6',
		corner: 'M4 20V10a6 6 0 0 1 6-6h10',
		opacity: 'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18',
		spacing: 'M4 4h16M4 20h16M12 8v8M9 11l3-3 3 3M9 13l3 3 3-3',
		align: 'M4 4v16M8 8h12M8 16h8',
		sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
		alt: 'M4 6h16M4 12h10M4 18h7',
		back: 'M15 6l-6 6 6 6',
		code: 'm8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14',
		border: 'M4 4h16v16H4z'
	} as const;

	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.7"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	focusable="false"
>
	<path d={PATHS[name]} />
</svg>

<style>
	svg {
		display: block;
		flex: none;
	}
</style>
