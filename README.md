# Regla Cero · Motor de animación 2.5D

Motor de escenas ilustradas para videos verticales. Este código usa Three.js para montar personajes dibujados en Canvas, utilería 3D, iluminación y movimientos de cámara sobre una línea de tiempo por fotogramas.

## Probar la escena

Requisitos: Node.js 22.12+ con npm y un navegador compatible con WebGL 2.

```sh
npm install
npm run dev
```

Abre la dirección que indica Vite. Puedes pausar la escena y arrastrar el control de fotogramas para examinar una acción. La demo dura 7,6 segundos a 30 fps. Sus elementos visuales se dibujan con código.

## Adaptar la escena

- `muestra-capsula.mjs` define el reparto, la utilería y la acción en cada fotograma.
- `motor-ilustrado.mjs` configura el escenario, la cámara y la iluminación.
- `cast.js` contiene el elenco, las expresiones y el vestuario.

Ejecuta `npm run build` para compilar la demo web. La producción completa de los Shorts, con voz y montaje final, se realiza en el flujo de trabajo del canal.

Un ejemplo de producción de Regla Cero es [El dragón que detectó un terremoto](https://www.youtube.com/shorts/Vfi15gJlg50).


