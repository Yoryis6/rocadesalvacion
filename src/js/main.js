// Punto de entrada: fuentes, estilos y comportamiento común a todas las páginas.
import '@fontsource-variable/sora';
import '@fontsource-variable/inter';
import '../css/fuente-versiculos.css'; // Playfair Display cursiva sin mover la página al cargar

import '../css/variables.css';
import '../css/base.css';
import '../css/componentes.css';
import '../css/secciones.css';

import { iniciarMenu } from './menu.js';
import { iniciarDesplazamiento } from './desplazamiento.js';
import { iniciarContador } from './contador.js';
import { cargarContenido, recargar } from './datos.js';
import { iniciarFormularios } from './formularios.js';
import { iniciarCarruseles } from './carrusel.js';
import { iniciarCirculos } from './circulo.js';
import { iniciarAjusteSecciones, medirCabecera } from './ajuste-secciones.js';
import { cargarTextos } from './textos.js';
import { escucharCambios } from './cambios.js';
import { iniciarGaleria } from './galeria.js';
import { iniciarTestimonios } from './testimonios.js';
import { iniciarCalendario, actualizarCalendario } from './calendario.js';
import { prepararPaginaMinisterio, actualizarPaginaMinisterio } from './ministerio.js';

document.documentElement.classList.add('js');

iniciarMenu();
iniciarContador();
iniciarFormularios();
// Lo que se cambia en el panel aparece al instante en las páginas abiertas, sin recargar
escucharCambios((tabla) => (tabla === 'textos' ? cargarTextos() : recargar(tabla).then(() => { actualizarCalendario(tabla); actualizarPaginaMinisterio(tabla); })));
iniciarGaleria();
iniciarTestimonios();
iniciarCarruseles();
iniciarCirculos();
medirCabecera();
iniciarCalendario();
prepararPaginaMinisterio();
actualizarPaginaMinisterio();

// Primero se carga el contenido dinámico (listas y textos del panel) y después se preparan
// las animaciones, así las tarjetas nuevas y el título de la portada salen con su texto final.
Promise.allSettled([cargarContenido(), cargarTextos()]).finally(() => {
  const lenis = iniciarDesplazamiento();
  iniciarAjusteSecciones(lenis);
});

const anio = document.querySelector('[data-anio]');
if (anio) anio.textContent = String(new Date().getFullYear());
