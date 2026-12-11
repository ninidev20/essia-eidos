# 01 · Núcleo

**Estado:** hecho en la PR de la v0 · `packages/eidos-core`

Modelo de documento plano, operaciones puras (`addNode`, `updateProps`, `setStyle`, `removeNode`, `moveNode`), exportación determinista a HTML/CSS y a un solo `index.html`, lectura y validación de `.eidos`. 26 pruebas con `node --test`, incluidas las de seguridad (escapar texto, enlaces `javascript:`, CSS que cierra reglas, tipos raros en archivos ajenos).
