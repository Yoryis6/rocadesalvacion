// Menú: fondo de vidrio al desplazar, menú de pantalla completa en teléfono y enlace activo.
export function iniciarMenu() {
  const encabezado = document.querySelector('[data-encabezado]');
  const boton = document.querySelector('[data-boton-menu]');
  const menu = document.querySelector('[data-menu]');

  // Fondo esmerilado cuando la página baja
  const alDesplazar = () => encabezado?.classList.toggle('con-fondo', window.scrollY > 20);
  alDesplazar();
  window.addEventListener('scroll', alDesplazar, { passive: true });

  // Abrir y cerrar en teléfono
  const cerrar = () => {
    menu?.classList.remove('abierto');
    boton?.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-abierto');
  };
  boton?.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    boton.setAttribute('aria-expanded', String(abierto));
    document.documentElement.classList.toggle('menu-abierto', abierto);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', cerrar));

  // Marca la página actual en el menú y en la barra inferior
  const ruta = normalizar(location.pathname);
  document.querySelectorAll('.menu a, .barra-movil a').forEach((a) => {
    const destino = normalizar(new URL(a.href).pathname);
    const esActual = destino === ruta || (destino !== '/' && destino === '/ministerios' && (ruta.startsWith('/ministerios/') || ruta === '/ministerio'));
    if (esActual) a.setAttribute('aria-current', 'page');
  });
}

// "/nosotros.html", "/nosotros" y "/nosotros/" se tratan igual
function normalizar(ruta) {
  let r = ruta.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '');
  return r === '' ? '/' : r;
}
