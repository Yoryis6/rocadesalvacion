// Pinta el contenido que cambia cada semana en los contenedores marcados con data-lista="...".
// Los datos vienen del panel administrativo (Supabase) o, como respaldo, de /public/data/*.json.
// Seguridad: todo se escribe con textContent, nunca con innerHTML.
import { DIAS, formatoHora } from './contador.js';
import { obtener, olvidar } from './fuente-datos.js';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const pintores = {
  horarios: { archivo: 'servicios', clave: 'servicios', pintar: tarjetaHorario },
  eventos: { archivo: 'eventos', clave: 'eventos', pintar: tarjetaEvento, filtrar: soloProximos },
  predicas: { archivo: 'predicas', clave: 'predicas', pintar: itemPredica },
  testimonios: { archivo: 'testimonios', clave: 'testimonios', pintar: tarjetaTestimonio, filtrar: vigentes },
  cumpleanos: { archivo: 'cumpleanos', clave: 'cumpleanos', pintar: tarjetaCumpleanos, filtrar: delMes },
  // Comunidad (6/12/2026): tarjetas con foto en tres carruseles (mes pasado, este mes y próximo mes; data-mes="-1|0|1")
  'cumpleanos-tarjetas': { archivo: 'cumpleanos', clave: 'cumpleanos', pintar: tarjetaCumpleanero, filtrar: delMesElegido },
  fotos: { archivo: 'fotos', clave: 'fotos', pintar: fotoGaleria, filtrar: delMinisterio },
  // Ministerios desde el panel (6/12/2026): tarjetas del carrusel, submenú y opciones del formulario de testimonio
  ministerios: { archivo: 'ministerios', clave: 'ministerios', pintar: tarjetaMinisterio },
  'menu-ministerios': { archivo: 'ministerios', clave: 'ministerios', pintar: enlaceMinisterio },
  'opciones-ministerios': { archivo: 'ministerios', clave: 'ministerios', pintar: opcionMinisterio },
};

// Nombre de los meses en los bloques de cumpleaños de Comunidad (data-cumpleanos-mes="-1|0|1")
function nombresDeMeses() {
  const hoy = new Date();
  document.querySelectorAll('[data-cumpleanos-mes]').forEach((n) => {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() + Number(n.dataset.cumpleanosMes), 1);
    const nombre = fecha.toLocaleDateString('es-CO', { month: 'long' });
    n.textContent = nombre.charAt(0).toUpperCase() + nombre.slice(1);
  });
}

export async function cargarContenido() {
  nombresDeMeses();
  await Promise.all([...document.querySelectorAll('[data-lista]')].map(pintarLista));
}

// Cuando el panel avisa que cambió una tabla (cambios.js), se vuelven a pintar solo sus listas
export async function recargar(archivo) {
  olvidar(archivo);
  const contenedores = [...document.querySelectorAll('[data-lista]')].filter((c) => pintores[c.dataset.lista]?.archivo === archivo);
  await Promise.all(contenedores.map(pintarLista));
}

async function pintarLista(contenedor) {
  const tipo = pintores[contenedor.dataset.lista];
  if (!tipo) return;
  try {
    let lista = await obtener(tipo.archivo);
    if (tipo.filtrar) lista = tipo.filtrar(lista, contenedor);
    const limite = Number(contenedor.dataset.limite) || lista.length;
    lista = lista.slice(0, limite);
    if (contenedor.dataset.lista === 'predicas') return pintarPredicas(contenedor, lista);
    if (!lista.length) return vacio(contenedor);
    // El formulario de testimonio conserva su primera opción («Ninguno») y lo que la persona ya eligió
    if (contenedor.dataset.lista === 'opciones-ministerios') return pintarOpciones(contenedor, lista);
    contenedor.replaceChildren(...lista.map(tipo.pintar));
  } catch (error) {
    // Texto fijo como primer argumento: un texto armado con datos puede alterar el formato del mensaje
    console.error('No se pudieron cargar los datos:', tipo.archivo, error);
    vacio(contenedor);
  }
}

