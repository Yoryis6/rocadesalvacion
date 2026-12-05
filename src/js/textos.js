// Textos, enlaces e imágenes fijas del sitio, editables desde el panel (tabla «textos» de Supabase).
//
// En el HTML cada pieza editable lleva una clave:
//   data-texto="inicio.portada.titulo"     → cambia el texto (siempre con textContent)
//   data-enlace="general.facebook"         → cambia la dirección del enlace (href)
//   data-imagen="ministerios.jovenes.foto" → pone una foto en lugar del recuadro provisional
// Si la clave no está guardada en el panel, se queda el texto original del HTML.
// Lo último que se cargó se guarda en la sesión del navegador para que, al pasar de una página
// a otra, el texto nuevo aparezca de una vez y no se vea primero el original.
import { supabase } from './supabase.js';

const MEMORIA = 'roca-textos';
const direccionSegura = (valor) => /^(https:\/\/|\/[^/])/.test(valor);

function leerMemoria() {
  try { return JSON.parse(sessionStorage.getItem(MEMORIA) ?? 'null'); } catch { return null; }
}
function guardarMemoria(mapa) {
  try { sessionStorage.setItem(MEMORIA, JSON.stringify(mapa)); } catch { /* navegación privada: no pasa nada */ }
}

// Texto y enlace originales del HTML, para devolverlos si en el panel se toca «Restaurar original»
const originales = new WeakMap();

function aplicar(mapa) {
  if (!mapa) return;
  document.querySelectorAll('[data-texto]').forEach((nodo) => {
    if (!originales.has(nodo)) originales.set(nodo, nodo.textContent);
    const dato = mapa[nodo.dataset.texto];
    if (dato?.tipo === 'texto') {
      nodo.textContent = dato.valor;
      nodo.dataset.textoCambiado = '';
    } else if ('textoCambiado' in nodo.dataset) {
      nodo.textContent = originales.get(nodo);
      delete nodo.dataset.textoCambiado;
    }
  });
  document.querySelectorAll('[data-enlace]').forEach((nodo) => {
    if (!originales.has(nodo)) originales.set(nodo, nodo.getAttribute('href'));
    const dato = mapa[nodo.dataset.enlace];
    nodo.href = dato?.tipo === 'enlace' && direccionSegura(dato.valor) ? dato.valor : originales.get(nodo);
  });
  document.querySelectorAll('[data-imagen]').forEach((nodo) => {
    const dato = mapa[nodo.dataset.imagen];
    if (dato?.tipo !== 'imagen' || !direccionSegura(dato.valor)) return;
    if (nodo.tagName === 'IMG') { nodo.src = dato.valor; return; }
    // Recuadro provisional → foto real (el texto del recuadro sirve de descripción)
    const foto = document.createElement('img');
    foto.src = dato.valor;
    foto.alt = nodo.textContent.replace(/^Foto (del |de la |de )?/i, '').trim();
    foto.loading = 'lazy';
    foto.decoding = 'async';
    foto.dataset.imagen = nodo.dataset.imagen;
    nodo.replaceWith(foto);
  });
}

// Se aplica de inmediato lo guardado en la sesión (si hay)
aplicar(leerMemoria());

export async function cargarTextos() {
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from('textos').select('clave, tipo, valor')
      .abortSignal(AbortSignal.timeout(4000));
    if (error) throw error;
    const mapa = Object.fromEntries(data.map(({ clave, tipo, valor }) => [clave, { tipo, valor }]));
    guardarMemoria(mapa);
    aplicar(mapa);
  } catch (error) {
    console.error('No se pudieron cargar los textos del panel; se muestran los originales.', error?.message);
  }
}
