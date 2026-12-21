// Calendario mensual de la Agenda (pedido del usuario, 6/12/2026).
// Junta en cada día los servicios de cada semana, los eventos y las prédicas publicadas.
// Los datos salen de la misma fuente que el resto del sitio (panel o archivos de respaldo),
// así que lo que se cambia en el panel aparece aquí al instante.
// Computador y tableta: cuadrícula del mes y detalle del día elegido. Celular: lista por día.
// Seguridad: todo se escribe con textContent, nunca con innerHTML.
import { DIAS, formatoHora } from './contador.js';
import { obtener } from './fuente-datos.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const ENCABEZADOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MAXIMO_EN_CASILLA = 2;   // actividades que se ven dentro de cada día; las demás, «+N más»
const MESES_ATRAS = 3;          // hasta dónde se puede ir hacia atrás (prédicas anteriores)
const MESES_ADELANTE = 12;      // hasta dónde se puede ir hacia adelante
const NOMBRE_TIPO = { servicio: 'Servicio', evento: 'Evento', predica: 'Prédica' };

const estado = { anio: 0, mes: 0, elegido: null, datos: null };
let raiz = null;

export function iniciarCalendario() {
  raiz = document.querySelector('[data-calendario]');
  if (!raiz) return;
  const hoy = new Date();
  estado.anio = hoy.getFullYear();
  estado.mes = hoy.getMonth();
  raiz.querySelector('[data-calendario-anterior]').addEventListener('click', () => mover(-1));
  raiz.querySelector('[data-calendario-siguiente]').addEventListener('click', () => mover(1));
  raiz.querySelector('[data-calendario-hoy]').addEventListener('click', irAHoy);
  actualizarCalendario();
}

// Vuelve a pedir los datos y repinta el mes que se está viendo (también cuando el panel avisa un cambio)
export async function actualizarCalendario(tabla) {
  if (!raiz) return;
  if (tabla && !['servicios', 'eventos', 'predicas'].includes(tabla)) return;
  const [servicios, eventos, predicas] = await Promise.all(['servicios', 'eventos', 'predicas'].map((t) => obtener(t).catch((error) => {
    console.error('No se pudieron cargar los datos del calendario:', t, error);
    return [];
  })));
  estado.datos = { servicios, eventos, predicas };
  pintar();
}

// ---------- navegación ----------
function mover(paso) {
  const fecha = new Date(estado.anio, estado.mes + paso, 1);
  if (!dentroDelRango(fecha)) return;
  estado.anio = fecha.getFullYear();
  estado.mes = fecha.getMonth();
  estado.elegido = null;
  pintar();
}
function irAHoy() {
  const hoy = new Date();
  estado.anio = hoy.getFullYear();
  estado.mes = hoy.getMonth();
  estado.elegido = iso(hoy);
  pintar();
}
function dentroDelRango(fecha) {
  const hoy = new Date();
  const meses = (fecha.getFullYear() - hoy.getFullYear()) * 12 + fecha.getMonth() - hoy.getMonth();
  return meses >= -MESES_ATRAS && meses <= MESES_ADELANTE;
}

// ---------- datos de cada día ----------
function iso(fecha) {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}
function actividadesDelDia(fecha) {
  const { servicios, eventos, predicas } = estado.datos;
  const clave = iso(fecha);
  const lista = [
    ...servicios.filter((s) => s.dia === fecha.getDay())
      .map((s) => ({ tipo: 'servicio', hora: s.hora, titulo: s.nombre, detalle: 'Cada semana' })),
    ...eventos.filter((e) => e.fecha === clave)
      .map((e) => ({ tipo: 'evento', hora: e.hora, titulo: e.titulo, detalle: e.lugar || '', descripcion: e.descripcion || '' })),
    ...predicas.filter((p) => p.fecha === clave)
      .map((p) => ({ tipo: 'predica', hora: '', titulo: p.titulo, detalle: p.predicador || '', enlace: p.enlace || '' })),
  ];
  return lista.sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
}
function diasDelMes() {
  const total = new Date(estado.anio, estado.mes + 1, 0).getDate();
  return Array.from({ length: total }, (_, i) => new Date(estado.anio, estado.mes, i + 1));
}

