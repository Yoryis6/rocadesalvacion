// Pinta el contenido que cambia cada semana en los contenedores marcados con data-lista="...".
// Los datos vienen del panel administrativo (Supabase) o, como respaldo, de /public/data/*.json.
// Seguridad: todo se escribe con textContent, nunca con innerHTML.
import { DIAS, formatoHora } from './contador.js';
import { obtener } from './fuente-datos.js';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const pintores = {
  horarios: { archivo: 'servicios', clave: 'servicios', pintar: tarjetaHorario },
  eventos: { archivo: 'eventos', clave: 'eventos', pintar: tarjetaEvento, filtrar: soloProximos },
  predicas: { archivo: 'predicas', clave: 'predicas', pintar: itemPredica },
  testimonios: { archivo: 'testimonios', clave: 'testimonios', pintar: tarjetaTestimonio },
  cumpleanos: { archivo: 'cumpleanos', clave: 'cumpleanos', pintar: tarjetaCumpleanos, filtrar: delMes },
  fotos: { archivo: 'fotos', clave: 'fotos', pintar: fotoGaleria, filtrar: delMinisterio },
};

export async function cargarContenido() {
  const contenedores = document.querySelectorAll('[data-lista]');
  await Promise.all([...contenedores].map(async (contenedor) => {
    const tipo = pintores[contenedor.dataset.lista];
    if (!tipo) return;
    try {
      let lista = await obtener(tipo.archivo);
      if (tipo.filtrar) lista = tipo.filtrar(lista, contenedor);
      const limite = Number(contenedor.dataset.limite) || lista.length;
      lista = lista.slice(0, limite);
      if (contenedor.dataset.lista === 'predicas') return pintarPredicas(contenedor, lista);
      if (!lista.length) return vacio(contenedor);
      contenedor.replaceChildren(...lista.map(tipo.pintar));
    } catch (error) {
      // Texto fijo como primer argumento: un texto armado con datos puede alterar el formato del mensaje
      console.error('No se pudieron cargar los datos:', tipo.archivo, error);
      vacio(contenedor);
    }
  }));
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
  contenedor.replaceChildren(el('p', 'meta', contenedor.dataset.vacio || 'Pronto publicaremos novedades aquí.'));
}
function fechaLocal(iso) { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); }

// ---------- filtros ----------
function soloProximos(lista) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  return lista.filter((e) => fechaLocal(e.fecha) >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
}
// Galería: solo las fotos del ministerio de la página (data-ministerio="jovenes")
function delMinisterio(lista, contenedor) {
  return lista.filter((f) => f.ministerio === contenedor.dataset.ministerio && /^https:\/\//.test(f.imagen));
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

function tarjetaEvento(e) {
  const t = el('article', 'tarjeta evento');
  const f = fechaLocal(e.fecha);
  const fecha = el('div', 'evento__fecha');
  fecha.append(el('strong', '', String(f.getDate())), el('span', '', MESES[f.getMonth()]));
  const cuerpo = el('div', 'tarjeta__cuerpo');
  cuerpo.append(el('h3', '', e.titulo), el('p', '', e.descripcion), el('p', 'meta', [e.hora && formatoHora(e.hora), e.lugar].filter(Boolean).join(' · ')));
  t.append(fecha, imagenOProvisional(e.imagen, e.titulo, 'Imagen del evento'), cuerpo);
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
  const t = el('article', 'tarjeta testimonio');
  const autor = el('div', 'testimonio__autor');
  const datos = el('div');
  datos.append(el('strong', '', x.nombre), el('p', 'meta', x.ministerio));
  autor.append(el('span', 'inicial', x.nombre.charAt(0)), datos);
  t.append(el('blockquote', '', x.cita), autor);
  return t;
}

function tarjetaCumpleanos(c) {
  const t = el('div', 'tarjeta cumpleanero');
  const datos = el('div');
  datos.append(el('strong', '', c.nombre), el('span', '', `${c.dia} de ${new Date(2000, c.mes - 1).toLocaleDateString('es-CO', { month: 'long' })}`));
  t.append(el('span', 'inicial', c.nombre.charAt(0)), datos);
  return t;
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
