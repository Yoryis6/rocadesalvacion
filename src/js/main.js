// Punto de entrada: fuentes, estilos y comportamiento común a todas las páginas.
import '@fontsource-variable/sora';
import '@fontsource-variable/inter';
import '@fontsource/playfair-display/500-italic.css';

import '../css/variables.css';
import '../css/base.css';
import '../css/componentes.css';
import '../css/secciones.css';

import { iniciarMenu } from './menu.js';
import { iniciarDesplazamiento } from './desplazamiento.js';
import { iniciarContador } from './contador.js';
import { cargarContenido } from './datos.js';
import { iniciarFormularios } from './formularios.js';
import { iniciarCarruseles } from './carrusel.js';
import { iniciarAjusteSecciones } from './ajuste-secciones.js';

document.documentElement.classList.add('js');

iniciarMenu();
iniciarContador();
iniciarFormularios();
iniciarCarruseles();

// Primero se carga el contenido dinámico y después se preparan las animaciones,
// así las tarjetas nuevas también aparecen con efecto.
cargarContenido().finally(() => {
  const lenis = iniciarDesplazamiento();
  iniciarAjusteSecciones(lenis);
});

const anio = document.querySelector('[data-anio]');
if (anio) anio.textContent = String(new Date().getFullYear());
