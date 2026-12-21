// Testimonios: carrusel que rota solo y reacciones («Gloria a Dios», «Aleluya», «Cristo Vive»).
//
// Carrusel (decisión del usuario, 5/12/2026, referencia casaroca.org): se ve una tarjeta a la vez,
// cambia sola cada ROTACION (rotacion.js, 5 s desde el 9/12/2026) girando en 3D hacia la izquierda, con puntos y flechas abajo,
// y se puede deslizar en el celular. Se detiene mientras el cursor o el teclado están sobre él,
// y no rota solo con «reducir movimiento».
// Al tocar una tarjeta se abre en grande para leerla completa; al tocarla otra vez vuelve y sigue rotando.
//
// Reacciones: sin cuenta. Cada navegador recuerda sus reacciones (localStorage) para poder quitarlas.
// La base de datos solo cuenta reacciones de testimonios aprobados (función reaccionar_testimonio).
import { supabase } from './supabase.js';
import { ROTACION } from './rotacion.js';

const GIRO = 700; // lo que dura el giro de una tarjeta (igual que en secciones.css)
const MEMORIA = 'roca-reacciones';
const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

// ======================= CARRUSEL =======================
function prepararCarrusel(marco) {
  const pista = marco.querySelector('.testimonios-carrusel__pista');
  const controles = marco.querySelector('[data-testimonios-controles]');
  const puntos = marco.querySelector('[data-testimonios-puntos]');
  let tarjetas = [];
  let actual = 0;
  let reloj = null;
  let pausado = false;

  function mostrar(indice, direccion = 'adelante') {
    if (!tarjetas.length) return;
    const anterior = actual;
    actual = (indice + tarjetas.length) % tarjetas.length;
    pista.dataset.direccion = direccion;
    tarjetas.forEach((t, i) => {
      const activa = i === actual;
      const sale = i === anterior && anterior !== actual;
      t.classList.toggle('testimonio--activo', activa);
      t.classList.toggle('testimonio--sale', sale);
      if (sale) setTimeout(() => t.classList.remove('testimonio--sale'), GIRO);
      t.inert = !activa; // las tarjetas ocultas no reciben el foco del teclado
      t.setAttribute('aria-hidden', String(!activa));
    });
    puntos.querySelectorAll('button').forEach((p, i) => {
      if (i === actual) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
    });
  }
  const siguiente = () => mostrar(actual + 1, 'adelante');
  const previa = () => mostrar(actual - 1, 'atras');

  function arrancar() {
    clearInterval(reloj);
    if (tarjetas.length < 2 || sinMovimiento.matches) return;
    reloj = setInterval(() => { if (!pausado && !document.hidden && !marco.dataset.ampliado) siguiente(); }, ROTACION);
  }

  // Marca las tarjetas cuyo texto no cabe completo (muestran «Toca para leer completo»)
  function revisarRecortes() {
    tarjetas.forEach((t) => {
      const cita = t.querySelector('blockquote');
      let aviso = t.querySelector('.testimonio__leer');
      if (!aviso) {
        aviso = document.createElement('p');
        aviso.className = 'testimonio__leer';
        aviso.textContent = 'Toca para leer completo';
        cita.after(aviso);
      }
      aviso.hidden = cita.scrollHeight <= cita.clientHeight + 2;
    });
  }

  function armar() {
    tarjetas = [...pista.querySelectorAll('.testimonio')];
    controles.hidden = tarjetas.length < 2;
    puntos.replaceChildren(...tarjetas.map((_, i) => {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = 'testimonios-carrusel__punto';
      p.setAttribute('aria-label', `Ver testimonio ${i + 1} de ${tarjetas.length}`);
      p.addEventListener('click', () => { mostrar(i, i < actual ? 'atras' : 'adelante'); arrancar(); });
      return p;
    }));
    // Botón propio para el teclado (2026-12-20): antes la tarjeta entera era role="button" y adentro
    // tenía los botones de reacción (axe «nested-interactive», WCAG 4.1.2). Con el mouse o el dedo
    // se sigue tocando la tarjeta; el botón solo se ve cuando recibe el foco con el teclado.
    tarjetas.forEach((t) => {
      if (t.querySelector('.testimonio__teclado')) return;
      const leer = document.createElement('button');
      leer.type = 'button';
      leer.className = 'testimonio__teclado visualmente-oculto-enfocable';
      leer.textContent = `Leer completo el testimonio de ${t.querySelector('strong').textContent}`;
      t.append(leer);
    });
    marcarReaccionesGuardadas(pista);
    actual = 0;
    mostrar(0);
    revisarRecortes();
    arrancar();
  }

  marco.querySelector('[data-testimonio-control="anterior"]').addEventListener('click', () => { previa(); arrancar(); });
  marco.querySelector('[data-testimonio-control="siguiente"]').addEventListener('click', () => { siguiente(); arrancar(); });

  // Pausa mientras la persona lee o usa el teclado dentro del carrusel
  marco.addEventListener('pointerenter', () => { pausado = true; });
  marco.addEventListener('pointerleave', () => { pausado = false; });
  // Solo con el teclado: el foco que vuelve solo al cerrar la tarjeta en grande no debe dejarlo pausado
  marco.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pausado = true; });
  marco.addEventListener('focusout', () => { pausado = false; });

  // Deslizar con el dedo; un toque sin deslizar abre la tarjeta en grande
  let inicioX = null;
  pista.addEventListener('pointerdown', (e) => { if (!e.target.closest('.reaccion')) inicioX = e.clientX; });
  pista.addEventListener('pointerup', (e) => {
    if (inicioX === null) return;
    const distancia = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 50) { if (distancia < 0) siguiente(); else previa(); arrancar(); return; }
    if (e.target.closest('.testimonio__teclado')) return; // el botón del teclado abre con su propio clic
    const tarjeta = e.target.closest('.testimonio--activo');
    if (tarjeta) ampliar(tarjeta, marco, arrancar);
  });
  pista.addEventListener('click', (e) => {
    if (!e.target.closest('.testimonio__teclado')) return;
    const tarjeta = e.target.closest('.testimonio--activo');
    if (tarjeta) ampliar(tarjeta, marco, arrancar);
  });

  // Las tarjetas llegan después (desde la base de datos): se arma cuando cambian
  new MutationObserver(armar).observe(pista, { childList: true });
  let espera;
  window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(revisarRecortes, 200); });
  armar();
}

