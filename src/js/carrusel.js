// Carruseles: si todas las tarjetas caben, quedan centradas y sin flechas.
// Si no caben, aparecen flechas a cada lado; cada flecha se oculta al llegar al extremo.
// En teléfono también se pueden deslizar con el dedo.
export function iniciarCarruseles() {
  document.querySelectorAll('[data-carrusel-marco]').forEach((marco) => {
    const carrusel = marco.querySelector('.carrusel');
    const anterior = marco.querySelector('[data-carrusel-control="anterior"]');
    const siguiente = marco.querySelector('[data-carrusel-control="siguiente"]');
    if (!carrusel) return;

    const paso = () => (carrusel.firstElementChild?.getBoundingClientRect().width ?? 300) + 24;
    anterior?.addEventListener('click', () => carrusel.scrollBy({ left: -paso(), behavior: 'smooth' }));
    siguiente?.addEventListener('click', () => carrusel.scrollBy({ left: paso(), behavior: 'smooth' }));

    const revisar = () => {
      const sobra = carrusel.scrollWidth - carrusel.clientWidth;
      marco.classList.toggle('cabe', sobra <= 8);
      if (anterior) anterior.disabled = carrusel.scrollLeft <= 8;
      if (siguiente) siguiente.disabled = carrusel.scrollLeft >= sobra - 8;
    };
    carrusel.addEventListener('scroll', revisar, { passive: true });
    new ResizeObserver(revisar).observe(carrusel);
    // Las tarjetas llegan después (desde eventos.json): se revisa cuando cambian
    new MutationObserver(revisar).observe(carrusel, { childList: true });
    revisar();
  });
}
