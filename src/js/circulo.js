// Cilindro de tarjetas de la página Ministerios (pedido del usuario, 6/12/2026).
// Cada tarjeta se ve CURVA, pegada a la superficie de un cilindro, también la del frente: así entre todas
// forman un cilindro completo que gira para traer cada ministerio al frente.
//
// Cómo se logra la curva: una tarjeta plana no se puede doblar con CSS. Por eso cada tarjeta se dibuja como
// varias franjas verticales delgadas (copias recortadas de la misma tarjeta), y cada franja se coloca en su
// ángulo sobre el cilindro. Vistas juntas forman una tarjeta curva continua.
// - Las tarjetas originales (las que pinta datos.js desde el panel) quedan ocultas a la vista pero accesibles
//   para lectores de pantalla; el cilindro es solo visual (aria-hidden).
// - Gira solo cada pocos segundos; se detiene con el cursor encima y con «reducir movimiento».
//   Flechas, puntos, teclado y deslizar. Tocar una tarjeta de los lados la trae al frente; la del frente abre el ministerio.
// - La posición de cada franja se pone con element.style (CSSOM), permitido por la CSP.
import { ROTACION } from './rotacion.js';

const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRANJAS = 9;          // franjas por tarjeta: más franjas, curva más suave
const SEPARACION = 0.1;     // espacio entre tarjetas, como fracción del ancho de una tarjeta

