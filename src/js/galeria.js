// Visor de fotos: galería de cada ministerio e imágenes de los eventos ([data-ampliar] dentro de [data-visor-grupo]).
// Al tocar una foto se abre en grande.
// Se cierra con la X, con Esc o tocando fuera de la foto. Flechas del teclado o deslizar para pasar de foto.
let visor;
let fotos = [];
let actual = 0;

function el(etiqueta, clase, texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}

function boton(clase, etiqueta, simbolo) {
  const b = el('button', clase, simbolo);
  b.type = 'button';
  b.setAttribute('aria-label', etiqueta);
  return b;
}

function crearVisor() {
  visor = el('dialog', 'visor');
  visor.setAttribute('aria-label', 'Foto de la galería');
  visor.dataset.lenisPrevent = ''; // el desplazamiento suave no actúa dentro del visor
  const figura = el('figure', 'visor__figura');
  figura.append(el('img', 'visor__imagen'), el('figcaption', 'visor__texto'));
  const cerrar = boton('visor__cerrar', 'Cerrar', '×');
  const anterior = boton('visor__flecha visor__flecha--anterior', 'Foto anterior', '‹');
  const siguiente = boton('visor__flecha visor__flecha--siguiente', 'Foto siguiente', '›');
  visor.append(figura, cerrar, anterior, siguiente, el('p', 'visor__contador'));

  cerrar.addEventListener('click', () => visor.close());
  anterior.addEventListener('click', () => mostrar(actual - 1));
  siguiente.addEventListener('click', () => mostrar(actual + 1));
  // Tocar el fondo oscuro (fuera de la foto y de los botones) cierra
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target === figura) visor.close(); });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(actual - 1);
    if (e.key === 'ArrowRight') mostrar(actual + 1);
  });
  // Deslizar a los lados en el celular
  let inicioX = null;
  visor.addEventListener('pointerdown', (e) => { inicioX = e.clientX; });
  visor.addEventListener('pointerup', (e) => {
    if (inicioX === null) return;
    const distancia = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 50) mostrar(actual + (distancia < 0 ? 1 : -1));
  });
  visor.addEventListener('close', () => fotos[actual]?.focus());
  document.body.append(visor);
}

function mostrar(indice) {
  if (!fotos.length) return;
  actual = (indice + fotos.length) % fotos.length;
  const origen = fotos[actual];
  const img = visor.querySelector('.visor__imagen');
  img.src = origen.querySelector('img:not([aria-hidden])').src;
  img.alt = origen.dataset.descripcion || 'Foto de la galería';
  visor.querySelector('.visor__texto').textContent = origen.dataset.descripcion || '';
  visor.querySelector('.visor__contador').textContent = fotos.length > 1 ? `${actual + 1} de ${fotos.length}` : '';
  visor.querySelectorAll('.visor__flecha').forEach((b) => { b.hidden = fotos.length < 2; });
}

export function iniciarGaleria() {
  document.addEventListener('click', (e) => {
    const foto = e.target.closest('.galeria__foto, [data-ampliar]');
    if (!foto) return;
    if (!visor) crearVisor();
    const grupo = foto.closest('.galeria, [data-visor-grupo]') ?? foto.parentElement;
    fotos = [...grupo.querySelectorAll('.galeria__foto, [data-ampliar]')];
    mostrar(fotos.indexOf(foto));
    visor.showModal();
  });
}
