// Panel · «Textos y fotos del sitio»: cambiar cualquier texto fijo, enlace o foto de las páginas.
//
// No hay una lista escrita a mano: el panel abre cada página del sitio, busca las piezas marcadas
// (data-texto, data-enlace, data-imagen) y arma el formulario con su texto original.
// Así, si mañana se marca un texto nuevo en el HTML, aparece solo en el panel.
// Guardar = escribir la clave en la tabla «textos». Restaurar original = borrar la fila.
import { supabase } from '../supabase.js';
import { subirImagen, borrarImagen } from './imagenes.js';
import { avisarCambio } from '../cambios.js';

// Orden de lectura: las páginas de cada ministerio van primero para que su texto sea el «original»
const PAGINAS = [
  '/index.html', '/nosotros.html', '/predicas.html', '/agenda.html',
  '/ministerios/jovenes.html', '/ministerios/damas.html', '/ministerios/caballeros.html',
  '/ministerios/ninos.html', '/ministerios/servicio-social.html', '/ministerios.html',
  '/comunidad.html', '/oracion.html', '/ofrendas.html', '/contacto.html',
  '/politica-de-datos.html', '/404.html',
];

const GRUPOS = {
  general: 'Datos de la iglesia y pie de página (todas las páginas)',
  iglesia: 'Misión, visión y proyección',
  inicio: 'Inicio',
  nosotros: 'Nosotros',
  predicas: 'Prédicas',
  agenda: 'Agenda',
  ministerios: 'Ministerios',
  comunidad: 'Comunidad',
  oracion: 'Oración',
  ofrendas: 'Ofrendas',
  contacto: 'Contacto',
  politica: 'Política de datos',
  error: 'Página no encontrada (error 404)',
};

const SECCIONES = {
  general: 'Datos de la iglesia', 'general.pie': 'Pie de página',
  iglesia: 'Identidad de la iglesia (se ve en Inicio y en Nosotros)',
  cabecera: 'Encabezado de la página',
  'inicio.portada': 'Portada', 'inicio.predicas': 'Prédicas recientes', 'inicio.eventos': 'Próximos eventos',
  'inicio.ministerios': 'Encuentra tu lugar', 'inicio.testimonios': 'Testimonios', 'inicio.nuevo': '¿Eres nuevo?',
  'inicio.oracion': 'Oración', 'inicio.cumpleanos': 'Cumpleaños', 'inicio.identidad': 'Versículo',
  'inicio.ofrendas': 'Ofrendas', 'inicio.ubicacion': 'Ubicación', 'inicio.cierre': 'Cierre',
  'nosotros.pastores': 'Nuestros pastores', 'nosotros.historia': 'Historia y declaración de fe',
  'predicas.vivo': 'Transmisión en vivo', 'predicas.archivo': 'Prédicas anteriores',
  'agenda.horarios': 'Horarios', 'agenda.eventos': 'Eventos', 'agenda.calendario': 'Calendario mensual',
  'ministerios.jovenes': 'Jóvenes', 'ministerios.damas': 'Damas', 'ministerios.caballeros': 'Caballeros',
  'ministerios.ninos': 'Niños y escuela dominical', 'ministerios.servicio-social': 'Servicio social',
  'comunidad.testimonios': 'Testimonios', 'comunidad.cumpleanos': 'Cumpleaños', 'comunidad.comparte': 'Comparte tu testimonio',
  'contacto.llegar': '¿Cómo llegar?', 'ofrendas.proximamente': 'Próximamente', 'politica.texto': 'Texto de la política',
};

const PALABRAS = {
  titulo: 'título', subtitulo: 'subtítulo', texto: 'texto', etiqueta: 'etiqueta (texto pequeño de arriba)', boton: 'botón',
  nombre: 'nombre', lema: 'frase', foto: 'foto', versiculo: 'versículo', cita: 'cita bíblica', direccion: 'dirección',
  telefono: 'teléfono o WhatsApp', ciudad: 'ciudad', facebook: 'enlace de Facebook', mapa: 'enlace del mapa (Google Maps)',
  fachada: 'foto de la fachada', mision: 'misión', vision: 'visión', proyeccion: 'proyección', reuniones: 'día y hora de reunión',
  lider: 'líder', lugar: 'lugar', horario: 'horario', resaltado: 'palabra resaltada', vivo: 'en vivo', pastor: 'pastor',
  pastora: 'pastora', cargo: 'cargo', galeria: 'galería', paso: 'paso', punto: 'punto',
};

