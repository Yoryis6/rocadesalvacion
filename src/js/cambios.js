// Cambios al instante (decisión del usuario, 5/12/2026): cuando el panel guarda, edita, oculta o borra algo,
// avisa por el canal en tiempo real de Supabase y las páginas abiertas del sitio recargan solo esa parte,
// sin que el visitante tenga que recargar la página.
//
// Se usa un aviso «de difusión» (broadcast) y no la escucha directa de la tabla, porque así también llegan
// los cambios que esconden algo (ocultar o borrar), que la seguridad RLS no deja ver al público.
// El aviso solo dice QUÉ tabla cambió (nunca datos): cada página vuelve a pedir lo publicado, con su RLS.
// Gratis en el plan de Supabase. Necesita wss://…supabase.co en la CSP (vercel.json y _headers).
import { supabase } from './supabase.js';

const CANAL = 'cambios-del-sitio';
const EVENTO = 'cambio';
export const TABLAS_PUBLICAS = ['eventos', 'predicas', 'servicios', 'testimonios', 'cumpleanos', 'fotos', 'textos', 'ministerios'];

let canal = null;
const obtenerCanal = () => (canal ??= supabase.channel(CANAL));

// Panel: avisa que una tabla cambió (no hace falta estar suscrito: se envía por HTTPS)
export async function avisarCambio(tabla) {
  if (!supabase || !TABLAS_PUBLICAS.includes(tabla)) return;
  try {
    await obtenerCanal().httpSend(EVENTO, { tabla });
  } catch (error) {
    // Si falla, el sitio igual muestra el cambio al recargar: no se molesta a quien edita
    console.error('No se pudo avisar el cambio al sitio:', error?.message);
  }
}

// Sitio: escucha los avisos. Varios avisos seguidos de la misma tabla se juntan en una sola recarga.
export function escucharCambios(alCambiar) {
  if (!supabase) return;
  const esperas = {};
  obtenerCanal()
    .on('broadcast', { event: EVENTO }, ({ payload }) => {
      const tabla = payload?.tabla;
      if (!TABLAS_PUBLICAS.includes(tabla)) return;
      clearTimeout(esperas[tabla]);
      esperas[tabla] = setTimeout(() => alCambiar(tabla), 400);
    })
    .subscribe();
}
