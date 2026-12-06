// Ajuste automático a secciones (como en Infinity Systems).
// Al dejar de desplazarse cerca del comienzo de una sección, la página se acomoda sola
// para encuadrarla justo debajo del menú fijo, y así no quedan restos de la sección anterior.
// Actúa si el comienzo de una sección está a menos del 35 % de la pantalla en la dirección
// del movimiento, o a menos del 20 % en contra (restos pequeños de la sección anterior). No actúa en celular, con «reducir movimiento», mientras se
// escribe en un formulario ni con el menú abierto. En todas las páginas (data-secciones-completas en <main>):
// el primer destino es la portada del inicio o la cabecera de cada página interna (decisión del usuario, 5/12/2026).
// En las páginas internas la primera sección comparte la primera pantalla con la cabecera, así que no es destino:
// si lo fuera, quedaría arriba sola y con media sección siguiente debajo (revisión de diseño, 6/12/2026).
// Excepción: .seccion--pantalla (como el carrusel de Ministerios) es tan alta que ocupa su propia pantalla.

const ESPERA_MS = 180;      // tiempo sin desplazarse para considerar que el usuario se detuvo
const DISTANCIA = 0.35;     // en la dirección del movimiento: hasta 35 % de la pantalla
const CORRECCION = 0.2;     // en contra: solo restos pequeños, hasta 20 % de la pantalla
const ANCHO_MINIMO = 1024;  // desde aquí aplica (computador)

export function iniciarAjusteSecciones(lenis) {
  const contenedor = document.querySelector('[data-secciones-completas]');
  if (!lenis || !contenedor) return;

  const secciones = [document.querySelector('.portada, .cabecera-pagina'), ...contenedor.querySelectorAll(':scope > .seccion, :scope > .versiculo')]
    .filter((s) => s && !s.matches('.cabecera-pagina + .seccion:not(.seccion--pantalla)'));
  let temporizador = null;
  let ajustando = false;
  let direccion = 1;

  lenis.on('scroll', (instancia) => {
    if (ajustando) return;
    if (instancia.direction) direccion = instancia.direction;
    clearTimeout(temporizador);
    temporizador = setTimeout(ajustar, ESPERA_MS);
  });

  function ajustar() {
    if (window.innerWidth < ANCHO_MINIMO || document.documentElement.classList.contains('menu-abierto')) return;
    const activo = document.activeElement;
    if (activo && activo.matches('input, textarea, select')) return;

    const y = window.scrollY;
    const alto = window.innerHeight;
    const maximo = document.documentElement.scrollHeight - alto;
    if (y >= maximo - 4) return; // al final de la página (pie) no se ajusta

    const encabezado = document.querySelector('[data-encabezado]')?.offsetHeight ?? 0;
    const destinos = secciones.map((s, i) => (i === 0 ? 0 : Math.round(s.getBoundingClientRect().top + y - encabezado)));

    let destino = null;
    for (const d of destinos) {
      const diferencia = d - y;
      if (Math.abs(diferencia) < 2 || d > maximo) continue;
      const enDireccion = direccion > 0 ? diferencia > 0 : diferencia < 0;
      const limite = alto * (enDireccion ? DISTANCIA : CORRECCION);
      if (Math.abs(diferencia) < limite) {
        if (destino === null || Math.abs(d - y) < Math.abs(destino - y)) destino = d;
      }
    }
    if (destino === null) return;

    ajustando = true;
    lenis.scrollTo(destino, {
      duration: 0.7,
      onComplete: () => {
        // Si quedó unos píxeles corto (la rueda seguía girando), se termina de encuadrar sin animación
        if (Math.abs(window.scrollY - destino) > 1) lenis.scrollTo(destino, { immediate: true });
        ajustando = false;
      },
    });
    setTimeout(() => { ajustando = false; }, 1200); // por seguridad, si se interrumpe
  }
}

// Páginas internas: mide la cabecera para que, en computador, la cabecera y la primera sección
// llenen juntas la primera pantalla (la primera sección ocupa el resto y centra su contenido).
// Va aparte del ajuste porque también se necesita con «reducir movimiento».
export function medirCabecera() {
  const cabecera = document.querySelector('[data-secciones-completas] > .cabecera-pagina');
  if (!cabecera) return;
  // Hasta dónde llega la cabecera desde el borde de arriba (incluye la barra de «Próximo servicio»):
  // así la cabecera y la primera sección llenan exactamente la primera pantalla.
  const fijar = () => document.documentElement.style.setProperty('--alto-cabecera-pagina', `${Math.round(cabecera.getBoundingClientRect().bottom + window.scrollY)}px`);
  fijar();
  new ResizeObserver(fijar).observe(cabecera);
}
