// Carrusel en círculo de la página Ministerios (pedido del usuario, 6/12/2026).
// Las tarjetas recorren una órbita en 3D (un círculo visto un poco desde arriba) y giran para traer
// cada una al frente, como si rotaran en un círculo. Gira solo cada pocos segundos; se detiene con el cursor encima,
// con el teclado dentro y con «reducir movimiento». Flechas, puntos y deslizar en celular.
// Tocar una tarjeta de los lados la trae al frente; tocar la del frente abre el ministerio.
// La posición de cada tarjeta se calcula aquí y se pone con element.style (CSSOM): permitido por la CSP.
const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

function prepararCirculo(marco) {
  const anillo = marco.querySelector('[data-circulo-anillo]');
  const controles = marco.querySelector('[data-circulo-controles]');
  const puntos = marco.querySelector('[data-circulo-puntos]');
  const intervalo = Number(marco.dataset.intervalo) || 4500;
  let tarjetas = [];
  let paso = 0; // sin límite: así el anillo siempre gira hacia el mismo lado
  let reloj = null;
  let pausado = false;

  const total = () => tarjetas.length;
  const actual = () => ((paso % total()) + total()) % total();

  // Las tarjetas recorren una órbita (elipse vista desde arriba): al frente grandes y nítidas,
  // atrás pequeñas, tenues y detrás. El giro se anima cuadro a cuadro por el arco, no en línea recta.
  let radioX = 400;
  let radioZ = 260;
  let angulo = 0;      // giro actual del anillo, en grados
  let animacion = null;

  function medir() {
    const n = total();
    if (!n) return;
    const ancho = tarjetas[0].offsetWidth || 240;
    const disponible = marco.clientWidth || window.innerWidth;
    radioX = Math.max(ancho * 0.45, Math.min(ancho * 2.1, (disponible - ancho) / 2 - 12));
    radioZ = radioX * 0.75;
    colocar();
  }

  function colocar() {
    const n = total();
    tarjetas.forEach((t, i) => {
      const grados = (i * 360) / n + angulo;
      const a = (grados * Math.PI) / 180;
      const cercania = (Math.cos(a) + 1) / 2; // 1 al frente, 0 atrás
      const x = radioX * Math.sin(a);
      const z = radioZ * (Math.cos(a) - 1);
      const inclinacion = Math.max(-40, Math.min(40, Math.sin(a) * 38));
      const y = -(1 - cercania) * 34; // las de atrás un poco más arriba: la órbita se ve desde arriba
      // Perspectiva propia en cada tarjeta y orden por z-index: así nunca se cruzan entre ellas (en celular se cortaban)
      t.style.transform = `perspective(1400px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${inclinacion.toFixed(1)}deg)`;
      t.style.opacity = (0.25 + cercania * 0.75).toFixed(3);
      t.style.zIndex = String(Math.round(cercania * 100));
      t.style.filter = `brightness(${(0.55 + cercania * 0.45).toFixed(3)})`;
    });
  }

  function mostrar() {
    const n = total();
    if (!n) return;
    const destino = (-paso * 360) / n;
    cancelAnimationFrame(animacion);
    if (sinMovimiento.matches) { angulo = destino; colocar(); }
    else {
      const desde = angulo;
      const inicio = performance.now();
      const duracion = 1100;
      const cuadro = (ahora) => {
        const avance = Math.min(1, (ahora - inicio) / duracion);
        const suave = 1 - Math.pow(1 - avance, 3);
        angulo = desde + (destino - desde) * suave;
        colocar();
        if (avance < 1) animacion = requestAnimationFrame(cuadro);
      };
      animacion = requestAnimationFrame(cuadro);
    }
    const frente = actual();
    tarjetas.forEach((t, i) => {
      const esFrente = i === frente;
      t.classList.toggle('circulo__frente', esFrente);
      t.setAttribute('aria-hidden', String(!esFrente));
      t.querySelectorAll('a').forEach((enlace) => { enlace.tabIndex = esFrente ? 0 : -1; });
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
    tarjetas = [...anillo.querySelectorAll('.evento')];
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
    angulo = 0;
    medir();
    mostrar();
    arrancar();
  }

  // Una tarjeta de los lados no abre el enlace: primero se trae al frente
  anillo.addEventListener('click', (e) => {
    const tarjeta = e.target.closest('.evento');
    if (!tarjeta || tarjeta.classList.contains('circulo__frente')) return;
    e.preventDefault();
    irA(tarjetas.indexOf(tarjeta));
    arrancar();
  }, true);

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
  anillo.addEventListener('pointerdown', (e) => { inicioX = e.clientX; });
  anillo.addEventListener('pointerup', (e) => {
    if (inicioX === null || total() < 2) return;
    const distancia = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 50) { if (distancia < 0) siguiente(); else previa(); arrancar(); }
  });

  // Las tarjetas llegan desde la base de datos (y cambian al instante desde el panel)
  new MutationObserver(armar).observe(anillo, { childList: true });
  window.addEventListener('resize', medir);
  armar();
}

export function iniciarCirculos() {
  document.querySelectorAll('[data-circulo]').forEach(prepararCirculo);
}