// ---------- utilidades para construir elementos ----------
function el(etiqueta, clase, texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
function imagenOProvisional(src, alt, etiqueta = 'Foto') {
  const caja = el('div', 'tarjeta__imagen');
  if (src) {
    const img = el('img');
    img.src = src; img.alt = alt; img.loading = 'lazy'; img.decoding = 'async';
    caja.append(img);
  } else {
    caja.append(el('div', 'provisional', etiqueta));
  }
  return caja;
}
function vacio(contenedor) {
  // El submenú y las opciones del formulario conservan lo que trae el HTML si no hay datos
  if (['menu-ministerios', 'opciones-ministerios'].includes(contenedor.dataset.lista)) return;
  contenedor.replaceChildren(el('p', 'meta', contenedor.dataset.vacio || 'Pronto publicaremos novedades aquí.'));
}
function fechaLocal(iso) { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); }

// ---------- filtros ----------
function soloProximos(lista) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  return lista.filter((e) => fechaLocal(e.fecha) >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
}
// Testimonios (decisión del usuario, 5/12/2026): cada uno se muestra 8 días desde que SALE de la fila de espera.
// Si quedan menos de 3 vigentes, se muestran los 3 más recientes hasta que lleguen nuevos.
const DIAS_VIGENCIA = 8;
const MINIMO_TESTIMONIOS = 3;
function vigentes(lista) {
  const limite = Date.now() - DIAS_VIGENCIA * 24 * 60 * 60 * 1000;
  const activos = lista.filter((t) => !t.publicar_desde || new Date(t.publicar_desde).getTime() >= limite);
  return activos.length >= MINIMO_TESTIMONIOS ? activos : lista.slice(0, MINIMO_TESTIMONIOS);
}
// Galería: solo las fotos del ministerio de la página (data-ministerio="jovenes")
function delMinisterio(lista, contenedor) {
  return lista.filter((f) => f.ministerio === contenedor.dataset.ministerio && /^https:\/\//.test(f.imagen));
}
function delMesElegido(lista, contenedor) {
  const hoy = new Date();
  const mes = new Date(hoy.getFullYear(), hoy.getMonth() + (Number(contenedor.dataset.mes) || 0), 1).getMonth() + 1;
  return lista.filter((c) => c.mes === mes).sort((a, b) => a.dia - b.dia);
}
function delMes(lista) {
  const mes = new Date().getMonth() + 1;
  return lista.filter((c) => c.mes === mes).sort((a, b) => a.dia - b.dia);
}

// ---------- tarjetas ----------
function tarjetaHorario(s) {
  const t = el('article', 'tarjeta horario');
  t.append(el('span', 'horario__dia', DIAS[s.dia]), el('span', 'horario__hora', formatoHora(s.hora)), el('span', 'horario__nombre', s.nombre));
  return t;
}

// Tarjeta vertical (decisión del usuario, 5/12/2026): la imagen del evento en formato 4:5, la misma que se
// publica en Facebook o Instagram, completa y sin recortar; debajo la fecha, el título, la hora y el lugar.
// Al tocar la imagen se abre en grande (visor de galeria.js).
function tarjetaEvento(e) {
  const t = el('article', 'tarjeta evento');
  const f = fechaLocal(e.fecha);
  let imagen;
  if (e.imagen) {
    imagen = el('button', 'tarjeta__imagen evento__imagen');
    imagen.type = 'button';
    imagen.dataset.ampliar = '';
    imagen.dataset.descripcion = e.titulo;
    imagen.setAttribute('aria-label', `Ver en grande la imagen de ${e.titulo}`);
    const foto = el('img');
    foto.src = e.imagen; foto.alt = e.titulo; foto.loading = 'lazy'; foto.decoding = 'async';
    const fondo = el('img', 'evento__fondo'); // la misma imagen difuminada rellena los lados si no es 4:5
    fondo.src = e.imagen; fondo.alt = ''; fondo.setAttribute('aria-hidden', 'true'); fondo.loading = 'lazy';
    imagen.append(foto, fondo);
  } else {
    imagen = imagenOProvisional('', e.titulo, 'Imagen del evento');
    imagen.classList.add('evento__imagen');
  }
  const fecha = el('div', 'evento__fecha');
  fecha.append(el('strong', '', String(f.getDate())), el('span', '', MESES[f.getMonth()]));
  const titulo = el('div', 'evento__titulo');
  titulo.append(el('h3', '', e.titulo), el('p', 'meta', [e.hora && formatoHora(e.hora), e.lugar].filter(Boolean).join(' · ')));
  const cabecera = el('div', 'evento__cabecera');
  cabecera.append(fecha, titulo);
  const cuerpo = el('div', 'tarjeta__cuerpo');
  cuerpo.append(cabecera);
  if (e.descripcion) cuerpo.append(el('p', 'evento__descripcion', e.descripcion));
  t.append(imagen, cuerpo);
  return t;
}

function itemPredica(p) {
  const t = el('article', 'tarjeta predica-item');
  const cuerpo = el('div');
  const enlace = el('a', 'tarjeta__enlace', p.titulo);
  enlace.href = p.enlace; enlace.target = '_blank'; enlace.rel = 'noopener';
  const h3 = el('h3'); h3.append(enlace);
  cuerpo.append(h3, el('p', 'meta', `${p.predicador} · ${fechaLocal(p.fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}`));
  t.append(imagenOProvisional(p.imagen, p.titulo, 'Prédica'), cuerpo);
  return t;
}

function pintarPredicas(contenedor, lista) {
  const destacada = contenedor.querySelector('[data-predica-destacada]');
  const resto = contenedor.querySelector('[data-predicas-recientes]');
  if (!lista.length) return vacio(contenedor);
  const [primera, ...otras] = lista;
  if (destacada) {
    destacada.querySelector('[data-campo="titulo"]').textContent = primera.titulo;
    destacada.querySelector('[data-campo="meta"]').textContent = `${primera.predicador} · ${primera.serie ?? ''}`;
    destacada.querySelector('a').href = primera.enlace;
  }
  resto?.replaceChildren(...otras.map(itemPredica));
}

function tarjetaTestimonio(x) {
  // div y no article: testimonios.js le pone role="button" (tocar para leer completo), que no se permite en un article
  const t = el('div', 'tarjeta testimonio');
  // Etiquetas de arriba (como las de casaroca.org): tipo y ministerio
  const etiquetas = el('div', 'testimonio__etiquetas');
  etiquetas.append(el('span', '', 'Testimonio'));
  if (x.ministerio) etiquetas.append(el('span', '', x.ministerio));
  const autor = el('div', 'testimonio__autor');
  const datos = el('div');
  datos.append(el('strong', '', x.nombre), el('p', 'meta', hace(x.publicar_desde)));
  autor.append(el('span', 'inicial', x.nombre.charAt(0)), datos);
  t.append(etiquetas, el('blockquote', '', x.cita), autor);
  if (x.id) t.append(barraReacciones(x));
  return t;
}
// «Publicado hoy», «Publicado hace 3 días»
function hace(fecha) {
  if (!fecha) return '';
  const dias = Math.floor((Date.now() - new Date(fecha).getTime()) / 86400000);
  if (dias <= 0) return 'Publicado hoy';
  return dias === 1 ? 'Publicado ayer' : `Publicado hace ${dias} días`;
}

function tarjetaCumpleanos(c) {
  const t = el('div', 'tarjeta cumpleanero');
  const datos = el('div');
  datos.append(el('strong', '', c.nombre), el('span', '', `${c.dia} de ${new Date(2000, c.mes - 1).toLocaleDateString('es-CO', { month: 'long' })}`));
  t.append(el('span', 'inicial', c.nombre.charAt(0)), datos);
  return t;
}

// Cumpleañero con foto (Comunidad, 6/12/2026): la misma tarjeta vertical de los eventos, más pequeña.
// Sin foto, la inicial del nombre en grande. Nunca el año de nacimiento (Ley 1581).
function tarjetaCumpleanero(c) {
  const t = el('article', 'tarjeta evento evento--cumpleanos');
  const imagen = el('div', 'tarjeta__imagen evento__imagen');
  if (/^https:\/\//.test(c.foto ?? '')) {
    const foto = el('img');
    foto.src = c.foto; foto.alt = c.nombre; foto.loading = 'lazy'; foto.decoding = 'async';
    const fondo = el('img', 'evento__fondo'); // la misma foto difuminada rellena los lados si no es 4:5
    fondo.src = c.foto; fondo.alt = ''; fondo.setAttribute('aria-hidden', 'true'); fondo.loading = 'lazy';
    imagen.append(foto, fondo);
  } else {
    const inicial = el('div', 'provisional cumpleanos__inicial', c.nombre.charAt(0));
    inicial.setAttribute('aria-hidden', 'true');
    imagen.append(inicial);
  }
  const cuerpo = el('div', 'tarjeta__cuerpo');
  cuerpo.append(el('h3', '', c.nombre), el('p', 'meta', `🎂 ${c.dia} de ${new Date(2000, c.mes - 1).toLocaleDateString('es-CO', { month: 'long' })}`));
  t.append(imagen, cuerpo);
  return t;
}

// Ministerio (6/12/2026): la misma tarjeta vertical 4:5 de los eventos, para el mismo carrusel.
// Toda la tarjeta lleva a la página del ministerio (como antes las tarjetas de ministerios).
export const direccionMinisterio = (m) => `/ministerio.html?m=${encodeURIComponent(m.clave)}`;
function tarjetaMinisterio(m) {
  const t = el('article', 'tarjeta evento evento--ministerio');
  let imagen;
  if (m.imagen) {
    imagen = el('div', 'tarjeta__imagen evento__imagen');
    const foto = el('img');
    foto.src = m.imagen; foto.alt = m.nombre; foto.loading = 'lazy'; foto.decoding = 'async';
    const fondo = el('img', 'evento__fondo'); // la misma foto difuminada rellena los lados si no es 4:5
    fondo.src = m.imagen; fondo.alt = ''; fondo.setAttribute('aria-hidden', 'true'); fondo.loading = 'lazy';
    imagen.append(foto, fondo);
  } else {
    imagen = imagenOProvisional('', m.nombre, `Foto ${m.nombre.toLowerCase()}`);
    imagen.classList.add('evento__imagen');
  }
  const enlace = el('a', 'tarjeta__enlace', m.nombre);
  enlace.href = direccionMinisterio(m);
  const titulo = el('h3');
  titulo.append(enlace);
  const cuerpo = el('div', 'tarjeta__cuerpo');
  cuerpo.append(titulo);
  if (m.reuniones) cuerpo.append(el('p', 'meta', m.reuniones));
  if (m.lema) cuerpo.append(el('p', 'evento__descripcion', m.lema));
  cuerpo.append(el('span', 'ministerio__flecha', 'Conocer →'));
  t.append(imagen, cuerpo);
  return t;
}
function enlaceMinisterio(m) {
  const li = el('li');
  const a = el('a', '', m.nombre);
  a.href = direccionMinisterio(m);
  li.append(a);
  return li;
}
function opcionMinisterio(m) {
  return new Option(m.nombre, m.nombre);
}
function pintarOpciones(select, lista) {
  const elegido = select.value;
  select.replaceChildren(select.options[0] ?? new Option('Ninguno', ''), ...lista.map(opcionMinisterio));
  if ([...select.options].some((o) => o.value === elegido)) select.value = elegido;
}

// Foto de la galería: un botón que abre el visor (galeria.js)
function fotoGaleria(f) {
  const boton = el('button', 'galeria__foto');
  boton.type = 'button';
  boton.dataset.descripcion = f.descripcion;
  boton.setAttribute('aria-label', f.descripcion ? `Ver foto: ${f.descripcion}` : 'Ver foto en grande');
  const img = el('img');
  img.src = f.imagen; img.alt = f.descripcion; img.loading = 'lazy'; img.decoding = 'async';
  boton.append(img);
  return boton;
}

// Reacciones de cada testimonio (el clic lo maneja testimonios.js)
export const REACCIONES = [
  ['gloria', '🙌', 'Gloria a Dios'],
  ['aleluya', '🕊️', 'Aleluya'],
  ['cristo_vive', '✝️', 'Cristo Vive'],
];
function barraReacciones(x) {
  const barra = el('div', 'reacciones');
  barra.setAttribute('role', 'group');
  barra.setAttribute('aria-label', `Reacciones al testimonio de ${x.nombre}`);
  for (const [clave, icono, texto] of REACCIONES) {
    const b = el('button', 'reaccion');
    b.type = 'button';
    b.dataset.reaccion = clave;
    b.dataset.testimonio = String(x.id);
    b.setAttribute('aria-pressed', 'false');
    b.append(el('span', 'reaccion__icono', icono), el('span', 'reaccion__texto', texto), el('span', 'reaccion__numero', String(x[clave] ?? 0)));
    barra.append(b);
  }
  return barra;
}
