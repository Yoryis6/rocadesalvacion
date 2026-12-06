// Página única de cada ministerio: /ministerio.html?m=clave (pedido del usuario, 6/12/2026).
// Los datos (nombre, lema, reuniones, líder, lugar) salen del panel (tabla «ministerios»);
// la galería muestra las fotos subidas en «Fotos de ministerios» con esa misma clave.
// Si el ministerio no existe o está oculto, se muestra un aviso con el enlace a todos los ministerios.
// Seguridad: todo se escribe con textContent, nunca con innerHTML.
import { obtener } from './fuente-datos.js';

const pagina = document.querySelector('[data-pagina-ministerio]');
const clave = (new URLSearchParams(location.search).get('m') ?? '').trim().toLowerCase();
const PENDIENTE = '[Por confirmar]';

// Va antes de cargar las listas: la galería necesita saber de qué ministerio pedir las fotos
export function prepararPaginaMinisterio() {
  if (!pagina) return;
  const galeria = pagina.querySelector('.galeria[data-lista="fotos"]');
  if (galeria) galeria.dataset.ministerio = clave;
}

// Pinta los datos del ministerio (también cuando el panel avisa que cambiaron los ministerios)
export async function actualizarPaginaMinisterio(tabla) {
  if (!pagina || (tabla && tabla !== 'ministerios')) return;
  let lista = [];
  try {
    lista = await obtener('ministerios');
  } catch (error) {
    console.error('No se pudieron cargar los ministerios:', error);
  }
  const ministerio = lista.find((m) => m.clave === clave);
  const encontrado = Boolean(ministerio);
  pagina.querySelector('[data-ministerio-datos] .rejilla').hidden = !encontrado;
  pagina.querySelector('[data-ministerio-no-encontrado]').hidden = encontrado;
  pagina.querySelector('[data-ministerio-galeria]').hidden = !encontrado;

  const valores = encontrado
    ? {
        nombre: ministerio.nombre,
        'nombre-minuscula': ministerio.nombre.toLowerCase(),
        lema: ministerio.lema,
        reuniones: ministerio.reuniones || PENDIENTE,
        lider: ministerio.lider || PENDIENTE,
        lugar: ministerio.lugar || PENDIENTE,
      }
    : { nombre: 'Ministerio no encontrado', 'nombre-minuscula': '', lema: '', reuniones: '', lider: '', lugar: '' };
  pagina.querySelectorAll('[data-ministerio-campo]').forEach((n) => {
    n.textContent = valores[n.dataset.ministerioCampo] ?? '';
  });
  document.title = `${encontrado ? ministerio.nombre : 'Ministerio no encontrado'} · Iglesia Roca de Salvación`;
}
