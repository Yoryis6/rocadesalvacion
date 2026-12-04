// Desplazamiento suave (Lenis) y animaciones al desplazar (GSAP + ScrollTrigger).
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function iniciarDesplazamiento() {
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (sinMovimiento) return; // quien desactivó animaciones ve todo de inmediato

  // Desplazamiento suave sincronizado con GSAP
  const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((tiempo) => lenis.raf(tiempo * 1000));
  gsap.ticker.lagSmoothing(0);

  // Pausa el desplazamiento suave con el menú móvil abierto
  new MutationObserver(() => {
    document.documentElement.classList.contains('menu-abierto') ? lenis.stop() : lenis.start();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // Enlaces internos (#...) con desplazamiento suave
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const destino = document.querySelector(a.getAttribute('href'));
      if (destino) { e.preventDefault(); lenis.scrollTo(destino, { offset: -80 }); }
    });
  });

  animarPortada();
  animarAlAparecer();
  animarNumeros();
  animarVersiculo();
  return lenis;
}

// Entrada de la sección principal: título palabra por palabra
function animarPortada() {
  const titulo = document.querySelector('[data-titulo-animado]');
  if (!titulo) return;
  const palabras = titulo.textContent.trim().split(/\s+/);
  titulo.textContent = '';
  titulo.setAttribute('aria-label', palabras.join(' '));
  palabras.forEach((p, i) => {
    const caja = document.createElement('span');
    caja.className = 'palabra';
    caja.setAttribute('aria-hidden', 'true');
    caja.textContent = p + (i < palabras.length - 1 ? ' ' : '');
    titulo.appendChild(caja);
  });
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.portada__emblema', { opacity: 0, scale: 0.8, duration: 0.8 })
    .from('.palabra', { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.08 }, '-=0.4')
    .from('.portada__subtitulo, .portada__botones, .portada__dato', { y: 24, opacity: 0, duration: 0.8, stagger: 0.12 }, '-=0.5');
}

// Cualquier elemento con data-aparecer sube y aparece al entrar en pantalla.
// En grupos de tarjetas (data-aparecer-grupo) todas aparecen JUNTAS con un difuminado,
// sin escalonar ni moverse, para que nunca se vean desalineadas (decisión del usuario, 3/12/2026).
function animarAlAparecer() {
  gsap.utils.toArray('[data-aparecer]').forEach((el) => {
    gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
  gsap.utils.toArray('[data-aparecer-grupo]').forEach((grupo) => {
    gsap.from(grupo.children, { opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: grupo, start: 'top 90%', once: true } });
  });
}

// Números que suben: <strong data-numero="120">0</strong>
function animarNumeros() {
  gsap.utils.toArray('[data-numero]').forEach((el) => {
    const fin = Number(el.dataset.numero) || 0;
    const valor = { n: 0 };
    gsap.to(valor, {
      n: fin, duration: 2, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => { el.textContent = Math.round(valor.n).toLocaleString('es-CO'); },
    });
  });
}

// Efecto de profundidad en el versículo central
function animarVersiculo() {
  const fondo = document.querySelector('.versiculo__fondo');
  if (!fondo) return;
  gsap.to(fondo, { yPercent: 25, scale: 1.2, ease: 'none', scrollTrigger: { trigger: '.versiculo', start: 'top bottom', end: 'bottom top', scrub: true } });
}