function prepararCirculo(marco) {
  const fuente = marco.querySelector('[data-circulo-fuente]');
  const cilindro = marco.querySelector('[data-circulo-cilindro]');
  const controles = marco.querySelector('[data-circulo-controles]');
  const puntos = marco.querySelector('[data-circulo-puntos]');
  const intervalo = ROTACION;
  let tarjetas = [];
  let franjas = [];   // { nodo, tarjeta, angulo } (ángulo propio de la franja en el cilindro, en radianes)
  let radio = 300;
  let paso = 0;       // sin límite: así el cilindro siempre gira hacia el mismo lado
  let giro = 0;       // giro actual del cilindro, en radianes
  let animacion = null;
  let reloj = null;
  let pausado = false;

  const total = () => tarjetas.length;
  const actual = () => ((paso % total()) + total()) % total();

  // Arma las franjas de cada tarjeta a partir de las tarjetas originales
  function construir() {
    const n = total();
    franjas = [];
    if (!n) {
      // Sin ministerios: se muestra el aviso que dejó datos.js («Pronto presentaremos…»)
      cilindro.replaceChildren(...[...fuente.children].map((c) => c.cloneNode(true)));
      return;
    }
    const ancho = cilindro.offsetWidth || 260;
    const alto = cilindro.offsetHeight || 400;
    const anchoFranja = ancho / FRANJAS;
    // El contorno del cilindro alcanza justo para todas las tarjetas con su separación
    radio = Math.max(ancho * 0.75, (n * ancho * (1 + SEPARACION)) / (2 * Math.PI));
    const pasoFranja = anchoFranja / radio;
    const nodos = [];
    tarjetas.forEach((original, indice) => {
      const centro = (indice * 2 * Math.PI) / n;
      for (let j = 0; j < FRANJAS; j++) {
        const franja = document.createElement('div');
        franja.className = 'circulo__franja';
        franja.dataset.indice = String(indice);
        franja.setAttribute('aria-hidden', 'true');
        // Un poco más ancha para que no se vean rayas entre franjas
        franja.style.width = `${anchoFranja + 1}px`;
        franja.style.height = `${alto}px`;
        const copia = original.cloneNode(true);
        copia.removeAttribute('id');
        copia.classList.add('circulo__copia');
        copia.style.width = `${ancho}px`;
        copia.style.height = `${alto}px`;
        copia.style.transform = `translateX(${(-j * anchoFranja).toFixed(2)}px)`;
        copia.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
        franja.append(copia);
        nodos.push(franja);
        franjas.push({ nodo: franja, tarjeta: indice, angulo: centro + (j - (FRANJAS - 1) / 2) * pasoFranja });
      }
    });
    cilindro.replaceChildren(...nodos);
    encima = null;
    cilindro.style.setProperty('--radio', `${radio.toFixed(1)}px`);
    colocar();
  }

  // Pone cada franja en su lugar del cilindro según el giro actual, con luz: al frente clara, a los lados más oscura
  function colocar() {
    franjas.forEach((f) => {
      const a = f.angulo + giro;
      const frente = Math.cos(a);
      const grados = (a * 180) / Math.PI;
      f.nodo.style.transform = `rotateY(${grados.toFixed(2)}deg) translateZ(${radio.toFixed(1)}px)`;
      // Las franjas de atrás se ven por dentro: solo su silueta oscura, para que se lea el cilindro completo
      const atras = frente < 0;
      f.nodo.classList.toggle('circulo__franja--atras', atras);
      f.nodo.style.opacity = atras ? (0.18 + (1 + frente) * 0.3).toFixed(3) : '1';
      f.nodo.style.filter = atras ? 'none' : `brightness(${(0.4 + frente * 0.6).toFixed(3)})`;
    });
  }

  function mostrar() {
    const n = total();
    if (!n) return;
    const destino = (-paso * 2 * Math.PI) / n;
    cancelAnimationFrame(animacion);
    if (sinMovimiento.matches) { giro = destino; colocar(); }
    else {
      const desde = giro;
      const inicio = performance.now();
      const duracion = 1200;
      const cuadro = (ahora) => {
        const avance = Math.min(1, (ahora - inicio) / duracion);
        const suave = 1 - Math.pow(1 - avance, 3);
        giro = desde + (destino - desde) * suave;
        colocar();
        if (avance < 1) animacion = requestAnimationFrame(cuadro);
      };
      animacion = requestAnimationFrame(cuadro);
    }
    const frente = actual();
    // Solo la franja del centro de la tarjeta del frente recibe el foco del teclado (una sola parada)
    franjas.forEach((f, k) => {
      const esCentro = f.tarjeta === frente && k % FRANJAS === Math.floor(FRANJAS / 2);
      f.nodo.querySelectorAll('a').forEach((a) => { a.tabIndex = esCentro ? 0 : -1; });
      // Los lectores de pantalla solo leen la tarjeta del frente, una vez
      if (esCentro) f.nodo.removeAttribute('aria-hidden'); else f.nodo.setAttribute('aria-hidden', 'true');
      f.nodo.classList.toggle('circulo__franja--frente', f.tarjeta === frente);
    });
    puntos.querySelectorAll('button').forEach((p, i) => {
      if (i === frente) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
    });
  }

  // Ir a una tarjeta por el camino más corto
  function irA(indice) {
    const n = total();
    let diferencia = (indice - actual()) % n;
    if (diferencia > n / 2) diferencia -= n;
    if (diferencia < -n / 2) diferencia += n;
    paso += diferencia;
    mostrar();
  }
  const siguiente = () => { paso += 1; mostrar(); };
  const previa = () => { paso -= 1; mostrar(); };

  function arrancar() {
    clearInterval(reloj);
    if (total() < 2 || sinMovimiento.matches) return;
    reloj = setInterval(() => { if (!pausado && !document.hidden) siguiente(); }, intervalo);
  }

  function armar() {
    tarjetas = [...fuente.querySelectorAll('.evento')];
    controles.hidden = total() < 2;
    puntos.replaceChildren(...(total() > 1 ? tarjetas : []).map((t, i) => {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = 'eventos-carrusel__punto';
      p.setAttribute('aria-label', `Ver ${t.querySelector('h3')?.textContent ?? `el ministerio ${i + 1}`}`);
      p.addEventListener('click', () => { irA(i); arrancar(); });
      return p;
    }));
    paso = 0;
    giro = 0;
    construir();
    mostrar();
    arrancar();
  }

  // Una tarjeta de los lados no abre el enlace: primero se trae al frente
  cilindro.addEventListener('click', (e) => {
    const franja = e.target.closest('.circulo__franja');
    if (!franja) return;
    const indice = Number(franja.dataset.indice);
    if (indice === actual()) return; // la del frente abre su ministerio
    e.preventDefault();
    irA(indice);
    arrancar();
  }, true);

  // Cursor encima: se ilumina la tarjeta entera (todas sus franjas), no solo la franja bajo el cursor
  let encima = null;
  const iluminar = (indice) => {
    if (indice === encima) return;
    encima = indice;
    franjas.forEach((f) => f.nodo.classList.toggle('circulo__franja--encima', f.tarjeta === indice));
  };
  cilindro.addEventListener('pointerover', (e) => {
    const franja = e.target.closest('.circulo__franja');
    iluminar(franja ? Number(franja.dataset.indice) : null);
  });
  cilindro.addEventListener('pointerleave', () => iluminar(null));

  marco.querySelector('[data-circulo-control="anterior"]').addEventListener('click', () => { previa(); arrancar(); });
  marco.querySelector('[data-circulo-control="siguiente"]').addEventListener('click', () => { siguiente(); arrancar(); });

  marco.addEventListener('pointerenter', () => { pausado = true; });
  marco.addEventListener('pointerleave', () => { pausado = false; });
  marco.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pausado = true; });
  marco.addEventListener('focusout', () => { pausado = false; });
  marco.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { siguiente(); arrancar(); }
    if (e.key === 'ArrowLeft') { previa(); arrancar(); }
  });

  // Deslizar con el dedo
  let inicioX = null;
  cilindro.addEventListener('pointerdown', (e) => { inicioX = e.clientX; });
  cilindro.addEventListener('pointerup', (e) => {
    if (inicioX === null || total() < 2) return;
    const distancia = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 50) { if (distancia < 0) siguiente(); else previa(); arrancar(); }
  });

  // Las tarjetas llegan desde la base de datos (y cambian al instante desde el panel)
  new MutationObserver(armar).observe(fuente, { childList: true });
  let espera = null;
  window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { construir(); mostrar(); }, 150); });
  armar();
}

export function iniciarCirculos() {
  document.querySelectorAll('[data-circulo]').forEach(prepararCirculo);
}