// ---------- pintar ----------
function el(etiqueta, clase, texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
function nombreDia(fecha) {
  return `${DIAS[fecha.getDay()]} ${fecha.getDate()} de ${MESES[fecha.getMonth()]}`;
}

function pintar() {
  if (!estado.datos) return;
  const hoy = iso(new Date());
  const dias = diasDelMes();
  const conActividad = dias.filter((d) => actividadesDelDia(d).length);

  // Día elegido: el que estaba, si sigue en este mes; si no, hoy; si no, el primero con actividades
  if (!estado.elegido || !estado.elegido.startsWith(`${estado.anio}-${String(estado.mes + 1).padStart(2, '0')}`)) {
    const hoyEnEsteMes = dias.find((d) => iso(d) === hoy);
    estado.elegido = iso(hoyEnEsteMes || conActividad[0] || dias[0]);
  }

  const titulo = `${MESES[estado.mes]} ${estado.anio}`;
  raiz.querySelector('[data-calendario-mes]').textContent = titulo.charAt(0).toUpperCase() + titulo.slice(1);
  raiz.querySelector('[data-calendario-anterior]').disabled = !dentroDelRango(new Date(estado.anio, estado.mes - 1, 1));
  raiz.querySelector('[data-calendario-siguiente]').disabled = !dentroDelRango(new Date(estado.anio, estado.mes + 1, 1));

  pintarRejilla(dias, hoy);
  pintarDetalle();
  pintarLista(conActividad, hoy);
}

function pintarRejilla(dias, hoy) {
  const rejilla = raiz.querySelector('[data-calendario-rejilla]');
  const casillas = ENCABEZADOS.map((d) => el('span', 'calendario__semana', d));
  // Lunes primero: cuántos huecos van antes del día 1
  const huecos = (dias[0].getDay() + 6) % 7;
  for (let i = 0; i < huecos; i++) casillas.push(el('span', 'calendario__hueco'));

  dias.forEach((fecha) => {
    const clave = iso(fecha);
    const actividades = actividadesDelDia(fecha);
    const boton = el('button', 'calendario__dia');
    boton.type = 'button';
    boton.dataset.fecha = clave;
    if (clave === hoy) boton.classList.add('calendario__dia--hoy');
    if (clave < hoy) boton.classList.add('calendario__dia--pasado');
    boton.setAttribute('aria-pressed', String(clave === estado.elegido));
    const cuenta = actividades.length ? `${actividades.length} ${actividades.length === 1 ? 'actividad' : 'actividades'}` : 'sin actividades';
    // Sin aria-label (2026-12-20): el nombre accesible debe incluir lo que se ve (axe
    // «label-content-name-mismatch», WCAG 2.5.3). El día de la semana, el mes y la cuenta van como
    // texto oculto alrededor del número visible: «martes 2 de diciembre, 1 actividad (hoy)».
    boton.append(el('span', 'visualmente-oculto', `${DIAS[fecha.getDay()]} `));
    boton.append(el('span', 'calendario__numero', String(fecha.getDate())));
    boton.append(el('span', 'visualmente-oculto', ` de ${MESES[fecha.getMonth()]}, ${cuenta}${clave === hoy ? ' (hoy)' : ''}.`));
    actividades.slice(0, MAXIMO_EN_CASILLA).forEach((a) => {
      const linea = el('span', `calendario__marca calendario__marca--${a.tipo}`);
      // En la casilla solo el nombre (el color dice el tipo); la hora y el lugar van en el detalle del día
      linea.append(el('span', 'calendario__marca-texto', a.titulo));
      boton.append(linea);
    });
    if (actividades.length > MAXIMO_EN_CASILLA) boton.append(el('span', 'calendario__mas', `+${actividades.length - MAXIMO_EN_CASILLA} más`));
    boton.addEventListener('click', () => {
      estado.elegido = clave;
      rejilla.querySelectorAll('.calendario__dia').forEach((d) => d.setAttribute('aria-pressed', String(d === boton)));
      pintarDetalle();
    });
    casillas.push(boton);
  });
  rejilla.replaceChildren(...casillas);
}

function tarjetaActividad(a) {
  const item = el('li', `calendario__actividad calendario__actividad--${a.tipo}`);
  const cabeza = el('p', 'calendario__actividad-cabeza');
  cabeza.append(el('span', 'calendario__tipo', NOMBRE_TIPO[a.tipo]));
  if (a.hora) cabeza.append(el('span', 'calendario__hora', formatoHora(a.hora)));
  item.append(cabeza);
  if (a.enlace) {
    const enlace = el('a', 'calendario__actividad-titulo', a.titulo);
    enlace.href = a.enlace; enlace.target = '_blank'; enlace.rel = 'noopener';
    item.append(enlace);
  } else {
    item.append(el('strong', 'calendario__actividad-titulo', a.titulo));
  }
  if (a.detalle) item.append(el('span', 'calendario__actividad-detalle', a.detalle));
  if (a.descripcion) item.append(el('span', 'calendario__actividad-descripcion', a.descripcion));
  return item;
}

function pintarDetalle() {
  const detalle = raiz.querySelector('[data-calendario-detalle]');
  const [a, m, d] = estado.elegido.split('-').map(Number);
  const fecha = new Date(a, m - 1, d);
  const actividades = actividadesDelDia(fecha);
  const titulo = nombreDia(fecha);
  const lista = el('ul', 'calendario__actividades');
  if (actividades.length) lista.append(...actividades.map(tarjetaActividad));
  else lista.append(el('li', 'calendario__vacio', 'No hay actividades este día.'));
  detalle.replaceChildren(el('h3', 'calendario__detalle-titulo', titulo.charAt(0).toUpperCase() + titulo.slice(1)), lista);
}

// Celular: lista de los días del mes que tienen actividades (desde hoy si es el mes actual)
function pintarLista(conActividad, hoy) {
  const contenedor = raiz.querySelector('[data-calendario-lista]');
  const visibles = conActividad.filter((d) => iso(d) >= hoy || !conActividad.some((x) => iso(x) >= hoy));
  if (!visibles.length) {
    contenedor.replaceChildren(el('p', 'calendario__vacio', 'No hay actividades publicadas este mes.'));
    return;
  }
  contenedor.replaceChildren(...visibles.map((fecha) => {
    const dia = el('div', 'calendario__lista-dia');
    if (iso(fecha) === hoy) dia.classList.add('calendario__lista-dia--hoy');
    const titulo = nombreDia(fecha);
    dia.append(el('h3', 'calendario__detalle-titulo', titulo.charAt(0).toUpperCase() + titulo.slice(1) + (iso(fecha) === hoy ? ' · hoy' : '')));
    const lista = el('ul', 'calendario__actividades');
    lista.append(...actividadesDelDia(fecha).map(tarjetaActividad));
    dia.append(lista);
    return dia;
  }));
}
