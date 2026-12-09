// Menú: fondo de vidrio al desplazar, menú de pantalla completa en teléfono y enlace activo.
export function iniciarMenu() {
  const encabezado = document.querySelector('[data-encabezado]');
  const boton = document.querySelector('[data-boton-menu]');
  const menu = document.querySelector('[data-menu]');

  // Fondo esmerilado cuando la página baja
  const alDesplazar = () => encabezado?.classList.toggle('con-fondo', window.scrollY > 20);
  alDesplazar();
  window.addEventListener('scroll', alDesplazar, { passive: true });

  // Abrir y cerrar en teléfono (persiana bajo el encabezado, 9/12/2026)
  const enTelefono = window.matchMedia('(max-width: 1080px)');
  const grupo = menu?.querySelector('.submenu')?.closest('.menu__grupo');
  const desplegar = grupo?.querySelector(':scope > a');
  const plegar = () => {
    grupo?.classList.remove('desplegado');
    if (enTelefono.matches) desplegar?.setAttribute('aria-expanded', 'false');
  };
  const cerrar = () => {
    menu?.classList.remove('abierto');
    boton?.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-abierto');
    plegar();
  };
  boton?.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    boton.setAttribute('aria-expanded', String(abierto));
    document.documentElement.classList.toggle('menu-abierto', abierto);
    if (!abierto) plegar();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  // Tocar fuera del menú lo cierra (ya no cubre toda la pantalla)
  document.addEventListener('click', (e) => {
    if (menu?.classList.contains('abierto') && !menu.contains(e.target) && !boton.contains(e.target)) cerrar();
  });

  // En el teléfono, «Ministerios» despliega su lista en vez de abrir la página (la lista trae «Ver todos»)
  const marcarDesplegable = () => {
    if (enTelefono.matches) desplegar?.setAttribute('aria-expanded', String(grupo.classList.contains('desplegado')));
    else { desplegar?.removeAttribute('aria-expanded'); grupo?.classList.remove('desplegado'); }
  };
  marcarDesplegable();
  enTelefono.addEventListener('change', marcarDesplegable);

  // Un solo escucha para todos los enlaces (los ministerios del submenú se vuelven a pintar desde el panel)
  menu?.addEventListener('click', (e) => {
    const enlace = e.target.closest('a');
    if (!enlace) return;
    if (enlace === desplegar && enTelefono.matches) {
      e.preventDefault();
      const desplegado = grupo.classList.toggle('desplegado');
      desplegar.setAttribute('aria-expanded', String(desplegado));
      return;
    }
    cerrar();
  });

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
