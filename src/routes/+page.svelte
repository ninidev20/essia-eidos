<div>
	<header>header</header>
	<aside id="tools">
		<ul>
			<li>Texto</li>
			<li>Boton</li>
      <li>Imagen</li>
		</ul>
	</aside>
	<main>main</main>
	<aside id="properties">props</aside>
	<footer>Hecho por NiniDev20</footer>
</div>

<style>
	div {
		display: grid;
		grid-template-areas:
			'header header header'
			'tools content properties'
			'footer footer footer';
		grid-template-columns: 120px 1fr 120px;
		grid-template-rows: 60px 1fr 48px;
		height: 100vh;
	}
	header {
		grid-area: header;
	}
	#tools {
		grid-area: tools;
	}
	main {
		grid-area: content;
	}
	#properties {
		grid-area: properties;
	}
	footer {
		grid-area: footer;
	}
</style>
