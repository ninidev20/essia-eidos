# 08 · Arrastrar y soltar en capas

**Estado:** hecho (PR de arrastrar y soltar)

Reordenar y mover bloques arrastrando en el árbol de capas, con alternativa por teclado.

## Cómo quedó

- Cada capa (menos la página) se puede arrastrar. Según la altura donde se suelta: arriba = antes, abajo = después, en medio de un contenedor = dentro, al final. Una línea o un borde punteado muestra dónde va a caer.
- Lo que no se puede (meter un bloque dentro de sí mismo, dentro de un texto o junto a la página) ni siquiera se marca como destino.
- Teclado, sobre la capa con foco: Alt + flecha arriba o abajo reordena, Alt + flecha derecha la mete en el contenedor de arriba y Alt + flecha izquierda la saca. El foco sigue en la capa movida.
- La lógica vive en `src/lib/editor/drop.ts` con pruebas; usa `moveNode` del núcleo, así que funciona igual al colaborar.
