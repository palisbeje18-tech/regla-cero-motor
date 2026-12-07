import * as THREE from 'three';
import { crearMuestraCapsula, cuadrosCapsula, fpsCapsula } from './muestra-capsula.mjs';

const canvas = document.querySelector('canvas');
const control = document.querySelector('input');
const boton = document.querySelector('button');
const estado = document.querySelector('#estado');

try {
  const escena = crearMuestraCapsula(THREE, canvas, null);
  let reproduciendo = true;
  let fotograma = 0;
  let origen = performance.now();

  control.max = cuadrosCapsula - 1;
  control.disabled = boton.disabled = false;
  estado.textContent = '';

  function mostrar(cuadro) {
    fotograma = cuadro;
    control.value = cuadro;
    escena.render(cuadro);
  }

  function actualizar(ahora) {
    if (reproduciendo) {
      const cuadro = Math.floor((ahora - origen) * fpsCapsula / 1000) % cuadrosCapsula;
      if (cuadro !== fotograma) mostrar(cuadro);
    }
    requestAnimationFrame(actualizar);
  }

  boton.addEventListener('click', () => {
    reproduciendo = !reproduciendo;
    origen = performance.now() - fotograma * 1000 / fpsCapsula;
    boton.textContent = reproduciendo ? 'Pausar' : 'Reproducir';
  });

  control.addEventListener('input', () => {
    reproduciendo = false;
    boton.textContent = 'Reproducir';
    mostrar(Number(control.value));
  });

  mostrar(0);
  requestAnimationFrame(actualizar);
} catch (error) {
  estado.textContent = 'La escena no pudo iniciarse. Comprueba que tu navegador admite WebGL 2.';
  console.error(error);
}

