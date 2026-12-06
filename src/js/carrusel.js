// Carrusel de eventos del inicio (decisión del usuario, 5/12/2026) y de Agenda (6/12/2026):
// se ven 2 tarjetas a la vez (1 en celular; en el inicio, 3 desde el 6/12/2026 con data-por-vista-maximo="3", 2 en tableta) y rotan solas con giro 3D, como los testimonios: cada 6 segundos
// en el inicio y cada 8 en Agenda (data-intervalo="8000" en el marco), para verlas con más calma.
// la de la izquierda sale girando hacia la izquierda, la de la derecha pasa a su lugar y entra una nueva
// girando desde la derecha. Puntos y flechas abajo; deslizar en el celular. Se detiene con el cursor encima,
// mientras el visor de la imagen está abierto, y no rota solo con «reducir movimiento».
// Al tocar la imagen de un evento se abre en grande (visor de galeria.js).
// Si hay tantas tarjetas como caben (o menos), se ven quietas y sin controles.
const INTERVALO = 6000; // si el marco no trae data-intervalo
const GIRO = 700; // igual que la transición en secciones.css
const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
const celular = window.matchMedia('(max-width: 760px)');
const estrecho = window.matchMedia('(max-width: 1100px)'); // en tableta, 3 tarjetas no caben: se ven 2

function prepararCarrusel(marco) {
  const pista = marco.querySelector('.eventos-carrusel__pista');
  const controles = marco.querySelector('[data-eventos-controles]');
  const puntos = marco.querySelector('[data-eventos-puntos]');
  const intervalo = Number(marco.dataset.intervalo) || INTERVALO;
  const maximo = Number(marco.dataset.porVistaMaximo) || 2; // cumpleaños de Comunidad: 1 tarjeta por bloque
  const retraso = Number(marco.dataset.retraso) || 0; // los tres bloques de cumpleaños no giran a la vez
  let espera = null;
  let tarjetas = [];
  let actual = 0;
  let porVista = 2;
  let reloj = null;
  let pausado = false;

  const indice = (i) => ((i % tarjetas.length) + tarjetas.length) % tarjetas.length;

  function mostrar(nuevo, direccion = 'adelante') {
    if (!tarjetas.length) return;
    const anteriores = new Set(Array.from({ length: porVista }, (_, k) => indice(actual + k)));
    actual = indice(nuevo);
    const visibles = Array.from({ length: porVista }, (_, k) => indice(actual + k));
    pista.dataset.direccion = direccion;
    tarjetas.forEach((t, i) => {
      const posicion = visibles.indexOf(i);
      t.classList.toggle('evento--pos-0', posicion === 0);
      t.classList.toggle('evento--pos-1', posicion === 1);
      t.classList.toggle('evento--pos-2', posicion === 2);
      const sale = posicion === -1 && anteriores.has(i);
      t.classList.toggle('evento--sale', sale);
      if (sale) setTimeout(() => t.classList.remove('evento--sale'), GIRO);
      t.inert = posicion === -1; // las tarjetas ocultas no reciben el foco del teclado
      t.setAttribute('aria-hidden', String(posicion === -1));
    });
    puntos.querySelectorAll('button').forEach((p, i) => {
      if (i === actual) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
    });
  }
  const siguiente = () => mostrar(actual + 1, 'adelante');
  const previa = () => mostrar(actual - 1, 'atras');
  const rota = () => tarjetas.length > porVista;

  function arrancar() {
    clearTimeout(espera);
    clearInterval(reloj);
    if (!rota() || sinMovimiento.matches) return;
    espera = setTimeout(() => {
      reloj = setInterval(() => {
        const visorAbierto = document.querySelector('dialog[open]');
        if (!pausado && !document.hidden && !visorAbierto) siguiente();
      }, intervalo);
    }, retraso);
  }

  function armar() {
    tarjetas = [...pista.querySelectorAll('.evento')];
    const caben = celular.matches ? 1 : (estrecho.matches ? Math.min(2, maximo) : maximo);
    porVista = Math.max(1, Math.min(caben, tarjetas.length));
    marco.dataset.porVista = String(porVista);
    controles.hidden = !rota();
    puntos.replaceChildren(...(rota() ? tarjetas : []).map((_, i) => {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = 'eventos-carrusel__punto';
      p.setAttribute('aria-label', `Ver desde el evento ${i + 1} de ${tarjetas.length}`);
      p.addEventListener('click', () => { mostrar(i, i < actual ? 'atras' : 'adelante'); arrancar(); });
      return p;
    }));
    actual = 0;
    mostrar(0);
    arrancar();
  }

  marco.querySelector('[data-evento-control="anterior"]').addEventListener('click', () => { previa(); arrancar(); });
  marco.querySelector('[data-evento-control="siguiente"]').addEventListener('click', () => { siguiente(); arrancar(); });

  // Pausa mientras la persona mira o usa el teclado dentro del carrusel
  marco.addEventListener('pointerenter', () => { pausado = true; });
  marco.addEventListener('pointerleave', () => { pausado = false; });
  marco.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pausado = true; });
  marco.addEventListener('focusout', () => { pausado = false; });

  // Deslizar con el dedo
  let inicioX = null;
  pista.addEventListener('pointerdown', (e) => { inicioX = e.clientX; });
  pista.addEventListener('pointerup', (e) => {
    if (inicioX === null || !rota()) return;
    const distancia = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 50) { if (distancia < 0) siguiente(); else previa(); arrancar(); }
  });

  // Las tarjetas llegan después (desde la base de datos) y cambian 1 ↔ 2 por vista al girar el celular
  new MutationObserver(armar).observe(pista, { childList: true });
  celular.addEventListener('change', armar);
  estrecho.addEventListener('change', armar);
  armar();
}

export function iniciarCarruseles() {
  document.querySelectorAll('[data-carrusel-eventos]').forEach(prepararCarrusel);
}
