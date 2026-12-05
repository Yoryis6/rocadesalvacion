// Panel · avisos de lo que está pendiente (decisión del usuario, 5/12/2026).
// Muestra arriba cuántos testimonios hay por aprobar, peticiones de oración sin atender y mensajes sin leer,
// pone el número junto a cada opción de «¿Qué deseas actualizar?» y en la pestaña del navegador.
// Cada persona solo ve los avisos de lo que su rol puede abrir (la base de datos lo hace cumplir).
// Se actualiza al entrar, después de cada cambio y cada minuto. Sin costo: solo cuenta filas.
import { supabase } from '../supabase.js';

const PENDIENTES = {
  testimonios: { filtrar: (c) => c.eq('aprobado', false), uno: 'testimonio por aprobar', varios: 'testimonios por aprobar' },
  peticiones_oracion: { filtrar: (c) => c.eq('atendida', false), uno: 'petición de oración sin atender', varios: 'peticiones de oración sin atender' },
  mensajes_contacto: { filtrar: (c) => c.eq('leido', false), uno: 'mensaje sin leer', varios: 'mensajes sin leer' },
};
const TITULO = document.title;
const CADA_MINUTO = 60 * 1000;

let reloj = null;
let opciones = null; // { claves, nombres, alElegir }

async function contar(clave) {
  const consulta = supabase.from(clave).select('id', { count: 'exact', head: true });
  const { count, error } = await PENDIENTES[clave].filtrar(consulta);
  if (error) { console.error('No se pudo contar lo pendiente:', clave, error.message); return 0; }
  return count ?? 0;
}

function el(etiqueta, clase, texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}

export async function actualizarAvisos() {
  if (!opciones) return;
  const claves = opciones.claves.filter((c) => PENDIENTES[c]);
  const numeros = Object.fromEntries(await Promise.all(claves.map(async (c) => [c, await contar(c)])));
  const total = Object.values(numeros).reduce((a, b) => a + b, 0);

  // Aviso de arriba
  const zona = document.querySelector('[data-avisos]');
  if (zona) {
    zona.hidden = claves.length === 0;
    zona.classList.toggle('panel-avisos--al-dia', total === 0);
    if (total === 0) {
      zona.replaceChildren(el('span', 'panel-avisos__titulo', '✓ Todo al día: no hay nada pendiente.'));
    } else {
      const botones = claves.filter((c) => numeros[c] > 0).map((c) => {
        const b = el('button', 'panel-aviso', `${numeros[c]} ${numeros[c] === 1 ? PENDIENTES[c].uno : PENDIENTES[c].varios}`);
        b.type = 'button';
        b.addEventListener('click', () => opciones.alElegir(c));
        return b;
      });
      zona.replaceChildren(el('span', 'panel-avisos__titulo', '🔔 Pendiente:'), ...botones);
    }
  }

  // Número junto a cada opción del selector
  document.querySelectorAll('[data-selector-tipo] option').forEach((opcion) => {
    const nombre = opciones.nombres[opcion.value];
    const n = numeros[opcion.value] ?? 0;
    opcion.textContent = n > 0 ? `${nombre} (${n} pendiente${n === 1 ? '' : 's'})` : nombre;
  });

  // Número en la pestaña del navegador
  document.title = total > 0 ? `(${total}) ${TITULO}` : TITULO;
}

export function iniciarAvisos(claves, nombres, alElegir) {
  opciones = { claves, nombres, alElegir };
  clearInterval(reloj);
  reloj = setInterval(() => { if (!document.hidden) actualizarAvisos(); }, CADA_MINUTO);
  actualizarAvisos();
}

export function detenerAvisos() {
  clearInterval(reloj);
  reloj = null;
  opciones = null;
  document.title = TITULO;
}