const estado = { catalogo: null, guardados: new Map(), grupo: null };
const limpiar = (texto) => texto.replace(/\s+/g, ' ').trim();
const direccionSegura = (valor) => /^(https:\/\/|\/[^/])/.test(valor);

function nombreCampo(clave) {
  const partes = clave.split('.');
  const ultima = partes.length > 2 ? partes.at(-1) : partes[1];
  const texto = ultima.split('-').map((p) => PALABRAS[p] ?? p).join(' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
function nombreSeccion(clave) {
  const partes = clave.split('.');
  if (partes.length === 2) return SECCIONES[partes[0]] ?? GRUPOS[partes[0]];
  return SECCIONES[`${partes[0]}.${partes[1]}`] ?? SECCIONES[partes[1]] ?? partes[1];
}

// Lee las páginas del sitio y arma la lista de piezas editables con su texto original
async function armarCatalogo() {
  const campos = new Map();
  const lector = new DOMParser();
  const respuestas = await Promise.all(PAGINAS.map((ruta) => fetch(ruta, { cache: 'no-store' })
    .then((r) => (r.ok ? r.text() : '')).catch(() => '')));
  respuestas.forEach((html, i) => {
    if (!html) return;
    const documento = lector.parseFromString(html, 'text/html');
    documento.querySelectorAll('[data-texto], [data-enlace], [data-imagen]').forEach((nodo) => {
      for (const [atributo, tipo] of [['texto', 'texto'], ['enlace', 'enlace'], ['imagen', 'imagen']]) {
        const clave = nodo.dataset[atributo];
        if (!clave || campos.has(clave)) continue;
        const original = tipo === 'enlace' ? nodo.getAttribute('href') : tipo === 'imagen' ? '' : limpiar(nodo.textContent);
        campos.set(clave, { clave, tipo, original, pagina: PAGINAS[i] });
      }
    });
  });
  return [...campos.values()];
}

async function leerGuardados() {
  const { data, error } = await supabase.from('textos').select('clave, tipo, valor');
  if (error) throw error;
  estado.guardados = new Map(data.map((f) => [f.clave, f]));
}

// ======================= PANTALLA =======================
export async function mostrarEditorTextos(zona) {
  zona.replaceChildren(nodo('p', 'panel-vacio', 'Cargando los textos de todas las páginas…'));
  try {
    if (!estado.catalogo) estado.catalogo = await armarCatalogo();
    await leerGuardados();
  } catch (error) {
    console.error('No se pudieron cargar los textos del sitio:', error?.message);
    zona.replaceChildren(nodo('p', 'formulario__estado error', 'No se pudieron cargar los textos. Revisa tu conexión y que la migración 003 esté aplicada en Supabase.'));
    return;
  }
  if (!estado.catalogo.length) {
    zona.replaceChildren(nodo('p', 'formulario__estado error', 'No se encontraron páginas del sitio para leer.'));
    return;
  }

  const grupos = [...new Set(estado.catalogo.map((c) => c.clave.split('.')[0]))];
  const selector = nodo('select');
  selector.id = 'textos-pagina';
  selector.append(...grupos.map((g) => new Option(GRUPOS[g] ?? g, g)));
  if (estado.grupo && grupos.includes(estado.grupo)) selector.value = estado.grupo;
  const etiqueta = nodo('label', '', '¿Qué página quieres cambiar?');
  etiqueta.htmlFor = selector.id;
  const caja = nodo('div', 'campo panel-selector');
  caja.append(etiqueta, selector);

  const ayuda = nodo('p', 'panel-ayuda panel-textos__ayuda',
    'Cambia lo que necesites y toca «Guardar cambios». Los textos que se repiten en varias páginas (como la dirección) se cambian una sola vez. Si dejas un texto como el original, se vuelve a usar el original.');
  const formulario = nodo('form', 'formulario panel-textos');
  formulario.noValidate = true;
  zona.replaceChildren(caja, ayuda, formulario);

  const pintar = () => { estado.grupo = selector.value; pintarGrupo(formulario, selector.value); };
  selector.addEventListener('change', pintar);
  formulario.addEventListener('submit', (e) => { e.preventDefault(); guardarGrupo(formulario); });
  pintar();
}

function pintarGrupo(formulario, grupo) {
  const campos = estado.catalogo.filter((c) => c.clave.split('.')[0] === grupo);
  const secciones = new Map();
  for (const campo of campos) {
    const nombre = nombreSeccion(campo.clave);
    if (!secciones.has(nombre)) secciones.set(nombre, []);
    secciones.get(nombre).push(campo);
  }
  const bloques = [...secciones].map(([nombre, lista]) => {
    const bloque = nodo('fieldset', 'panel-tarjeta panel-textos__seccion');
    bloque.append(nodo('legend', '', nombre), ...lista.map(crearCampoTexto));
    return bloque;
  });
  const acciones = nodo('div', 'panel-acciones panel-textos__acciones');
  const guardar = nodo('button', 'boton boton--dorado', 'Guardar cambios');
  guardar.type = 'submit';
  guardar.dataset.guardarTextos = '';
  acciones.append(guardar, nodo('p', 'formulario__estado', ''));
  acciones.lastChild.setAttribute('role', 'status');
  formulario.replaceChildren(...bloques, acciones);
}

function crearCampoTexto(campo) {
  const guardado = estado.guardados.get(campo.clave);
  const id = `texto-${campo.clave.replaceAll('.', '-')}`;
  const caja = nodo('div', 'campo panel-texto');
  caja.dataset.clave = campo.clave;
  const etiqueta = nodo('label', '', nombreCampo(campo.clave));
  etiqueta.htmlFor = id;

  if (campo.tipo === 'imagen') return campoFoto(campo, guardado, caja, etiqueta, id);

  const valor = guardado?.valor ?? campo.original;
  const largo = campo.tipo === 'texto' && (campo.original.length > 70 || valor.includes('\n'));
  const control = nodo(largo ? 'textarea' : 'input');
  if (!largo) control.type = campo.tipo === 'enlace' ? 'url' : 'text';
  control.id = id;
  control.name = campo.clave;
  control.value = valor;
  control.maxLength = 3000;
  if (campo.tipo === 'enlace') control.placeholder = 'https://…';
  if (largo) control.rows = Math.min(8, Math.max(3, Math.ceil(valor.length / 70)));
  caja.append(etiqueta, control);

  const nota = nodo('small', 'panel-ayuda');
  const restaurar = nodo('button', 'panel-boton', 'Restaurar original');
  restaurar.type = 'button';
  const actualizarNota = () => {
    const cambiado = control.value.trim() !== campo.original;
    caja.classList.toggle('panel-texto--cambiado', cambiado);
    nota.textContent = cambiado ? `Original: ${campo.original || '(vacío)'}` : (guardado ? '' : 'Texto original');
    restaurar.hidden = !cambiado;
  };
  restaurar.addEventListener('click', () => { control.value = campo.original; actualizarNota(); control.focus(); });
  control.addEventListener('input', actualizarNota);
  actualizarNota();
  const fila = nodo('div', 'panel-texto__pie');
  fila.append(nota, restaurar);
  caja.append(fila);
  return caja;
}

function campoFoto(campo, guardado, caja, etiqueta, id) {
  caja.classList.add('campo-imagen');
  caja.dataset.imagenActual = guardado?.valor ?? '';
  const vista = nodo('img', 'campo-imagen__vista');
  vista.alt = 'Vista previa';
  vista.hidden = !guardado;
  if (guardado) vista.src = guardado.valor;
  const entrada = nodo('input');
  entrada.type = 'file'; entrada.accept = 'image/*'; entrada.id = id; entrada.name = campo.clave;
  const quitar = nodo('button', 'panel-boton', 'Quitar foto (volver al recuadro provisional)');
  quitar.type = 'button';
  quitar.hidden = !guardado;
  quitar.addEventListener('click', () => {
    caja.dataset.imagenActual = ''; entrada.value = ''; vista.hidden = true; quitar.hidden = true;
  });
  entrada.addEventListener('change', () => {
    const archivo = entrada.files[0];
    if (!archivo) return;
    vista.src = URL.createObjectURL(archivo);
    vista.hidden = false;
    quitar.hidden = false;
  });
  caja.append(etiqueta, vista, entrada, quitar,
    nodo('small', 'panel-ayuda', 'La foto se reduce sola antes de subirla. Fotos de menores solo con autorización escrita de sus padres.'));
  return caja;
}

// ======================= GUARDAR =======================
async function guardarGrupo(formulario) {
  const aviso = formulario.querySelector('.panel-textos__acciones .formulario__estado');
  const boton = formulario.querySelector('[data-guardar-textos]');
  const cambios = [];   // filas para guardar
  const quitar = [];    // claves que vuelven al original
  const fotosViejas = [];

  for (const caja of formulario.querySelectorAll('.panel-texto')) {
    const clave = caja.dataset.clave;
    const campo = estado.catalogo.find((c) => c.clave === clave);
    const guardado = estado.guardados.get(clave);
    if (campo.tipo === 'imagen') {
      const archivo = caja.querySelector('input[type="file"]').files[0];
      if (archivo) cambios.push({ clave, tipo: 'imagen', archivo, anterior: guardado?.valor });
      else if (guardado && !caja.dataset.imagenActual) { quitar.push(clave); fotosViejas.push(guardado.valor); }
      continue;
    }
    const valor = caja.querySelector('input, textarea').value.trim();
    if (valor === '' || valor === campo.original) {
      if (guardado) quitar.push(clave);
      continue;
    }
    if (campo.tipo === 'enlace' && !direccionSegura(valor)) {
      mensaje(aviso, 'error', `El enlace «${nombreCampo(clave)}» debe empezar por https://`);
      caja.querySelector('input').focus();
      return;
    }
    if (valor !== guardado?.valor) cambios.push({ clave, tipo: campo.tipo, valor });
  }

  if (!cambios.length && !quitar.length) { mensaje(aviso, '', 'No hay cambios para guardar.'); return; }
  boton.disabled = true;
  try {
    const filas = [];
    for (const cambio of cambios) {
      if (cambio.archivo) {
        mensaje(aviso, '', 'Subiendo la foto…');
        filas.push({ clave: cambio.clave, tipo: 'imagen', valor: await subirImagen(cambio.archivo, 'sitio') });
        if (cambio.anterior) fotosViejas.push(cambio.anterior);
      } else {
        filas.push({ clave: cambio.clave, tipo: cambio.tipo, valor: cambio.valor });
      }
    }
    mensaje(aviso, '', 'Guardando…');
    if (filas.length) {
      const { error } = await supabase.from('textos').upsert(filas, { onConflict: 'clave' });
      if (error) throw error;
    }
    if (quitar.length) {
      const { error } = await supabase.from('textos').delete().in('clave', quitar);
      if (error) throw error;
    }
    await Promise.all(fotosViejas.map(borrarImagen));
    avisarCambio('textos'); // las páginas abiertas del sitio se actualizan solas
    await leerGuardados();
    pintarGrupo(formulario, estado.grupo);
    const avisoNuevo = formulario.querySelector('.panel-textos__acciones .formulario__estado');
    mensaje(avisoNuevo, 'ok', `Listo: ${filas.length + quitar.length} cambio(s) guardado(s). Ya se ven en el sitio.`);
  } catch (error) {
    console.error('No se pudieron guardar los textos:', error?.code, error?.message);
    const sinPermiso = error?.code === '42501' || /row-level security/i.test(error?.message ?? '');
    mensaje(aviso, 'error', sinPermiso ? 'Tu rol no tiene permiso para cambiar textos.' : 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
  } finally {
    boton.disabled = false;
  }
}

// ======================= UTILIDADES =======================
function nodo(etiqueta, clase, texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
function mensaje(destino, clase, texto) {
  destino.className = `formulario__estado ${clase}`.trim();
  destino.textContent = texto;
}