// ======================= TARJETA EN GRANDE =======================
// Se abre una copia de la tarjeta en una ventana encima de la página (las reacciones funcionan igual).
// Se cierra tocándola otra vez, tocando fuera, con la X o con Esc; al cerrar, el carrusel sigue rotando.
let ventana;
function ampliar(tarjeta, marco, alCerrar) {
  if (!ventana) {
    ventana = document.createElement('dialog');
    ventana.className = 'testimonio-ventana';
    ventana.setAttribute('aria-label', 'Testimonio completo');
    ventana.dataset.lenisPrevent = '';
    ventana.addEventListener('click', (e) => {
      if (e.target.closest('.reaccion')) return;
      ventana.close();
    });
  }
  const copia = tarjeta.cloneNode(true);
  copia.className = 'tarjeta testimonio testimonio--ampliado';
  copia.removeAttribute('aria-hidden');
  copia.removeAttribute('role');
  copia.removeAttribute('tabindex');
  copia.removeAttribute('aria-label');
  copia.querySelector('.testimonio__teclado')?.remove();
  copia.inert = false;
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'testimonio-ventana__cerrar';
  cerrar.setAttribute('aria-label', 'Cerrar');
  cerrar.textContent = '×';
  const pista = document.createElement('p');
  pista.className = 'testimonio-ventana__ayuda';
  pista.textContent = 'Toca la tarjeta otra vez para volver';
  ventana.replaceChildren(copia, cerrar, pista);
  marco.dataset.ampliado = 'si';
  ventana.onclose = () => { delete marco.dataset.ampliado; (tarjeta.querySelector('.testimonio__teclado') ?? tarjeta).focus({ preventScroll: true }); alCerrar(); };
  if (!ventana.isConnected) document.body.append(ventana);
  ventana.showModal();
}

// ======================= REACCIONES =======================
function leerMemoria() {
  try { return JSON.parse(localStorage.getItem(MEMORIA) ?? '{}'); } catch { return {}; }
}
function guardarMemoria(memoria) {
  try { localStorage.setItem(MEMORIA, JSON.stringify(memoria)); } catch { /* navegación privada: no pasa nada */ }
}

function marcarReaccionesGuardadas(raiz) {
  const memoria = leerMemoria();
  raiz.querySelectorAll('.reaccion').forEach((b) => {
    const marcada = (memoria[b.dataset.testimonio] ?? []).includes(b.dataset.reaccion);
    b.setAttribute('aria-pressed', String(marcada));
  });
}

function ponerTotales(id, totales) {
  const valores = { gloria: totales.total_gloria, aleluya: totales.total_aleluya, cristo_vive: totales.total_cristo_vive };
  document.querySelectorAll(`.reaccion[data-testimonio="${CSS.escape(id)}"]`).forEach((b) => {
    b.querySelector('.reaccion__numero').textContent = String(valores[b.dataset.reaccion] ?? 0);
  });
}

async function reaccionar(boton) {
  const id = boton.dataset.testimonio;
  const reaccion = boton.dataset.reaccion;
  const sumar = boton.getAttribute('aria-pressed') !== 'true';
  // La misma reacción puede estar en el carrusel y en la tarjeta en grande: se actualizan todas
  const iguales = [...document.querySelectorAll(`.reaccion[data-testimonio="${CSS.escape(id)}"][data-reaccion="${CSS.escape(reaccion)}"]`)];
  const anterior = Number(boton.querySelector('.reaccion__numero').textContent) || 0;
  const pintar = (marcada, numero) => iguales.forEach((b) => {
    b.setAttribute('aria-pressed', String(marcada));
    b.querySelector('.reaccion__numero').textContent = String(numero);
  });

  // Se ve de inmediato; si la base de datos falla, se deshace
  pintar(sumar, Math.max(anterior + (sumar ? 1 : -1), 0));
  const memoria = leerMemoria();
  const lista = new Set(memoria[id] ?? []);
  if (sumar) lista.add(reaccion); else lista.delete(reaccion);
  memoria[id] = [...lista];
  guardarMemoria(memoria);

  if (!supabase) return;
  iguales.forEach((b) => { b.disabled = true; });
  const { data, error } = await supabase.rpc('reaccionar_testimonio', { testimonio: Number(id), reaccion, sumar });
  iguales.forEach((b) => { b.disabled = false; });
  if (error || !data?.length) {
    console.error('No se pudo guardar la reacción:', error?.message);
    pintar(!sumar, anterior);
    if (sumar) lista.delete(reaccion); else lista.add(reaccion);
    memoria[id] = [...lista];
    guardarMemoria(memoria);
    return;
  }
  ponerTotales(id, data[0]);
}

export function iniciarTestimonios() {
  document.querySelectorAll('[data-carrusel-testimonios]').forEach(prepararCarrusel);
  document.addEventListener('click', (e) => {
    const boton = e.target.closest('.reaccion');
    if (boton && !boton.disabled) reaccionar(boton);
  });
}
